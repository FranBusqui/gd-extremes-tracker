import { findLevel, same, type Lists } from "../../levels/domain/levels";
import type { Tracker } from "../../list/application/tracker";
import { insertAt } from "../../list/domain/entries";
import type { Goal } from "../../list/domain/goal";
import { today } from "../../shared/domain/dates";

/** Todo lo que se puede hacer con los pendientes. Se guardan junto con la lista. */
export function createGoals(tracker: Pick<Tracker, "entries" | "goals" | "save">) {
  return {
    addGoal(draft: Omit<Goal, "levelId">, { aredl, pointercrate }: Lists, allowUnknown = false) {
      const level = findLevel(aredl, draft) ?? findLevel(pointercrate, draft);
      const goal = { ...draft, name: level?.name ?? draft.name, levelId: level?.levelId ?? null };
      const { name } = goal;
      if (tracker.entries().some(e => same(e.name, name))) return { result: "completed", name } as const;
      if (tracker.goals().some(g => same(g.name, name))) return { result: "duplicate", name } as const;
      if (!level && !allowUnknown) return { result: "unknown", name } as const;
      tracker.save(tracker.entries(), [...tracker.goals(), goal]);
      return { result: "added", name } as const;
    },

    updateGoal: (name: string, patch: Partial<Goal>) =>
      tracker.save(tracker.entries(), tracker.goals().map(g => (g.name === name ? { ...g, ...patch } : g))),
    removeGoal: (name: string) => tracker.save(tracker.entries(), tracker.goals().filter(g => g.name !== name)),

    /** Pasa un pendiente a la lista con la fecha y el puesto de hoy. Sus intentos y su progreso los lleva settle. */
    completeGoal({ name, levelId }: Goal, { aredl }: Lists) {
      const level = findLevel(aredl, { name, levelId });
      tracker.save(insertAt(tracker.entries(), {
        name, levelId, date: today(), topThen: level && !level.legacy ? level.position : null,
        attempts: null, enjoyment: null, worstFail: null, video: null, notes: null,
      }, aredl));
    },
  };
}

export type Goals = ReturnType<typeof createGoals>;
