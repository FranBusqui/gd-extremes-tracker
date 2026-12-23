import { useState } from "react";
import { GD_RELEASE, today } from "../lib/dates";
import { findLevel, isLegacy, move, type Entry, type Level } from "../lib/entries";
import { patchEntry, saveEntries } from "../lib/store";
import { CellInput } from "./CellInput";

interface Props {
  entries: Entry[];
  aredl: Level[];
  pointercrate: Level[];
  onDate: (name: string, date: string) => void;
}

interface Row {
  entry: Entry;
  /** Lugar en la lista personal, desde 0. */
  index: number;
  aredl?: Level;
  pointercrate?: Level;
}

interface Column {
  label: string;
  title?: string;
  descending?: boolean;
  value: (row: Row) => string | number | null | undefined;
}

const COLUMNS = {
  mine: { label: "Mi top", value: r => r.index },
  name: { label: "Nivel", value: r => r.entry.name.toLowerCase() },
  aredl: { label: "AREDL", value: r => r.aredl?.position },
  topThen: { label: "Al completarlo", title: "Puesto en la AREDL cuando lo completaste", value: r => r.entry.topThen },
  pointercrate: { label: "Pointercrate", value: r => r.pointercrate?.position },
  attempts: { label: "Intentos", descending: true, value: r => r.entry.attempts },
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
  return isLegacy(level) ? <td className="none">Legacy</td> : <td>#{level.position}</td>;
}

export function EntriesTable({ entries, aredl, pointercrate, onDate }: Props) {
  const [sort, setSort] = useState<SortKey>("mine");
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  const rows: Row[] = entries
    .map((entry, index) => ({
      entry, index, aredl: findLevel(aredl, entry), pointercrate: findLevel(pointercrate, entry),
    }))
    .sort((a, b) => compare(a, b, COLUMNS[sort]));

  function endDrag() {
    setDragged(null);
    setOver(null);
  }

  function dropClass(index: number) {
    if (dragged === null || over !== index) return undefined;
    return index > dragged ? "drop below" : "drop";
  }

  function numberCell(row: Row, field: "attempts" | "enjoyment" | "topThen", label: string, limits: { min: number; max?: number; step?: string }) {
    const { name } = row.entry;
    return (
      <td>
        <CellInput
          className={field} type="number" aria-label={label} {...limits} value={row.entry[field]}
          onCommit={value => patchEntry(name, { [field]: value === null ? null : Number(value) })}
        />
      </td>
    );
  }

  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th />
            {(Object.entries(COLUMNS) as [SortKey, Column][]).map(([key, { label, title, descending }]) => (
              <th key={key} data-sort={key} aria-sort={key !== sort ? undefined : descending ? "descending" : "ascending"}>
                <button title={title} onClick={() => setSort(key)}>{label}</button>
              </th>
            ))}
            <th />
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
                onDragOver={ev => {
                  if (dragged === null) return;
                  ev.preventDefault();
                  setOver(index);
                }}
                onDrop={ev => {
                  if (dragged === null) return;
                  ev.preventDefault();
                  saveEntries(move(entries, dragged, index));
                  endDrag();
                }}
              >
                <td
                  className="handle" title="Arrastra para reordenar"
                  draggable={sort === "mine"} style={{ visibility: sort === "mine" ? undefined : "hidden" }}
                  onDragStart={ev => {
                    ev.dataTransfer.setData("text/plain", name);
                    ev.dataTransfer.setDragImage(ev.currentTarget.parentElement!, 0, 0);
                    setDragged(index);
                  }}
                >
                  ⠿
                </td>
                <td>
                  <CellInput
                    className="rank" type="number" min={1} max={entries.length} required
                    aria-label={`Puesto de ${name} en mi top`} value={index + 1}
                    onCommit={value => saveEntries(move(entries, index, Number(value) - 1))}
                  />
                </td>
                <td className="name">{name}</td>
                <PositionCell level={row.aredl} missing="—" />
                {numberCell(row, "topThen", `Puesto de ${name} al completarlo`, { min: 1 })}
                <PositionCell level={row.pointercrate} missing={pointercrate.length ? "Fuera del 150" : "—"} />
                {numberCell(row, "attempts", `Intentos en ${name}`, { min: 1 })}
                {numberCell(row, "enjoyment", `Enjoyment de ${name}`, { min: 0, max: 100, step: "any" })}
                <td>
                  <CellInput
                    className="date" type="date" min={GD_RELEASE} max={today()}
                    aria-label={`Fecha en que completaste ${name}`} value={entry.date}
                    onCommit={date => {
                      patchEntry(name, { date });
                      if (date) onDate(name, date);
                    }}
                  />
                </td>
                <td>
                  <button
                    className="del" aria-label={`Quitar ${name}`}
                    onClick={() => confirm(`¿Quitar ${name} de tu lista?`) && saveEntries(entries.toSpliced(index, 1))}
                  >
                    Quitar
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!entries.length && <p id="empty">Todavía no hay niveles. Agrega arriba el primer extreme que hayas completado.</p>}
    </div>
  );
}
