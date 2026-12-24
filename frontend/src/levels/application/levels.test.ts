import type { Level } from "../domain/levels";
import { createLevels } from "./levels";
import type { LevelSource } from "./ports";

test("loadLists entrega la lista que respondió aunque falle la otra", async () => {
  const pointercrate: Level[] = [{ id: "Marks", name: "Marks", position: 101, levelId: 101, legacy: false, tier: null }];
  const source = { aredl: async () => { throw new Error("caída"); }, pointercrate: async () => pointercrate };
  expect(await createLevels(source as unknown as LevelSource).loadLists()).toEqual({ aredl: undefined, pointercrate });
});
