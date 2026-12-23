import type { EntryRepository } from "../application/ports";
import type { Entry } from "../domain/entries";

const KEY = "extremes";

export function createLocalStorageEntries(): EntryRepository {
  // Las listas guardadas por la primera versión no tienen todos los campos.
  const read = (): Entry[] =>
    JSON.parse(localStorage.getItem(KEY) ?? "[]").map((e: Pick<Entry, "name" | "levelId" | "attempts" | "enjoyment"> & Partial<Entry>) => ({ date: null, topThen: null, worstFail: null, video: null, notes: null, ...e }));

  let entries = read();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());

  // Otra pestaña cambió la lista: sin esto, la próxima edición aquí la pisaría.
  window.addEventListener("storage", () => {
    entries = read();
    notify();
  });

  return {
    get: () => entries,
    save(next) {
      localStorage.setItem(KEY, JSON.stringify(next));
      entries = next;
      notify();
    },
    problem: () => null,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
