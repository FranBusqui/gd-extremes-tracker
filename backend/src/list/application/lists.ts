import { hasDuplicates, type Entry, type Goal } from "../domain/list.ts";
import type { ListStore } from "./ports.ts";

export function createLists(store: ListStore) {
  return {
    get: store.getList,

    async save(userId: string, expectedVersion: number, entries: Entry[], goals?: Goal[]) {
      if (hasDuplicates(entries) || (goals && hasDuplicates(goals))) return "duplicates";
      return (await store.saveList(userId, expectedVersion, entries, goals)) ?? "conflict";
    },
  };
}

export type Lists = ReturnType<typeof createLists>;
