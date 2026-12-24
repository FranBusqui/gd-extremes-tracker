import { forgetSubmissions } from "../../records/infrastructure/aredlSubmissions";
import { getJson, send } from "../../shared/infrastructure/http";
import type { AccountService, Session } from "../application/ports";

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
};
