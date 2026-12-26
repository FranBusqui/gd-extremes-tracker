import { forgetSubmissions } from "../../records/infrastructure/aredlSubmissions";
import { getJson, send } from "../../shared/infrastructure/http";
import type { AccountService, Session } from "../application/ports";

export const httpAccount: AccountService = {
  session: () => getJson<Session>("/api/me"),
  // Los envíos guardados se quedan: llevan el id de su dueño y solo él los vuelve a ver al entrar.
  logout: async () => void await send("POST", "/api/auth/logout"),
  async deleteAccount() {
    await send("DELETE", "/api/me");
    forgetSubmissions();
  },
};
