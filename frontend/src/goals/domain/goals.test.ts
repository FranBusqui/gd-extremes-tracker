import type { Goal } from "../../list/domain/goal";
import { sortGoals } from "./goals";

const goal = (name: string, progress: number | null = null, attempts: number | null = null): Goal => ({ name, levelId: null, attempts, progress });

test("sortGoals pone primero los empezados, del más avanzado al menos", () => {
  const goals = [goal("Quiero 1"), goal("Sin progreso", null, 50), goal("Cero", 0), goal("Quiero 2"), goal("Casi", 98)];
  expect(sortGoals(goals).map(g => g.name)).toEqual(["Casi", "Cero", "Sin progreso", "Quiero 1", "Quiero 2"]);
});
