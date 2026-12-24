import type { Entry, Goal, List } from "../domain/list.ts";

export interface ListStore {
  getList(userId: string): Promise<List>;
  /**
   * Devuelve la versión nueva, o null si la guardada ya no es expectedVersion.
   * Sin goals, los pendientes quedan como estaban.
   */
  saveList(userId: string, expectedVersion: number, entries: Entry[], goals?: Goal[]): Promise<number | null>;
}
