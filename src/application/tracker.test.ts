import type { Entry, Level } from "../domain/entries";
import type { LevelSource } from "./ports";
import { createTracker } from "./tracker";

const level = (name: string, position: number, legacy = false): Level => ({ id: name, name, position, levelId: position, legacy });
const lists = { aredl: [level("Tartarus", 114), level("Bloodbath", 887), level("KillerZone", 1713, true)], pointercrate: [level("Marks", 101)] };
const draft = (name: string, date: string | null = null) => ({ name, attempts: null, enjoyment: null, date });

function setup(source: Partial<LevelSource> = {}) {
  let saved: Entry[] = [];
  const tracker = createTracker(
    { get: () => saved, save: next => { saved = next; }, subscribe: () => () => {} },
    { aredl: async () => lists.aredl, pointercrate: async () => lists.pointercrate, history: async () => [], ...source },
  );
  return { tracker, summary: () => saved.map(e => [e.name, e.topThen]) };
}

test("addEntry usa el nombre oficial, el puesto de hoy y el orden de la AREDL", () => {
  const { tracker, summary } = setup();
  tracker.addEntry(draft("bloodbath"), lists);
  tracker.addEntry(draft("tartarus"), lists);
  expect(summary()).toEqual([["Tartarus", 114], ["Bloodbath", 887]]);
});

test("addEntry no guarda como puesto el de un legacy ni el de Pointercrate", () => {
  const { tracker, summary } = setup();
  tracker.addEntry(draft("KillerZone"), lists);
  tracker.addEntry(draft("Marks"), lists);
  expect(summary()).toEqual([["KillerZone", null], ["Marks", null]]);
});

test("addEntry rechaza repetidos y pide permiso para los desconocidos", () => {
  const { tracker, summary } = setup();
  tracker.addEntry(draft("Tartarus"), lists);
  expect(tracker.addEntry(draft("TARTARUS"), lists).result).toBe("duplicate");
  expect(tracker.addEntry(draft("Raro"), lists).result).toBe("unknown");
  expect(tracker.addEntry(draft("Raro"), lists, true).result).toBe("added");
  expect(summary()).toEqual([["Tartarus", 114], ["Raro", null]]);
});

test("recordPositionThen guarda el puesto de la fecha", async () => {
  const { tracker, summary } = setup({ history: async () => [{ position: 120, at: new Date("2026-01-01") }] });
  tracker.addEntry(draft("Tartarus", "2026-02-05"), lists);
  expect(await tracker.recordPositionThen("Tartarus", "2026-02-05", lists)).toBe("recorded");
  expect(summary()).toEqual([["Tartarus", 120]]);
  tracker.updateEntry("Tartarus", { date: "2020-01-01" });
  expect(await tracker.recordPositionThen("Tartarus", "2020-01-01", lists)).toBe("unranked");
  expect(summary()).toEqual([["Tartarus", null]]);
});

test("recordPositionThen avisa si falla y descarta respuestas viejas", async () => {
  const { tracker } = setup({ history: async () => { throw new Error("sin conexión"); } });
  tracker.addEntry(draft("Tartarus", "2026-02-05"), lists);
  expect(await tracker.recordPositionThen("Tartarus", "2026-02-05", lists)).toBe("unavailable");
  expect(await tracker.recordPositionThen("Tartarus", "2025-01-01", lists)).toBe("outdated");
});

test("loadLists entrega la lista que respondió aunque falle la otra", async () => {
  const { tracker } = setup({ aredl: async () => { throw new Error("caída"); } });
  expect(await tracker.loadLists()).toEqual({ aredl: undefined, pointercrate: lists.pointercrate });
});
