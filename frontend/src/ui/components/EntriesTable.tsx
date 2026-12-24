import { useState } from "react";
import { AREDL_START, estimatePosition, findLevel, type Entry, type Level, type Lists } from "../../domain/entries";
import type { Records } from "../../domain/records";
import { GD_RELEASE, today } from "../dates";
import { tierRank, tierStyle } from "../tiers";
import { useTracker } from "../TrackerContext";
import { CellInput } from "./CellInput";
import { RECORD_LABELS, RecordBadge } from "./RecordBadge";
import { TierBadge } from "./TierBadge";

interface Props {
  entries: Entry[];
  lists: Lists;
  onDate?: (name: string, date: string) => void;
  /** Para perfiles: muestra los datos sin poder editarlos. */
  readOnly?: boolean;
  /** Estado de cada récord en la AREDL. undefined: no se muestra. null: todavía no se sabe. */
  records?: Records | null;
  /** false: solo se conocen los aprobados. */
  recordsComplete?: boolean;
}

interface Row {
  entry: Entry;
  /** Lugar en la lista personal, desde 0. */
  index: number;
  aredl?: Level;
  pointercrate?: Level;
  /** Puesto aproximado al completarlo, si fue antes de la AREDL y no hay uno escrito a mano. */
  estimate: number | null;
  record: ReturnType<Records["get"]>;
}

interface Column {
  label: string;
  title?: string;
  descending?: boolean;
  value: (row: Row) => string | number | null | undefined;
}

const COLUMNS = {
  mine: { label: "Top", title: "Tu orden personal", value: r => r.index },
  name: { label: "Nivel", value: r => r.entry.name.toLowerCase() },
  tier: { label: "Tier", title: "Dificultad según la NLW", value: r => tierRank(r.aredl?.tier) },
  aredl: { label: "AREDL", value: r => r.aredl?.position },
  topThen: { label: "Al completarlo", title: "Puesto en la AREDL cuando lo completaste", value: r => r.entry.topThen ?? r.estimate },
  pointercrate: { label: "Pointercrate", value: r => r.pointercrate?.position },
  record: {
    label: "Estado", title: "Estado de tu récord en la AREDL",
    value: r => (r.record ? Object.keys(RECORD_LABELS).indexOf(r.record.status) : null),
  },
  attempts: { label: "Intentos", descending: true, value: r => r.entry.attempts },
  worstFail: { label: "Worst fail (%)", title: "El porcentaje más alto en el que moriste", descending: true, value: r => r.entry.worstFail },
  enjoyment: { label: "Enjoyment", descending: true, value: r => r.entry.enjoyment },
  date: { label: "Fecha", descending: true, value: r => r.entry.date },
} satisfies Record<string, Column>;

type SortKey = keyof typeof COLUMNS;

/** Los valores vacíos quedan siempre al final. */
function compare(a: Row, b: Row, { value, descending }: Column) {
  const x = value(a), y = value(b);
  if (x == null || y == null) return Number(x == null) - Number(y == null);
  return (x < y ? -1 : x > y ? 1 : 0) * (descending ? -1 : 1);
}

function PositionCell({ level, missing }: { level?: Level; missing: string }) {
  if (!level) return <td className="none">{missing}</td>;
  return level.legacy ? <td className="none">Legacy</td> : <td>#{level.position}</td>;
}

