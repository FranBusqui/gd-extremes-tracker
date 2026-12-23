import { same, type Entry } from "../domain/entries";

export const writeBackup = (entries: Entry[]) => JSON.stringify(entries, null, 2);

/** Valida una copia que viene de afuera. Lanza si no sirve. */
export function parseBackup(text: string): Entry[] {
  const data: unknown = JSON.parse(text);
  const optional = (n: unknown, max: number) => n == null || (typeof n === "number" && n >= 0 && n <= max);
  const optionalInt = (n: unknown) => optional(n, 2_147_483_647) && (n == null || Number.isInteger(n));
  const optionalDate = (d: unknown) =>
    d == null || (typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)));
  const optionalText = (t: unknown) => t == null || (typeof t === "string" && t.length <= 500);
  if (!Array.isArray(data)) throw new Error("no es una lista");
  return data.map((e, i) => {
    if (typeof e?.name !== "string" || !e.name.trim() || e.name.length > 200 ||
        !optionalInt(e.attempts) || !optional(e.enjoyment, 100) || !optionalInt(e.levelId) ||
        !optionalInt(e.topThen) || !optionalDate(e.date) || !optional(e.worstFail, 100) ||
        !optionalText(e.notes) || !optionalText(e.video) || (e.video != null && !/^https?:\/\/\S+$/.test(e.video)))
      throw new Error(`el nivel ${i + 1} tiene datos inválidos`);
    if (data.findIndex(o => typeof o?.name === "string" && same(o.name, e.name)) !== i)
      throw new Error(`"${e.name}" está repetido`);
    return {
      name: e.name.trim(), levelId: e.levelId ?? null, attempts: e.attempts ?? null,
      enjoyment: e.enjoyment ?? null, date: e.date ?? null, topThen: e.topThen ?? null,
      worstFail: e.worstFail ?? null, video: e.video ?? null, notes: e.notes ?? null,
    };
  });
}
