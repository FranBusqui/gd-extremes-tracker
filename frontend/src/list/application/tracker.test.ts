import type { LevelSource } from "../../levels/application/ports";
import type { Level } from "../../levels/domain/levels";
import type { RecordSource } from "../../records/application/ports";
import type { Entry } from "../domain/entries";
import type { Goal } from "../domain/goal";
import { createTracker } from "./tracker";

const level = (name: string, position: number, legacy = false): Level => ({ id: name, name, position, levelId: position, legacy, tier: null });
const lists = { aredl: [level("Tartarus", 114), level("Bloodbath", 887), level("KillerZone", 1713, true)], pointercrate: [level("Marks", 101)] };
const draft = (name: string, date: string | null = null) => ({ name, attempts: null, enjoyment: null, date, worstFail: null });

function setup(source: Partial<LevelSource> = {}, completedLevels: RecordSource["completedLevels"] = async () => null) {
  let saved: Entry[] = [], goals: Goal[] = [];
  const tracker = createTracker(
    { get: () => saved, goals: () => goals, save: (next, nextGoals) => { saved = next; goals = nextGoals; }, problem: () => null, subscribe: () => () => {} },
    { last: () => lists, firstList: [], aredl: async () => lists.aredl, pointercrate: async () => lists.pointercrate, history: async () => [], ...source },
    { completedLevels } as RecordSource,
  );
  return { tracker, saved: () => saved, summary: () => saved.map(e => [e.name, e.topThen]) };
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
  tracker.updateEntry("Tartarus", { date: "2022-09-15" });
  expect(await tracker.recordPositionThen("Tartarus", "2022-09-15", lists)).toBe("unranked");
  tracker.updateEntry("Tartarus", { date: "2020-01-01" });
  expect(await tracker.recordPositionThen("Tartarus", "2020-01-01", lists)).toBe("too-early");
  expect(summary()).toEqual([["Tartarus", null]]);
});

test("recordPositionThen avisa si falla y descarta respuestas viejas", async () => {
  const { tracker } = setup({ history: async () => { throw new Error("sin conexión"); } });
  tracker.addEntry(draft("Tartarus", "2026-02-05"), lists);
  expect(await tracker.recordPositionThen("Tartarus", "2026-02-05", lists)).toBe("unavailable");
  expect(await tracker.recordPositionThen("Tartarus", "2025-01-01", lists)).toBe("outdated");
});

const at = new Date(2026, 1, 5, 20); // 5 de febrero, hora local
const completed = [
  { name: "Bloodbath", levelId: 887, achievedAt: at },
  { name: "Tartarus", levelId: 114, achievedAt: at },
  { name: "KillerZone", levelId: 1713, achievedAt: at },
];

test("importCompleted agrega lo que falta y no pisa lo escrito a mano", async () => {
  const { tracker, saved } = setup({ history: async l => [{ position: l.position - 1, at: new Date("2026-01-01") }] }, async () => completed);
  tracker.addEntry({ name: "Tartarus", attempts: 500, enjoyment: 90, date: null, worstFail: 97 }, lists);
  tracker.addEntry(draft("KillerZone", "2020-01-01"), lists);
  tracker.updateEntry("KillerZone", { topThen: 7 });
  expect(await tracker.importCompleted(lists, () => {})).toEqual({ result: "imported", added: 1, failed: 0 });
  expect(saved()).toEqual([
    { name: "Tartarus", levelId: 114, attempts: 500, enjoyment: 90, date: "2026-02-05", topThen: 113, worstFail: 97, video: null, notes: null },
    { name: "Bloodbath", levelId: 887, attempts: null, enjoyment: null, date: "2026-02-05", topThen: 886, worstFail: null, video: null, notes: null },
    { name: "KillerZone", levelId: 1713, attempts: null, enjoyment: null, date: "2020-01-01", topThen: 7, worstFail: null, video: null, notes: null },
  ]);
  expect(await tracker.importCompleted(lists, () => {})).toEqual({ result: "imported", added: 0, failed: 0 });
  expect(saved()).toHaveLength(3);
});

test("importCompleted reconoce un nivel que cambió de nombre", async () => {
  const { tracker, saved } = setup({}, async () => completed.slice(1, 2));
  tracker.save([{ name: "Nombre viejo", levelId: 114, attempts: 3, enjoyment: null, date: null, topThen: null, worstFail: null, video: null, notes: null }]);
  await tracker.importCompleted(lists, () => {});
  expect(saved()).toMatchObject([{ name: "Nombre viejo", attempts: 3, date: "2026-02-05" }]);
});

test("importCompleted retoma los puestos que fallaron", async () => {
  let online = false;
  const { tracker, summary } = setup({
    history: async () => {
      if (!online) throw new Error("sin conexión");
      return [{ position: 100, at: new Date("2026-01-01") }];
    },
  }, async () => completed.slice(0, 2));
  expect(await tracker.importCompleted(lists, () => {})).toEqual({ result: "imported", added: 2, failed: 2 });
  online = true;
  expect(await tracker.importCompleted(lists, () => {})).toEqual({ result: "imported", added: 0, failed: 0 });
  expect(summary()).toEqual([["Tartarus", 100], ["Bloodbath", 100]]);
});

test("importCompleted avisa si no hay perfil en la AREDL", async () => {
  expect(await setup().tracker.importCompleted(lists, () => {})).toEqual({ result: "no-profile" });
});

test("importRecords agrega los elegidos con su video y su fecha, y completa la de los que ya estaban", async () => {
  const { tracker, saved } = setup({ history: async () => [{ position: 100, at: new Date("2026-01-01") }] });
  const [tartarus, bloodbath] = lists.aredl;
  const records = new Map([
    [tartarus.id, { status: "pending", note: null, video: "https://youtu.be/x", date: "2026-03-01" }],
    [bloodbath.id, { status: "approved", note: null, video: null, date: "2026-02-05" }],
  ] as const);
  tracker.addEntry({ ...draft("Bloodbath"), attempts: 500 }, lists);
  expect(await tracker.importRecords([bloodbath, tartarus], records, lists, () => {})).toEqual({ added: 1, failed: 0 });
  expect(saved()).toMatchObject([
    { name: "Tartarus", date: "2026-03-01", topThen: 100, video: "https://youtu.be/x" },
    { name: "Bloodbath", attempts: 500, date: "2026-02-05", topThen: 100, video: null },
  ]);
});

test("un pendiente que llega a la lista por otro camino también sale, sin perder sus datos", async () => {
  const { tracker, saved } = setup({}, async () => completed.slice(0, 1));
  tracker.save([], [{ name: "Bloodbath", levelId: 887, attempts: 3000, progress: 70 }]);
  await tracker.importCompleted(lists, () => {});
  expect(tracker.goals()).toEqual([]);
  expect(saved()).toMatchObject([{ name: "Bloodbath", date: "2026-02-05", attempts: 3000, worstFail: 70 }]);
});
