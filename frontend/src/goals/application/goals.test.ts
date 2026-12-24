import type { Level } from "../../levels/domain/levels";
import type { Entry } from "../../list/domain/entries";
import type { Goal } from "../../list/domain/goal";
import { today } from "../../shared/domain/dates";
import { createGoals } from "./goals";

const level = (name: string, position: number): Level => ({ id: name, name, position, levelId: position, legacy: false, tier: null });
const lists = { aredl: [level("Tartarus", 114), level("Bloodbath", 887)], pointercrate: [] };
const goal = (name: string, progress: number | null = null, attempts: number | null = null) => ({ name, attempts, progress });

function setup(completed: string[]) {
  let entries: Entry[] = completed.map(name =>
    ({ name, levelId: null, attempts: null, enjoyment: null, date: null, topThen: null, worstFail: null, video: null, notes: null }));
  let goals: Goal[] = [];
  const tracker = {
    entries: () => entries,
    goals: () => goals,
    save(nextEntries: Entry[], nextGoals = goals) {
      entries = nextEntries;
      goals = nextGoals;
    },
  };
  return { tracker, goals: createGoals(tracker) };
}

test("addGoal usa el nombre oficial y rechaza repetidos, completados y desconocidos", () => {
  const { tracker, goals } = setup(["Tartarus"]);
  expect(goals.addGoal(goal("bloodbath", 60), lists).result).toBe("added");
  expect(goals.addGoal(goal("BLOODBATH"), lists).result).toBe("duplicate");
  expect(goals.addGoal(goal("tartarus"), lists).result).toBe("completed");
  expect(goals.addGoal(goal("Raro"), lists).result).toBe("unknown");
  expect(goals.addGoal(goal("Raro"), lists, true).result).toBe("added");
  goals.updateGoal("Raro", { attempts: 5 });
  expect(tracker.goals()).toEqual([{ ...goal("Bloodbath", 60), levelId: 887 }, { ...goal("Raro", null, 5), levelId: null }]);
  goals.removeGoal("Raro");
  expect(tracker.goals()).toHaveLength(1);
});

test("completeGoal agrega el pendiente a la lista en su lugar, con la fecha y el puesto de hoy", () => {
  const { tracker, goals } = setup(["Bloodbath"]);
  goals.addGoal(goal("Tartarus", 91, 20000), lists);
  goals.completeGoal(tracker.goals()[0], lists);
  expect(tracker.entries()).toMatchObject([{ name: "Tartarus", levelId: 114, date: today(), topThen: 114 }, { name: "Bloodbath" }]);
});
