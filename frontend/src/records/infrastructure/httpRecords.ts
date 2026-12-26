import { getJson, orNull, send } from "../../shared/infrastructure/http";
import type { RecordSource } from "../application/ports";
import type { CompletedLevel, SavedSubmissions, Submission } from "../domain/records";
import { fetchSubmissions } from "./aredlSubmissions";

let last: CompletedLevel[] | null = null;
let lastSaved: SavedSubmissions | null | undefined;

async function saveSubmissions(submissions: Submission[]) {
  // Una respuesta larguísima del revisor no tiene que impedir guardar el resto.
  await send("PUT", "/api/me/submissions", { submissions: submissions.map(s => ({ ...s, note: s.note?.slice(0, 2000) ?? null })) });
  lastSaved = { submissions, updatedAt: new Date().toISOString() };
}

// shortcut: pasa a la cuenta lo que antes quedaba en el navegador; quitar antes de publicar la página.
async function moveFromBrowser(userId: string) {
  const old = JSON.parse(localStorage.getItem("submissions") ?? "null") as { userId: string; submissions: Submission[] } | null;
  if (old?.userId !== userId) return;
  await saveSubmissions(old.submissions);
  localStorage.removeItem("submissions");
}

export const httpRecords: RecordSource = {
  fetchSubmissions,
  saveSubmissions,
  lastSavedSubmissions: () => lastSaved,
  lastCompletedLevels: () => last,

  async completedLevels(profileId) {
    const levels = await orNull(getJson<{ name: string; levelId: number; achievedAt: string }[]>(profileId ? `/api/profiles/${encodeURIComponent(profileId)}/completed` : "/api/me/completed"));
    const completed = levels && levels.map(l => ({ ...l, achievedAt: new Date(l.achievedAt) }));
    if (!profileId) last = completed ?? [];
    return completed;
  },

  async savedSubmissions(userId) {
    lastSaved = await orNull(getJson<SavedSubmissions>("/api/me/submissions"));
    if (!lastSaved) await moveFromBrowser(userId);
    return lastSaved;
  },
};
