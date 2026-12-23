import { same, type Entry } from "../domain/entries";

export const writeBackup = (entries: Entry[]) => JSON.stringify(entries, null, 2);

/** Valida una copia que viene de afuera. Lanza si no sirve. */
export function parseBackup(text: string): Entry[] {
  const data: unknown = JSON.parse(text);
  const optional = (n: unknown, max = Infinity) =>
    n == null || (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max);
  const optionalDate = (d: unknown) =>
    d == null || (typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)));
  if (!Array.isArray(data)) throw new Error("no es una lista");
  return data.map((e, i) => {
    if (typeof e?.name !== "string" || !e.name.trim() ||
        !optional(e.attempts) || !optional(e.enjoyment, 100) || !optional(e.levelId) ||
        !optional(e.topThen) || !optionalDate(e.date))
      throw new Error(`el nivel ${i + 1} tiene datos inválidos`);
    if (data.findIndex(o => typeof o?.name === "string" && same(o.name, e.name)) !== i)
      throw new Error(`"${e.name}" está repetido`);
    return {
      name: e.name.trim(), levelId: e.levelId ?? null, attempts: e.attempts ?? null,
      enjoyment: e.enjoyment ?? null, date: e.date ?? null, topThen: e.topThen ?? null,
    };
  });
}
