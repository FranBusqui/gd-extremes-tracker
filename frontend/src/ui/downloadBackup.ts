import { writeBackup } from "../application/backup";
import type { Entry } from "../domain/entries";

export function downloadBackup(entries: Entry[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([writeBackup(entries)], { type: "application/json" }));
  a.download = "extremes.json";
  a.click();
  URL.revokeObjectURL(a.href);
}
