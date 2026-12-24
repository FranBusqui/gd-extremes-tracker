import type { AccountService, Profile, Session } from "../application/ports";
import { fetchSubmissions, forgetSubmissions, savedSubmissions } from "./aredlSubmissions";
import { getJson, orNull, send } from "./http";

export const httpAccount: AccountService = {
  session: () => getJson<Session>("/api/me"),
  async logout() {
    await send("POST", "/api/auth/logout");
    forgetSubmissions();
  },
  setPublic: async isPublic => void await send("PATCH", "/api/me", { isPublic }),
  async deleteAccount() {
    await send("DELETE", "/api/me");
    forgetSubmissions();
  },
  fetchSubmissions,
  savedSubmissions,

  async completedLevels() {
    const levels = await orNull(getJson<{ name: string; levelId: number; achievedAt: string }[]>("/api/me/completed"));
    return levels && levels.map(l => ({ ...l, achievedAt: new Date(l.achievedAt) }));
  },

  profile: id => orNull(getJson<Profile>(`/api/profiles/${encodeURIComponent(id)}`)),
};
