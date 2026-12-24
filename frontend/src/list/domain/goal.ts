import { same } from "../../levels/domain/levels";
import type { Entry } from "./entries";

/** Un pendiente: un nivel que todavía no completó. Se guarda junto con la lista. */
export interface Goal {
  name: string;
  levelId: number | null;
  attempts: number | null;
  /** El porcentaje más alto al que llegó. */
  progress: number | null;
}

/**
 * Un nivel completado deja de estar pendiente, sin importar cómo llegó a la lista.
 * Sus intentos y su progreso pasan a la lista si ahí faltan.
 */
export function settle(entries: Entry[], goals: Goal[]) {
  const goalOf = (entry: Entry) => goals.find(goal => same(goal.name, entry.name));
  return {
    entries: entries.map(entry => {
      const goal = goalOf(entry);
      return goal ? { ...entry, attempts: entry.attempts ?? goal.attempts, worstFail: entry.worstFail ?? goal.progress } : entry;
    }),
    goals: goals.filter(goal => !entries.some(entry => same(goal.name, entry.name))),
  };
}
