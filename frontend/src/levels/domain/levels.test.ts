import { distinctNames, estimatePosition, findLevel, positionAt } from "./levels";

const aredl = [
  { id: "a", name: "A", position: 1, levelId: 10 },
  { id: "b2", name: "B (2P)", position: 2, levelId: 20 },
  { id: "b1", name: "B (Solo)", position: 3, levelId: 20 },
].map(l => ({ ...l, legacy: false, tier: null }));

test("findLevel busca por nombre y después por levelId", () => {
  expect(findLevel(aredl, { name: "b (solo)", levelId: 20 })?.position).toBe(3);
  expect(findLevel(aredl, { name: "Renombrado", levelId: 10 })?.position).toBe(1);
  expect(findLevel(aredl, { name: "X" })).toBeUndefined();
});

test("distinctNames agrega el autor solo a los sin rate que se llaman como otro", () => {
  const level = (name: string, levelId: number, unratedBy?: string) =>
    ({ id: String(levelId), name, position: 5, levelId, legacy: false, tier: null, unratedBy });
  const lists = distinctNames({
    aredl,
    pointercrate: [level("A", 10), level("Solo en Pointercrate", 11), level("a", 90, "Autor"), level("solo en pointercrate", 91, ""), level("Otro", 92, "Autor")],
  });
  expect(lists.pointercrate.map(l => l.name)).toEqual(["A", "Solo en Pointercrate", "a (Autor)", "solo en pointercrate ()", "Otro"]);
  // El de la AREDL no toma el puesto del que se llama igual.
  expect(findLevel(lists.pointercrate.slice(2), { name: "A", levelId: 10 })).toBeUndefined();
});

test("positionAt devuelve el puesto de esa fecha", () => {
  const history = [
    { position: null, at: new Date("2026-09-01T12:00:00Z") }, // pasó a legacy
    { position: 30, at: new Date("2026-06-10T12:00:00Z") },
    { position: 20, at: new Date("2026-01-10T12:00:00Z") },
  ];
  expect(positionAt(history, "2026-01-01")).toBeNull(); // todavía no estaba en la lista
  expect(positionAt(history, "2026-03-01")).toBe(20);
  expect(positionAt(history, "2026-06-11")).toBe(30);
  expect(positionAt(history, "2026-10-01")).toBeNull();
});

test("estimatePosition cuenta los más difíciles que ya estaban verificados", () => {
  const first = [[1, "2021-01-01"], [2, "2017-01-01"], [3, "2016-01-01"]] as const;
  const level = (levelId: number, position: number, legacy = false) =>
    ({ id: String(levelId), name: String(levelId), position, levelId, legacy, tier: null });
  const later = level(9, 3), last = level(8, 9), legacy = level(7, 10, true);
  const list = [level(1, 1), level(2, 2), later, level(3, 4), last, legacy];
  const estimate = (l: typeof later, date: string) => estimatePosition(l, date, list, first);
  expect(estimate(list[3], "2016-06-01")).toBe(1);
  expect(estimate(list[3], "2018-01-01")).toBe(2);
  expect(estimate(list[3], "2022-01-01")).toBe(3);
  expect(estimate(later, "2018-01-01")).toBe(2); // se agregó después: toma el lugar del 3
  expect(estimate(last, "2022-01-01")).toBe(4); // más fácil que toda la primera lista
  expect(estimate(legacy, "2022-01-01")).toBeNull();
});
