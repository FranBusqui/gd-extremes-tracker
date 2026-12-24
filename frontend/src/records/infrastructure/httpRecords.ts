import { getJson, orNull } from "../../shared/infrastructure/http";
import type { RecordSource } from "../application/ports";
import { fetchSubmissions, savedSubmissions } from "./aredlSubmissions";

export const httpRecords: RecordSource = {
  fetchSubmissions,
  savedSubmissions,

  async completedLevels() {
    const levels = await orNull(getJson<{ name: string; levelId: number; achievedAt: string }[]>("/api/me/completed"));
    return levels && levels.map(l => ({ ...l, achievedAt: new Date(l.achievedAt) }));
  },
};
