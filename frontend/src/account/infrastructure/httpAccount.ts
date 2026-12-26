import { forgetSubmissions } from "../../records/infrastructure/aredlSubmissions";
import { getJson, send } from "../../shared/infrastructure/http";
import type { AccountService, Session } from "../application/ports";

export const httpAccount: AccountService = {
  session: () => getJson<Session>("/api/me"),
  async logout() {
    await send("POST", "/api/auth/logout");
    forgetSubmissions();
  },
  async deleteAccount() {
    await send("DELETE", "/api/me");
    forgetSubmissions();
  },
};
