import { useState, type CSSProperties } from "react";
import { AREDL_START, estimatePosition, findLevel, type Level, type Lists } from "../../levels/domain/levels";
import { useLevels } from "../../levels/presentation/LevelsContext";
import { ProgressBar } from "../../levels/presentation/ProgressBar";
import { TierBadge } from "../../levels/presentation/TierBadge";
import { tierRank, tierStyle } from "../../levels/presentation/tiers";
import type { Records } from "../../records/domain/records";
import { RECORD_LABELS, RecordBadge } from "../../records/presentation/RecordBadge";
import { GD_RELEASE, today } from "../../shared/domain/dates";
import { CellInput } from "../../shared/presentation/CellInput";
import { ask } from "../../shared/presentation/dialogs";
import { byAredl, type Entry } from "../domain/entries";
import { useTracker } from "./TrackerContext";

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
  /** Lugar entre los propios según la AREDL (byAredl), desde 0. El orden personal está en OrderPage. */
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
  top: { label: "Top", title: "Orden de la AREDL entre tus niveles. Los que no tienen rate van en el lugar que les da la Rated+", value: r => r.index },
  name: { label: "Nivel", value: r => r.entry.name.toLowerCase() },
  tier: { label: "Tier", title: "Dificultad según la NLW", value: r => tierRank(r.aredl?.tier) },
  aredl: { label: "AREDL", value: r => r.aredl?.position },
  topThen: { label: "Al completarlo", title: "Puesto en la AREDL cuando lo completaste", value: r => r.entry.topThen ?? r.estimate },
  // Los sin rate, después: su puesto es de otra lista.
  pointercrate: { label: "Pointercrate", value: r => r.pointercrate && r.pointercrate.position + (r.pointercrate.unratedBy === undefined ? 0 : 1000) },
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

const position = (level: Level) => (level.legacy ? "Legacy" : `${level.unratedBy === undefined ? "" : "Rated+ "}#${level.position}`);

function PositionCell({ level, missing }: { level?: Level; missing: string }) {
  const unrated = level?.unratedBy !== undefined;
  return <td className={!level || level.legacy || unrated ? "none" : undefined} title={unrated ? "Todavía no tiene rate en el juego" : undefined}>{level ? position(level) : missing}</td>;
}

