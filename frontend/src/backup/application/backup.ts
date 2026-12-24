import { same } from "../../levels/domain/levels";
import type { Entry } from "../../list/domain/entries";
import type { Goal } from "../../list/domain/goal";
import { isVideoUrl } from "../../shared/domain/video";

export const writeBackup = (entries: Entry[], goals: Goal[]) => JSON.stringify({ entries, goals }, null, 2);

/** Valida una copia que viene de afuera. Lanza si no sirve. Las copias viejas eran solo la lista: sus goals son undefined. */
export function parseBackup(text: string): { entries: Entry[]; goals?: Goal[] } {
  const data = JSON.parse(text);
  const optional = (n: unknown, max: number) => n == null || (typeof n === "number" && n >= 0 && n <= max);
  const optionalInt = (n: unknown) => optional(n, 2_147_483_647) && (n == null || Number.isInteger(n));
  const optionalDate = (d: unknown) =>
    d == null || (typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)));
  const optionalText = (t: unknown) => t == null || (typeof t === "string" && t.length <= 500);

  function parseLevels<T>(levels: unknown, parse: (level: any) => T | null) {
    if (!Array.isArray(levels)) throw new Error("no es una lista");
    return levels.map((e, i) => {
      const level = typeof e?.name === "string" && e.name.trim() && e.name.length <= 200 &&
        optionalInt(e.attempts) && optionalInt(e.levelId) && parse(e);
      if (!level) throw new Error(`el nivel ${i + 1} tiene datos inválidos`);
      if (levels.findIndex(o => typeof o?.name === "string" && same(o.name, e.name)) !== i)
        throw new Error(`"${e.name}" está repetido`);
      return { name: e.name.trim() as string, levelId: (e.levelId ?? null) as number | null, attempts: (e.attempts ?? null) as number | null, ...level };
    });
  }

  const entries = parseLevels(Array.isArray(data) ? data : data?.entries, e => {
    if (!optional(e.enjoyment, 100) ||
        !optionalInt(e.topThen) || !optionalDate(e.date) || !optional(e.worstFail, 100) ||
        !optional(e.gameplay, 100) || !optional(e.decoration, 100) || !optional(e.song, 100) ||
        !optionalText(e.notes) || !optionalText(e.video) || (e.video != null && !isVideoUrl(e.video)))
      return null;
    return {
      enjoyment: e.enjoyment ?? null, date: e.date ?? null, topThen: e.topThen ?? null,
      worstFail: e.worstFail ?? null, video: e.video ?? null, notes: e.notes ?? null,
      gameplay: e.gameplay ?? null, decoration: e.decoration ?? null, song: e.song ?? null,
    };
  });
  const goals = data.goals === undefined ? undefined
    : parseLevels(data.goals, g => (optional(g.progress, 100) ? { progress: (g.progress ?? null) as number | null } : null));
  return { entries, goals };
}