export function EntriesTable({ entries, lists: { aredl, pointercrate }, onDate, readOnly = false, records, recordsComplete = false }: Props) {
  const tracker = useTracker();
  const [sort, setSort] = useState<SortKey>("mine");
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  const rows: Row[] = entries
    .map((entry, index) => {
      const level = findLevel(aredl, entry);
      const estimate = level && entry.topThen === null && entry.date && entry.date < AREDL_START
        ? estimatePosition(level, entry.date, aredl, tracker.firstList) : null;
      return { entry, index, aredl: level, pointercrate: findLevel(pointercrate, entry), estimate, record: records?.get(level?.id ?? "") };
    })
    .sort((a, b) => compare(a, b, COLUMNS[sort]));

  function endDrag() {
    setDragged(null);
    setOver(null);
  }

  function dropClass(index: number) {
    if (dragged === null || over !== index) return undefined;
    return index > dragged ? "drop below" : "drop";
  }

  function numberCell(row: Row, field: "attempts" | "worstFail" | "enjoyment" | "topThen", label: string, limits: { min: number; max?: number; step?: string }) {
    const { name } = row.entry;
    const estimate = field === "topThen" && row.estimate !== null ? `≈ ${row.estimate}` : undefined;
    const title = estimate && "Estimado: la AREDL todavía no existía";
    if (readOnly) return <td title={title} className={estimate && "none"}>{estimate ?? row.entry[field]?.toLocaleString("es") ?? "—"}</td>;
    return (
      <td>
        <CellInput
          className={field} type="number" aria-label={label} placeholder={estimate} title={title} {...limits} value={row.entry[field]}
          onCommit={value => tracker.updateEntry(name, { [field]: value === null ? null : Number(value) })}
        />
      </td>
    );
  }

  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {!readOnly && <th />}
            {(Object.entries(COLUMNS) as [SortKey, Column][]).filter(([key]) => key !== "record" || records !== undefined).map(([key, { label, title, descending }]) => (
              <th key={key} data-sort={key} aria-sort={key !== sort ? undefined : descending ? "descending" : "ascending"}>
                <button title={title} onClick={() => setSort(key)}>{label}</button>
              </th>
            ))}
            {!readOnly && <th />}
          </tr>
        </thead>
        <tbody id="rows" onDragEnd={endDrag}>
          {rows.map(row => {
            const { entry, index } = row;
            const { name } = entry;
            return (
              <tr
                key={name}
                className={dropClass(index)}
                style={tierStyle(row.aredl?.tier)}
                onDragOver={ev => {
                  if (dragged === null) return;
                  ev.preventDefault();
                  setOver(index);
                }}
                onDrop={ev => {
                  if (dragged === null) return;
                  ev.preventDefault();
                  tracker.moveEntry(dragged, index);
                  endDrag();
                }}
              >
                {!readOnly && <td
                  className="handle" title={sort === "mine" ? "Arrastra para reordenar" : undefined}
                  draggable={sort === "mine"}
                  onDragStart={ev => {
                    ev.dataTransfer.setData("text/plain", name);
                    ev.dataTransfer.setDragImage(ev.currentTarget.parentElement!, 0, 0);
                    setDragged(index);
                  }}
                >
                  ⠿
                </td>}
                <td>
                  {readOnly ? <span className="rank">{index + 1}</span> : <CellInput
                    className="rank" type="number" min={1} max={entries.length} required
                    aria-label={`Puesto de ${name} en tu top`} value={index + 1}
                    onCommit={value => tracker.moveEntry(index, Number(value) - 1)}
                  />}
                </td>
                <td className="name">
                  {name}
                  {entry.notes && <p>{entry.notes}</p>}
                  {entry.video && <a href={entry.video} target="_blank" rel="noreferrer" aria-label={`Ver video de ${name}`}>Ver video</a>}
                  {!readOnly && <details>
                    <summary aria-label={`Editar nota y video de ${name}`}>Editar nota y video</summary>
                    <label>Nota (se ve en tu perfil si es público) <CellInput
                      maxLength={500} value={entry.notes}
                      onCommit={value => tracker.updateEntry(name, { notes: value?.trim() || null })}
                    /></label>
                    <label>Link al video <CellInput
                      type="url" pattern="https?://\S+" maxLength={500} placeholder="https://" value={entry.video}
                      title="Una dirección que empiece con http:// o https://"
                      onCommit={video => tracker.updateEntry(name, { video })}
                    /></label>
                  </details>}
                </td>
                <td><TierBadge tier={row.aredl?.tier} /></td>
                <PositionCell level={row.aredl} missing="—" />
                {numberCell(row, "topThen", `Puesto de ${name} al completarlo`, { min: 1 })}
                <PositionCell level={row.pointercrate} missing={pointercrate.length ? "Fuera del 150" : "—"} />
                {records !== undefined && <td>{records ? <RecordBadge record={row.record} complete={recordsComplete} /> : "—"}</td>}
                {numberCell(row, "attempts", `Intentos en ${name}`, { min: 1 })}
                {numberCell(row, "worstFail", `Worst fail en ${name}`, { min: 0, max: 100, step: "any" })}
                {numberCell(row, "enjoyment", `Enjoyment de ${name}`, { min: 0, max: 100, step: "any" })}
                <td>
                  {readOnly ? entry.date?.split("-").reverse().join("/") ?? "—" : <CellInput
                    className="date" type="date" min={GD_RELEASE} max={today()}
                    aria-label={`Fecha en que completaste ${name}`} value={entry.date}
                    onCommit={date => {
                      tracker.updateEntry(name, { date });
                      if (date) onDate?.(name, date);
                    }}
                  />}
                </td>
                {!readOnly && <td>
                  <button
                    className="del" aria-label={`Quitar ${name}`}
                    onClick={() => confirm(`¿Quitar ${name} de tu lista?`) && tracker.removeEntry(name)}
                  >
                    Quitar
                  </button>
                </td>}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!entries.length && (
        <p id="empty">Todavía no hay niveles.{!readOnly && " Agrega arriba el primer extreme que hayas completado."}</p>
      )}
    </div>
  );
}
