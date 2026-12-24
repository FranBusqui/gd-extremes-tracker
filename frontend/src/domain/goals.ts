// Los pendientes: niveles que el usuario todavía no completó.
import { same, type Entry } from "./entries";

export interface Goal {
  name: string;
  levelId: number | null;
  attempts: number | null;
  /** El porcentaje más alto al que llegó. */
  progress: number | null;
}

/** Ya lo está jugando; si no, solo quiere pasárselo. */
export const started = ({ attempts, progress }: Goal) => attempts !== null || progress !== null;

/** Primero los empezados, del más avanzado al menos. El resto queda en el orden en que se agregó. */
export const sortGoals = (goals: Goal[]) => goals.toSorted((a, b) =>
  Number(started(b)) - Number(started(a)) || (b.progress ?? -1) - (a.progress ?? -1));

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
