import type { Entry } from "./entries";
import { settle, sortGoals, type Goal } from "./goals";

const goal = (name: string, progress: number | null = null, attempts: number | null = null): Goal => ({ name, levelId: null, attempts, progress });
const entry = (name: string, rest: Partial<Entry> = {}): Entry =>
  ({ name, levelId: null, attempts: null, enjoyment: null, date: null, topThen: null, worstFail: null, video: null, notes: null, ...rest });

test("sortGoals pone primero los empezados, del más avanzado al menos", () => {
  const goals = [goal("Quiero 1"), goal("Sin progreso", null, 50), goal("Cero", 0), goal("Quiero 2"), goal("Casi", 98)];
  expect(sortGoals(goals).map(g => g.name)).toEqual(["Casi", "Cero", "Sin progreso", "Quiero 1", "Quiero 2"]);
});

test("settle saca los completados y conserva sus datos sin pisar los de la lista", () => {
  const goals = [goal("Zodiac", 87, 12000), goal("Acheron", 5, 100), goal("Tartarus", 40, 300)];
  const { entries, goals: left } = settle([entry("zodiac "), entry("Tartarus", { attempts: 9000 }), entry("Otro")], goals);
  expect(left).toEqual([goals[1]]);
  expect(entries).toEqual([
    entry("zodiac ", { attempts: 12000, worstFail: 87 }), entry("Tartarus", { attempts: 9000, worstFail: 40 }), entry("Otro"),
  ]);
});
