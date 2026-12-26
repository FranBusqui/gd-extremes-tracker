import { EMPTY, type Entry } from "../../list/domain/entries";
import { average, byPeriod, calendar, distribution, hardest, record } from "./stats";

const entry = (name: string, date: string | null = null): Entry =>
  ({ ...EMPTY, name, date });
const level = (name: string, position: number, legacy = false) => ({ id: name, name, position, levelId: position, legacy, tier: null });

test("hardest ignora los legacy y los que no están en la AREDL", () => {
  const aredl = [level("Vieja", 1, true), level("A", 5), level("B", 9)];
  expect(hardest([entry("B"), entry("Vieja"), entry("Rara"), entry("A")], aredl)?.name).toBe("A");
  expect(hardest([entry("Vieja")], aredl)).toBeUndefined();
});

test("average no cuenta los vacíos como 0", () => {
  expect(average([80, null, 0])).toBe(40);
  expect(average([null])).toBeNull();
});

test("distribution pone cada valor en un solo grupo, también los decimales y los extremos", () => {
  expect(distribution([100, 90, 89.5, 50, 49, 0, null], [90, 50, 0])).toEqual([2, 2, 2]);
});

test("byPeriod agrupa por año o mes y deja afuera los que no tienen fecha", () => {
  const entries = [entry("A", "2025-12-31"), entry("B", "2026-01-01"), entry("C", "2026-01-31"), entry("D")];
  const sizes = (period: "year" | "month") => [...byPeriod(entries, period)].map(([key, list]) => [key, list.length]);
  expect(sizes("year")).toEqual([["2025", 1], ["2026", 2]]);
  expect(sizes("month")).toEqual([["2025-12", 1], ["2026-01", 2]]);
});

test("calendar pone cada nivel en su día, de un año o de todos", () => {
  const entries = [entry("A", "2024-02-29"), entry("B", "2025-12-31"), entry("C", "2023-12-31"), entry("D")];
  const names = (year: string) => calendar(entries, year).map(days => days.map(list => list.map(e => e.name).join()));
  expect(names("")[1][28]).toBe("A");
  expect(names("")[11][30]).toBe("B,C");
  expect(names("2025")[1]).toHaveLength(28);
  expect(names("2025").flat().filter(Boolean)).toEqual(["B"]);
});

test("record encuentra el más alto y el más bajo, con empates y sin contar los vacíos", () => {
  const entries = [90, null, 0, 90].map((enjoyment, i) => ({ ...entry("ABCD"[i]), enjoyment }));
  const names = (pick: typeof Math.max) => record(entries, "enjoyment", pick).map(e => e.name);
  expect(names(Math.max)).toEqual(["A", "D"]);
  expect(names(Math.min)).toEqual(["C"]);
  expect(record(entries, "attempts", Math.max)).toEqual([]);
});
