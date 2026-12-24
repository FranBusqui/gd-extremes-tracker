import type { Entry } from "../../list/domain/entries";
import type { Goal } from "../../list/domain/goal";
import { writeBackup } from "../application/backup";

export function downloadBackup(entries: Entry[], goals: Goal[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([writeBackup(entries, goals)], { type: "application/json" }));
  a.download = "extremes.json";
  a.click();
  URL.revokeObjectURL(a.href);
}
