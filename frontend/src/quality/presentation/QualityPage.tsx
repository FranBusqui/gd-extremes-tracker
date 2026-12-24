import { useState } from "react";
import { findLevel } from "../../levels/domain/levels";
import { TierBadge } from "../../levels/presentation/TierBadge";
import { tierStyle } from "../../levels/presentation/tiers";
import { useLists } from "../../levels/presentation/useLists";
import type { Entry } from "../../list/domain/entries";
import { ProblemAlert } from "../../list/presentation/ProblemAlert";
import { useEntries, useTracker } from "../../list/presentation/TrackerContext";
import { CellInput } from "../../shared/presentation/CellInput";
import { ranking, WEIGHTS } from "../domain/quality";

const LABELS: Record<keyof typeof WEIGHTS, string> = { gameplay: "Gameplay", decoration: "Decoración", song: "Canción" };
const CRITERIA = Object.entries(LABELS) as [keyof typeof WEIGHTS, string][];

/** Los niveles completados, del que más le gustó al que menos. */
export function QualityPage({ notice }: { notice: string }) {
  const tracker = useTracker();
  const entries = useEntries();
  const [status, setStatus] = useState("Cargando las listas…");
  const { aredl } = useLists(setStatus);
  const { rated, unrated } = ranking(entries);

  const heading = (text: string, count: number) => <tr key={text}><th colSpan={7}>{text} ({count})</th></tr>;

  function row(entry: Entry, place: number | null, total: number | null) {
    const { name } = entry;
    const tier = findLevel(aredl, entry)?.tier;
    return (
      <tr key={`level-${name}`} style={tierStyle(tier)}>
        <td className="rank">{place ?? <span className="none">—</span>}</td>
        <td className="name">{name}</td>
        <td><TierBadge tier={tier} /></td>
        {CRITERIA.map(([field, label]) => (
          <td key={field}>
            <CellInput
              type="number" min={0} max={100} step="any" aria-label={`${label} de ${name}`} value={entry[field]}
              onCommit={value => tracker.updateEntry(name, { [field]: value === null ? null : Number(value) })}
            />
          </td>
        ))}
        <td className={total === null ? "none" : "total"}>{total?.toLocaleString("es", { maximumFractionDigits: 1 }) ?? "—"}</td>
      </tr>
    );
  }

  return (
    <main className="narrow">
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      <header>
        <div>
          <h1>Ranking por calidad</h1>
          <p>Puntúa cada nivel de 0 a 100. Con los tres puntajes entra en el ranking. Se guarda solo y no cambia el orden de tu lista.</p>
        </div>
      </header>
      {notice && <p className="alert">{notice}</p>}
      <ProblemAlert />
      <p id="status" role="status">{status}</p>
      {entries.length > 0 ? (
        <div className="scroll compact">
          <table>
            <thead>
              <tr>
                <th>Puesto</th><th data-sort="name">Nivel</th><th>Tier</th>
                {CRITERIA.map(([field, label]) => <th key={field}>{label} ({WEIGHTS[field]} %)</th>)}
                <th>Total</th>
              </tr>
            </thead>
            {/* Un solo array: al completar los puntajes, la fila cambia de grupo sin perder el foco. */}
            <tbody id="rows">
              {[
                rated.length > 0 && heading("Ranking", rated.length),
                ...rated.map(({ entry, total }, i) => row(entry, i + 1, total)),
                unrated.length > 0 && heading("Faltan puntajes", unrated.length),
                ...unrated.map(({ entry }) => row(entry, null, null)),
              ]}
            </tbody>
          </table>
        </div>
      ) : <p>Todavía no hay niveles en tu lista.</p>}
    </main>
  );
}
