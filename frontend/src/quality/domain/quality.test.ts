import { EMPTY, type Entry } from "../../list/domain/entries";
import { ranking, score, WEIGHTS } from "./quality";

const entry = (name: string, gameplay: number | null, decoration: number | null, song: number | null): Entry =>
  ({ ...EMPTY, name, gameplay, decoration, song });

test("score pondera los tres puntajes, y sin alguno no hay total", () => {
  expect(Object.values(WEIGHTS).reduce((a, b) => a + b)).toBe(100);
  expect(score(entry("A", 90, 80, 50))).toBe(83);
  expect(score(entry("B", 0, 0, 0))).toBe(0);
  expect(score(entry("C", 100, 100, null))).toBeNull();
});

test("ranking ordena del mejor al peor y separa los que falta puntuar", () => {
  const entries = [entry("Sin nada", null, null, null), entry("Cero", 0, 0, 0), entry("Empate 1", 70, 70, 70), entry("A medias", 100, null, 100), entry("Mejor", 95, 90, 100), entry("Empate 2", 70, 70, 70)];
  const { rated, unrated } = ranking(entries);
  expect(rated.map(r => r.entry.name)).toEqual(["Mejor", "Empate 1", "Empate 2", "Cero"]);
  expect(unrated.map(r => r.entry.name)).toEqual(["Sin nada", "A medias"]);
});
