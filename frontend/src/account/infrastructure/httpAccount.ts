import { getJson, send } from "../../shared/infrastructure/http";
import type { AccountService, Session } from "../application/ports";

export const httpAccount: AccountService = {
  session: () => getJson<Session>("/api/me"),
  logout: async () => void await send("POST", "/api/auth/logout"),
  deleteAccount: async () => void await send("DELETE", "/api/me"),
};
