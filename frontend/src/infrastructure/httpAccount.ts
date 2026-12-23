import type { AccountService, Profile, Session } from "../application/ports";
import { getJson, orNull, send } from "./http";

export const httpAccount: AccountService = {
  session: () => getJson<Session>("/api/me"),
  logout: async () => void await send("POST", "/api/auth/logout"),
  setPublic: async isPublic => void await send("PATCH", "/api/me", { isPublic }),
  deleteAccount: async () => void await send("DELETE", "/api/me"),

  async completedLevels() {
    const levels = await orNull(getJson<{ name: string; levelId: number; achievedAt: string }[]>("/api/me/completed"));
    return levels && levels.map(l => ({ ...l, achievedAt: new Date(l.achievedAt) }));
  },

  profile: id => orNull(getJson<Profile>(`/api/profiles/${encodeURIComponent(id)}`)),
};
