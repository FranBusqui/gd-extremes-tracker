import { findLevel, insertAt, move, parseBackup, positionAt, type Entry } from "./entries";

const aredl = [
  { id: "a", name: "A", position: 1, level_id: 10 },
  { id: "b2", name: "B (2P)", position: 2, level_id: 20 },
  { id: "b1", name: "B (Solo)", position: 3, level_id: 20 },
];
const entry = (name: string, rest: Partial<Entry> = {}): Entry =>
  ({ name, levelId: null, attempts: null, enjoyment: null, date: null, topThen: null, ...rest });
const a = entry("A"), b = entry("b (solo)", { levelId: 20 }), x = entry("X");

test("findLevel busca por nombre y después por level_id", () => {
  expect(findLevel(aredl, b)?.position).toBe(3);
  expect(findLevel(aredl, { name: "Renombrado", levelId: 10 })?.position).toBe(1);
  expect(findLevel(aredl, x)).toBeUndefined();
});

test("insertAt ubica el nivel según la AREDL", () => {
  expect(insertAt([b], a, aredl)).toEqual([a, b]);
  expect(insertAt([x, a], b, aredl)).toEqual([x, a, b]);
  expect(insertAt([a, b], x, aredl)).toEqual([a, b, x]);
});

test("move reordena y respeta los límites", () => {
  expect(move([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
  expect(move([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
  expect(move([1, 2, 3], 0, 99)).toEqual([2, 3, 1]);
});

test("positionAt devuelve el puesto de esa fecha", () => {
  const history = [
    { position: 40, status: "Legacy", action_at: "2026-09-01T12:00:00Z" },
    { position: 30, status: "MainList", action_at: "2026-06-10T12:00:00Z" },
    { position: 20, status: "MainList", action_at: "2026-01-10T12:00:00Z" },
  ];
  expect(positionAt(history, "2026-01-01")).toBeNull(); // todavía no estaba en la lista
  expect(positionAt(history, "2026-03-01")).toBe(20);
  expect(positionAt(history, "2026-06-11")).toBe(30);
  expect(positionAt(history, "2026-10-01")).toBeNull(); // legacy
});

test("parseBackup acepta copias válidas, también las anteriores a la fecha y al top", () => {
  const ok = [entry("A", { levelId: 10, attempts: 5000, enjoyment: 80, date: "2026-02-05", topThen: 515 })];
  expect(parseBackup(JSON.stringify(ok))).toEqual(ok);
  expect(parseBackup('[{"name":"A","levelId":10,"attempts":1,"enjoyment":2}]'))
    .toEqual([entry("A", { levelId: 10, attempts: 1, enjoyment: 2 })]);
});

test.each([
  "{}", "nada", "[null]", '[{"name":""}]', '[{"name":"A","enjoyment":101}]', '[{"name":"A","attempts":"5"}]',
  '[{"name":"A","date":"ayer"}]', '[{"name":"A","date":"2026-13-01"}]', '[{"name":"A","topThen":"5"}]',
  '[{"name":"A"},{"name":"a"}]',
])("parseBackup rechaza %s", bad => {
  expect(() => parseBackup(bad)).toThrow();
});
