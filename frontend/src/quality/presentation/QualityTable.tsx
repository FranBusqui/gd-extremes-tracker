import { findLevel, type Lists } from "../../levels/domain/levels";
import { TierBadge } from "../../levels/presentation/TierBadge";
import { tierStyle } from "../../levels/presentation/tiers";
import type { Entry } from "../../list/domain/entries";
import { useTracker } from "../../list/presentation/TrackerContext";
import { CellInput } from "../../shared/presentation/CellInput";
import { ranking, WEIGHTS } from "../domain/quality";

const LABELS: Record<keyof typeof WEIGHTS, string> = { gameplay: "Gameplay", decoration: "Decoración", song: "Canción" };
const CRITERIA = Object.entries(LABELS) as [keyof typeof WEIGHTS, string][];

interface Props {
  entries: Entry[];
  lists: Lists;
  /** Para perfiles: muestra los datos sin poder editarlos, y solo los niveles con algún puntaje. */
  readOnly?: boolean;
}

export function QualityTable({ entries, lists: { aredl }, readOnly = false }: Props) {
  const tracker = useTracker();
  const { rated, unrated } = ranking(readOnly ? entries.filter(entry => CRITERIA.some(([field]) => entry[field] !== null)) : entries);

  const heading = (text: string, count: number) => <tr key={text}><th colSpan={7}>{text} ({count})</th></tr>;

  function row(entry: Entry, place: number | null, total: number | null) {
    const { name } = entry;
    const tier = findLevel(aredl, entry)?.tier;
    return (
      <tr key={`level-${name}`} style={tierStyle(tier)}>
        <td className="rank">{place ?? <span className="none">—</span>}</td>
        <td className="name">{name}</td>
        <td><TierBadge tier={tier} /></td>
        {CRITERIA.map(([field, label]) => readOnly
          ? <td key={field} className={entry[field] === null ? "none" : undefined}>{entry[field]?.toLocaleString("es") ?? "—"}</td>
          : (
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
    <div className="scroll compact">
      {rated.length + unrated.length > 0 ? (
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
      ) : <p id="empty">Todavía no hay niveles {readOnly ? "puntuados" : "en tu lista"}.</p>}
    </div>
  );
}