/** Cada nivel es una tarjeta. Con poco ancho, sus datos se acomodan y los recuadros se abren con "Editar datos" (.cards en styles.css). */
export function EntriesTable({ entries, lists: { aredl, pointercrate }, onDate, readOnly = false, records, recordsComplete = false }: Props) {
  const tracker = useTracker();
  const { firstList } = useLevels();
  const [sort, setSort] = useState<SortKey>("top");
  const [open, setOpen] = useState<string[]>([]);

  const rows: Row[] = byAredl(entries, { aredl, pointercrate })
    .map((entry, index) => {
      const level = findLevel(aredl, entry);
      const estimate = level && entry.topThen === null && entry.date && entry.date < AREDL_START
        ? estimatePosition(level, entry.date, aredl, firstList) : null;
      return { entry, index, aredl: level, pointercrate: findLevel(pointercrate, entry), estimate, record: records?.get(level?.id ?? "") };
    })
    .sort((a, b) => compare(a, b, COLUMNS[sort]));

  function numberCell(row: Row, field: "attempts" | "worstFail" | "enjoyment" | "topThen", label: string, limits: { min: number; max?: number; step?: string }) {
    const { name } = row.entry;
    const estimate = field === "topThen" && row.estimate !== null ? `≈ ${row.estimate}` : undefined;
    const title = estimate && "Estimado: la AREDL todavía no existía";
    const className = `field ${field}`;
    if (readOnly) return <td title={title} className={`${className} ${estimate ? "none" : ""}`} data-label={COLUMNS[field].label} data-empty={!estimate && row.entry[field] === null || undefined}>{estimate ?? row.entry[field]?.toLocaleString("es") ?? "—"}</td>;
    return (
      <td className={className} data-label={COLUMNS[field].label}>
        <CellInput
          type="number" aria-label={label} placeholder={estimate} title={title} {...limits} value={row.entry[field]}
          onCommit={value => tracker.updateEntry(name, { [field]: value === null ? null : Number(value) })}
        />
      </td>
    );
  }

  const columns = (Object.entries(COLUMNS) as [SortKey, Column][]).filter(([key]) => key !== "record" || records !== undefined);

  if (!entries.length) return (
    <p id="empty">Todavía no hay niveles.{!readOnly && " Agrega arriba el primer extreme que hayas completado."}</p>
  );
  return (
    <div className={readOnly ? "cards read-only" : "cards"}>
      <label className="sort">Ordenar por <select value={sort} onChange={event => setSort(event.target.value as SortKey)}>
        {columns.map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <table style={{ "--rest": columns.length - (readOnly ? 2 : 1) } as CSSProperties}>
        <thead>
          <tr>
            {columns.map(([key, { label, title, descending }]) => (
              <th key={key} data-sort={key} aria-sort={key !== sort ? undefined : descending ? "descending" : "ascending"}>
                <button title={title} onClick={() => setSort(key)}>{label}</button>
              </th>
            ))}
            {!readOnly && <th />}
          </tr>
        </thead>
        {rows.map(row => {
          const { entry, index } = row;
          const { name } = entry;
          const missing = [entry.topThen ?? row.estimate, entry.attempts, entry.worstFail, entry.enjoyment, entry.date].filter(value => value === null).length;
          const left = missing > 0 ? ` (${missing === 1 ? "falta" : "faltan"} ${missing})` : "";
          const isOpen = open.includes(name);
          return (
            <tbody key={name} className={isOpen ? "open" : undefined} style={tierStyle(row.aredl?.tier)}>
              <tr>
                <td className="rank">{index + 1}</td>
                <td className="name">
                  <span className="title">{name}</span>
                  <div className="short">
                    {[row.aredl && `AREDL ${position(row.aredl)}`, row.pointercrate && `${row.pointercrate.unratedBy === undefined ? "Pointercrate " : ""}${position(row.pointercrate)}`].filter(Boolean).join(", ")}
                    {entry.attempts !== null && <div>{entry.attempts.toLocaleString("es")} {entry.attempts === 1 ? "intento" : "intentos"}</div>}
                    {records && <div>Estado: <RecordBadge record={row.record} complete={recordsComplete} /></div>}
                  </div>
                  {entry.notes && <p>{entry.notes}</p>}
                  {entry.video && <a href={entry.video} target="_blank" rel="noreferrer" aria-label={`Ver video de ${name}`}>Ver video</a>}
                  {!readOnly && <button
                    className="edit" aria-expanded={isOpen} aria-label={`Editar datos de ${name}${left}`}
                    onClick={() => setOpen(isOpen ? open.filter(other => other !== name) : [...open, name])}
                  >
                    Editar datos{left}
                  </button>}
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
                <td className="tier-cell"><TierBadge tier={row.aredl?.tier} /></td>
                <PositionCell level={row.aredl} missing="—" />
                {numberCell(row, "topThen", `Puesto de ${name} al completarlo`, { min: 1 })}
                <PositionCell level={row.pointercrate} missing={pointercrate.length ? "Fuera del 150" : "—"} />
                {records !== undefined && <td>{records ? <RecordBadge record={row.record} complete={recordsComplete} /> : "—"}</td>}
                {numberCell(row, "attempts", `Intentos en ${name}`, { min: 1 })}
                {numberCell(row, "worstFail", `Worst fail en ${name}`, { min: 0, max: 100, step: "any" })}
                {numberCell(row, "enjoyment", `Enjoyment de ${name}`, { min: 0, max: 100, step: "any" })}
                <td className="field" data-label="Fecha" data-empty={entry.date === null || undefined}>
                  {readOnly ? entry.date?.split("-").reverse().join("/") ?? "—" : <CellInput
                    className="date" type="date" min={GD_RELEASE} max={today()}
                    aria-label={`Fecha en que completaste ${name}`} value={entry.date}
                    onCommit={date => {
                      tracker.updateEntry(name, { date });
                      if (date) onDate?.(name, date);
                    }}
                  />}
                </td>
                {!readOnly && <td className="field">
                  <button
                    className="del" aria-label={`Quitar ${name}`}
                    onClick={async () => {
                      if (await ask(`¿Quitar ${name} de tu lista?`, "Quitar", "Se borra todo lo que anotaste de este nivel. No se puede deshacer.", true)) tracker.removeEntry(name);
                    }}
                  >
                    Quitar
                  </button>
                </td>}
              </tr>
              <tr className="progress-row">
                <td colSpan={columns.length + (readOnly ? 0 : 1)}><ProgressBar percent={entry.worstFail} completed /></td>
              </tr>
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
