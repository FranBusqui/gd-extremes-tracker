import { writeBackup } from "../application/backup";
import type { Entry } from "../domain/entries";
import type { Goal } from "../domain/goals";

export function downloadBackup(entries: Entry[], goals: Goal[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([writeBackup(entries, goals)], { type: "application/json" }));
  a.download = "extremes.json";
  a.click();
  URL.revokeObjectURL(a.href);
}
