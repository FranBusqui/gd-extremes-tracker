import { byAredl, EMPTY, insertAt, move, opinions, type Entry } from "./entries";

const aredl = [
  { id: "a", name: "A", position: 1, levelId: 10 },
  { id: "b2", name: "B (2P)", position: 2, levelId: 20 },
  { id: "b1", name: "B (Solo)", position: 3, levelId: 20 },
].map(l => ({ ...l, legacy: false, tier: null }));
const entry = (name: string, levelId: number | null = null): Entry =>
  ({ ...EMPTY, name, levelId });
const a = entry("A"), b = entry("b (solo)", 20), x = entry("X");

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

test("byAredl ordena por la AREDL y deja al final los que no están", () => {
  expect(byAredl([x, b, a], aredl)).toEqual([a, b, x]);
});

test("opinions compara el orden propio con el de la AREDL, sin contar los que no están", () => {
  expect([...opinions([b, x, a], aredl)]).toEqual([["A", -1], ["b (solo)", 1]]);
  expect([...opinions([x, a, b], aredl).values()]).toEqual([0, 0]);
});
