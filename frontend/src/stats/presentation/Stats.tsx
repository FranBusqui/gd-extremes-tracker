import { useState, type ReactNode } from "react";
import { findLevel, type Lists } from "../../levels/domain/levels";
import { TIERS, tierStyle } from "../../levels/presentation/tiers";
import type { Entry } from "../../list/domain/entries";
import { average, byPeriod, calendar, distribution, hardest, record } from "../domain/stats";

const NO_TIER = "Sin tier";
const ENJOYMENT = [90, 80, 70, 60, 50, 40, 30, 20, 10, 0];
const WORST_FAIL = [95, 90, 85, 80, 70, 60, 50, 0]; // casi todos mueren cerca del final
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i).toLocaleString("es", { month: "long" }));

interface Bar {
  label: string;
  count: number;
  /** Texto a la derecha de la cantidad. */
  detail?: string;
  tier?: string;
}

function Bars({ title, bars, total, children }: { title: string; bars: Bar[]; total?: number; children?: ReactNode }) {
  const max = Math.max(1, ...bars.map(b => b.count));
  const counted = bars.reduce((sum, b) => sum + b.count, 0);
  return (
    <section>
      <h2>{title}</h2>
      {children}
      {total !== undefined && counted < total && <p>Con este dato: {counted} de {total}</p>}
      <ul className="bars">
        {bars.map(({ label, count, detail, tier }) => (
          <li key={label} title={counted ? `${label}: ${count} de ${counted} (${Math.round(count / counted * 100)} %)` : undefined}>
            <span>{label}</span>
            <span className="track" aria-hidden="true">
              {count > 0 && <span className="bar" style={{ ...(tier === NO_TIER ? { background: "var(--muted)" } : tierStyle(tier)), width: `${count / max * 100}%` }} />}
            </span>
            <span className="value">{count}</span>
            {detail !== undefined && <span className="detail">{detail}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** De menor a mayor, como los años. */
const ranges = (values: (number | null)[], minimums: number[]): Bar[] =>
  distribution(values, minimums).map((count, i) => ({ label: `${minimums[i]}–${i ? minimums[i - 1] - 1 : 100}`, count })).toReversed();

function Calendar({ entries, lists: { aredl }, years }: { entries: Entry[]; lists: Lists; years: string[] }) {
  const [year, setYear] = useState("");
  const names = (completed: Entry[]) =>
    completed.map(e => (year ? e.name : `${e.name} (${e.date!.slice(0, 4)})`)).join(", ");
  return (
    <section className="calendar">
      <h2>Calendario</h2>
      <label>Año <select value={year} onChange={ev => setYear(ev.target.value)}>
        <option value="">Todos</option>
        {years.map(y => <option key={y}>{y}</option>)}
      </select></label>
      <div>
        {calendar(entries, year).map((days, month) => (
          <section key={month}>
            <h3>{MONTHS[month]}</h3>
            {/* Los mismos datos están en la lista de abajo. Con un año elegido, la semana empieza el lunes. */}
            <div className="days" aria-hidden="true">
              {year && ["L", "M", "X", "J", "V", "S", "D"].map(day => <span key={day}>{day}</span>)}
              {days.map((completed, i) => (
                <span
                  key={i} className={completed.length ? "done" : undefined} title={names(completed) || undefined}
                  style={{
                    ...tierStyle(hardest(completed, aredl)?.tier),
                    gridColumnStart: year && !i ? (new Date(Number(year), month).getDay() + 6) % 7 + 1 : undefined,
                  }}
                >{i + 1}</span>
              ))}
            </div>
            <ul>{days.map((completed, i) => completed.length > 0 && <li key={i}><b>{i + 1}</b> {names(completed)}</li>)}</ul>
          </section>
        ))}
      </div>
    </section>
  );
}

function Charts({ entries, lists }: { entries: Entry[]; lists: Lists }) {
  const { aredl } = lists;
  const [chosenYear, setChosenYear] = useState("");
  const years = byPeriod(entries, "year");
  const months = byPeriod(entries, "month");
  const order = [...years.keys()].sort();
  const latestFirst = order.toReversed(); // para elegir uno, el actual a mano
  const year = years.has(chosenYear) ? chosenYear : latestFirst[0];

  const tiers = Map.groupBy(entries, e => {
    const tier = findLevel(aredl, e)?.tier;
    return tier && tier in TIERS ? tier : NO_TIER;
  });
  const period = (label: string, completed: Entry[] = []): Bar =>
    ({ label, count: completed.length, detail: hardest(completed, aredl)?.name ?? "" });

  return (
    <div className="charts">
      {aredl.length > 0 && <Bars
        title="Por tier"
        bars={[...Object.keys(TIERS), NO_TIER].filter(t => tiers.has(t)).map(t => ({ label: t, count: tiers.get(t)!.length, tier: t }))}
      />}
      <Bars title="Enjoyment" total={entries.length} bars={ranges(entries.map(e => e.enjoyment), ENJOYMENT)} />
      <Bars title="Worst fail (%)" total={entries.length} bars={ranges(entries.map(e => e.worstFail), WORST_FAIL)} />
      <Bars title="Por año, con el más difícil" total={entries.length} bars={order.map(y => period(y, years.get(y)))} />
      {year && <Bars title="Por mes, con el más difícil" bars={MONTHS.map((month, i) => period(month, months.get(`${year}-${String(i + 1).padStart(2, "0")}`)))}>
        <label>Año <select value={year} onChange={ev => setChosenYear(ev.target.value)}>
          {latestFirst.map(y => <option key={y}>{y}</option>)}
        </select></label>
      </Bars>}
      {order.length > 0 && <section>
        <h2>Mayor y menor enjoyment de cada año</h2>
        <table>
          <thead><tr><th>Año</th><th>Mayor</th><th>Menor</th></tr></thead>
          <tbody>
            {order.map(y => (
              <tr key={y}>
                <th scope="row">{y}</th>
                <td><RecordValue entries={years.get(y)!} field="enjoyment" pick={Math.max} /></td>
                <td><RecordValue entries={years.get(y)!} field="enjoyment" pick={Math.min} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>}
      {year && <Calendar entries={entries} lists={lists} years={latestFirst} />}
    </div>
  );
}

const number = (n: number | null, digits = 0) => n?.toLocaleString("es", { maximumFractionDigits: digits }) ?? "—";

/** Un récord con su nivel. Si empatan varios, el primero y cuántos más: los nombres, al pasar el mouse. */
function RecordValue({ entries, field, pick }: { entries: Entry[]; field: "attempts" | "enjoyment" | "worstFail"; pick: typeof Math.max }) {
  const [first, ...tied] = record(entries, field, pick);
  if (!first) return "—";
  return <span title={tied.length ? [first, ...tied].map(e => e.name).join(", ") : undefined}>
    {number(first[field], 2)} ({first.name}{tied.length > 0 && ` y ${tied.length} más`})
  </span>;
}

export function Summary({ entries, lists }: { entries: Entry[]; lists: Lists }) {
  const top = hardest(entries, lists.aredl);
  return (
    <dl className="stats">
      <div><dt>Extremes completados</dt><dd>{entries.length}</dd></div>
      <div><dt>Más difícil según la AREDL</dt><dd>{top ? `${top.name} (#${top.position})` : "—"}</dd></div>
      <div><dt>Intentos en total</dt><dd>{number(entries.reduce((sum, e) => sum + (e.attempts ?? 0), 0))}</dd></div>
      <div><dt>Enjoyment promedio</dt><dd>{number(average(entries.map(e => e.enjoyment)), 1)}</dd></div>
    </dl>
  );
}

export function Stats({ entries, lists }: { entries: Entry[]; lists: Lists }) {
  return (
    <>
      <Summary entries={entries} lists={lists} />
      <dl className="stats">
        <div><dt>Más intentos</dt><dd><RecordValue entries={entries} field="attempts" pick={Math.max} /></dd></div>
        <div><dt>Menos intentos</dt><dd><RecordValue entries={entries} field="attempts" pick={Math.min} /></dd></div>
        <div><dt>Intentos promedio</dt><dd>{number(average(entries.map(e => e.attempts)))}</dd></div>
        <div><dt>Mayor enjoyment</dt><dd><RecordValue entries={entries} field="enjoyment" pick={Math.max} /></dd></div>
        <div><dt>Menor enjoyment</dt><dd><RecordValue entries={entries} field="enjoyment" pick={Math.min} /></dd></div>
        <div><dt>Worst fail más alto</dt><dd><RecordValue entries={entries} field="worstFail" pick={Math.max} /></dd></div>
        <div><dt>Worst fail más bajo</dt><dd><RecordValue entries={entries} field="worstFail" pick={Math.min} /></dd></div>
        <div><dt>Worst fail promedio</dt><dd>{number(average(entries.map(e => e.worstFail)), 1)}</dd></div>
      </dl>
      <Charts entries={entries} lists={lists} />
    </>
  );
}
