// Cómo se muestran los pendientes.
import type { Goal } from "../../list/domain/goal";

/** Ya lo está jugando; si no, solo quiere pasárselo. */
export const started = ({ attempts, progress }: Goal) => attempts !== null || progress !== null;

/** Primero los empezados, del más avanzado al menos. El resto queda en el orden en que se agregó. */
export const sortGoals = (goals: Goal[]) => goals.toSorted((a, b) =>
  Number(started(b)) - Number(started(a)) || (b.progress ?? -1) - (a.progress ?? -1));
