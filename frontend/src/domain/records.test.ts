import type { Entry } from "./entries";
import { missingLevels, recordsOf, undatedLevels } from "./records";

const aredl = [["a", "A", 10], ["solo", "B (Solo)", 20], ["2p", "B (2P)", 20]].map(([id, name, levelId], i) =>
  ({ id: id as string, name: name as string, levelId: levelId as number, position: i + 1, legacy: false, tier: null }));

test("un aprobado público vale más que un envío guardado como pendiente", () => {
  const records = recordsOf(
    [{ name: "A", levelId: 10, achievedAt: new Date(2026, 1, 5) }],
    [{ level: "a", status: "pending", note: null, video: "https://youtu.be/a", date: "2026-01-01" }, { level: "2p", status: "denied", note: "Sin clics", video: null, date: "2026-03-01" }],
    aredl,
  );
  expect(records.get("a")).toEqual({ status: "approved", note: null, video: "https://youtu.be/a", date: "2026-02-05" });
  expect(records.get("2p")).toEqual({ status: "denied", note: "Sin clics", video: null, date: "2026-03-01" });
  expect(records.get("solo")).toBeUndefined(); // comparte levelId con la 2P, pero es otro récord
  const missing = (...entries: { name: string; levelId: number | null }[]) => missingLevels(entries as Entry[], records, aredl).map(l => l.id);
  expect(missing()).toEqual(["a", "2p"]);
  expect(missing({ name: "Nombre viejo", levelId: 10 }, { name: "B (Solo)", levelId: 20 })).toEqual(["2p"]);
  const undated = [{ name: "A", levelId: 10, date: null }, { name: "B (2P)", levelId: 20, date: "2025-01-01" }, { name: "B (Solo)", levelId: 20, date: null }];
  expect(undatedLevels(undated as Entry[], records, aredl).map(l => l.id)).toEqual(["a"]);
});
