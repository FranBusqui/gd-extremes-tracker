import { getJson, orNull } from "../../shared/infrastructure/http";
import type { RecordSource } from "../application/ports";
import type { CompletedLevel } from "../domain/records";
import { fetchSubmissions, savedSubmissions } from "./aredlSubmissions";

let last: CompletedLevel[] | null = null;

export const httpRecords: RecordSource = {
  fetchSubmissions,
  savedSubmissions,
  lastCompletedLevels: () => last,

  async completedLevels() {
    const levels = await orNull(getJson<{ name: string; levelId: number; achievedAt: string }[]>("/api/me/completed"));
    const completed = levels && levels.map(l => ({ ...l, achievedAt: new Date(l.achievedAt) }));
    last = completed ?? [];
    return completed;
  },
};
