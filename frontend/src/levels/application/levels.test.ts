import type { Level } from "../domain/levels";
import { createLevels } from "./levels";
import type { LevelSource } from "./ports";

test("loadLists entrega la lista que respondió aunque falle la otra", async () => {
  const pointercrate: Level[] = [{ id: "Marks", name: "Marks", position: 101, levelId: 101, legacy: false, tier: null }];
  const source = { aredl: async () => { throw new Error("caída"); }, pointercrate: async () => pointercrate, last: () => ({ aredl: [], pointercrate: [] }) };
  expect(await createLevels(source as unknown as LevelSource).loadLists()).toEqual({ aredl: undefined, pointercrate });
});

test("loadLists no repite el pedido al cambiar de página, salvo que haya fallado", async () => {
  let requests = 0, down = true;
  const source = {
    aredl: async () => { requests++; if (down) throw new Error("caída"); return []; },
    pointercrate: async () => [],
    last: () => ({ aredl: [], pointercrate: [] }),
  };
  const levels = createLevels(source as unknown as LevelSource);
  await levels.loadLists();
  down = false;
  await levels.loadLists();
  await levels.loadLists();
  expect(requests).toBe(2);
});
