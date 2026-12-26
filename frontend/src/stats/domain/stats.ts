import { findLevel, type Level } from "../../levels/domain/levels";
import type { Entry } from "../../list/domain/entries";
import { toDay } from "../../shared/domain/dates";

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

/** Los 12 meses, cada uno con los niveles de cada día. Con year "", junta los de todos los años. */
export function calendar(entries: Entry[], year: string) {
  const byDay = Map.groupBy(entries.filter(e => e.date?.startsWith(year)), e => e.date!.slice(5));
  const y = Number(year || 2024); // sin año, uno bisiesto: así está el 29 de febrero
  return Array.from({ length: 12 }, (_, month) =>
    Array.from({ length: new Date(y, month + 1, 0).getDate() }, (_, day) =>
      byDay.get(toDay(new Date(y, month, day + 1)).slice(5)) ?? []));
}

/** Los niveles con el valor más alto (Math.max) o más bajo (Math.min) de un dato. Varios si empatan; ninguno si no se anotó en ninguno. */
export function record(entries: Entry[], field: "attempts" | "enjoyment" | "worstFail", pick: typeof Math.max) {
  const known = entries.filter(e => e[field] !== null);
  const value = pick(...known.map(e => e[field]!));
  return known.filter(e => e[field] === value);
}
