import type { EntryRepository } from "../application/ports";
import type { Entry } from "../domain/entries";
import type { Goal } from "../domain/goals";

const KEY = "extremes";
const GOALS_KEY = "extremes-goals";

export function createLocalStorageEntries(): EntryRepository {
  // Las listas guardadas por la primera versión no tienen todos los campos.
  const read = (): Entry[] =>
    JSON.parse(localStorage.getItem(KEY) ?? "[]").map((e: Pick<Entry, "name" | "levelId" | "attempts" | "enjoyment"> & Partial<Entry>) => ({ date: null, topThen: null, worstFail: null, video: null, notes: null, ...e }));

  const readGoals = (): Goal[] => JSON.parse(localStorage.getItem(GOALS_KEY) ?? "[]");

  let entries = read(), goals = readGoals();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());

  // Otra pestaña cambió la lista: sin esto, la próxima edición aquí la pisaría.
  window.addEventListener("storage", () => {
    entries = read();
    goals = readGoals();
    notify();
  });

  return {
    get: () => entries,
    goals: () => goals,
    save(nextEntries, nextGoals) {
      // La lista primero: si se corta a la mitad, un nivel completado queda repetido y no perdido.
      localStorage.setItem(KEY, JSON.stringify(nextEntries));
      localStorage.setItem(GOALS_KEY, JSON.stringify(nextGoals));
      entries = nextEntries;
      goals = nextGoals;
      notify();
    },
    problem: () => null,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
