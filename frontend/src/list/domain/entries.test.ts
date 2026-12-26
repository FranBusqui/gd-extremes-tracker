import { byAredl, EMPTY, insertAt, move, opinions, type Entry } from "./entries";

const aredl = [
  { id: "a", name: "A", position: 1, levelId: 10 },
  { id: "b2", name: "B (2P)", position: 2, levelId: 20 },
  { id: "b1", name: "B (Solo)", position: 3, levelId: 20 },
].map(l => ({ ...l, legacy: false, tier: null }));
const lists = { aredl, pointercrate: [] };
const entry = (name: string, levelId: number | null = null): Entry =>
  ({ ...EMPTY, name, levelId });
const a = entry("A"), b = entry("b (solo)", 20), x = entry("X");

test("insertAt ubica el nivel según la AREDL", () => {
  expect(insertAt([b], a, lists)).toEqual([a, b]);
  expect(insertAt([x, a], b, lists)).toEqual([x, a, b]);
  expect(insertAt([a, b], x, lists)).toEqual([a, b, x]);
});

test("move reordena y respeta los límites", () => {
  expect(move([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
  expect(move([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
  expect(move([1, 2, 3], 0, 99)).toEqual([2, 3, 1]);
});

test("byAredl ordena por la AREDL y deja al final los que no están", () => {
  expect(byAredl([x, b, a], lists)).toEqual([a, b, x]);
});

test("un nivel sin rate va justo antes del siguiente con rate de la Rated+", () => {
  const level = (name: string, position: number, levelId: number, unratedBy?: string) =>
    ({ id: name, name, position, levelId, legacy: false, tier: null, unratedBy });
  // Rated+: 1 A, 2 sin1, 3 sin2, 4 B (Solo), 5 sin3
  const pointercrate = [level("A", 1, 10), level("B (Solo)", 2, 20), level("sin1", 2, 91, "Autor"), level("sin2", 3, 92, "Autor"), level("sin3", 5, 93, "Autor")];
  const sin1 = entry("sin1"), sin2 = entry("sin2"), sin3 = entry("sin3");
  const both = { aredl, pointercrate };
  expect(byAredl([x, sin3, sin2, b, sin1, a], both).map(e => e.name)).toEqual(["A", "sin1", "sin2", "b (solo)", "X", "sin3"]);
  expect(insertAt([a, b], sin2, both)).toEqual([a, sin2, b]);
});

test("opinions compara el orden propio con el de la AREDL, sin contar los que no están", () => {
  expect([...opinions([b, x, a], aredl)]).toEqual([["A", -1], ["b (solo)", 1]]);
  expect([...opinions([x, a, b], aredl).values()]).toEqual([0, 0]);
});
