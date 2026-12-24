import { findLevel, type Level } from "../../levels/domain/levels";
import type { Entry } from "../../list/domain/entries";

/** El nivel mejor ubicado hoy en la AREDL. Los legacy no cuentan. */
export function hardest(entries: Entry[], aredl: Level[]) {
  return entries
    .map(e => findLevel(aredl, e))
    .filter(l => l !== undefined && !l.legacy)
    .reduce((best, l) => (!best || l!.position < best.position ? l : best), undefined);
}

/** null si no hay ningún valor. */
export function average(values: (number | null)[]) {
  const known = values.filter(n => n !== null);
  return known.length ? known.reduce((sum, n) => sum + n, 0) / known.length : null;
}

/** Cuántos valores hay desde cada mínimo hasta el anterior. Los mínimos van de mayor a menor. */
export function distribution(values: (number | null)[], minimums: number[]) {
  const counts = minimums.map(() => 0);
  for (const n of values) {
    const i = n === null ? -1 : minimums.findIndex(min => n >= min);
    if (i >= 0) counts[i]++;
  }
  return counts;
}

/** Agrupa por año ("AAAA") o por mes ("AAAA-MM"). Los que no tienen fecha quedan afuera. */
export function byPeriod(entries: Entry[], period: "year" | "month") {
  const length = period === "year" ? 4 : 7;
  return Map.groupBy(entries.filter(e => e.date !== null), e => e.date!.slice(0, length));
}
