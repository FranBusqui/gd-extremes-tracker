import { createHash, randomBytes } from "node:crypto";
import type { AccountStore, IdentityProvider } from "./ports.ts";

export const SESSION_DAYS = 30;

// En la base solo queda el hash: quien la lea no puede usar las sesiones.
const hash = (token: string) => createHash("sha256").update(token).digest();

/** Todo lo que se puede hacer con una cuenta, sin saber de HTTP ni de SQL. */
export function createAccounts(store: AccountStore, identities: IdentityProvider) {
  return {
    loginUrl: identities.loginUrl,

    /** Devuelve el token de la sesión nueva. */
    async login(code: string) {
      const user = await store.saveUser(await identities.identify(code));
      const token = randomBytes(32).toString("base64url");
      await store.createSession(hash(token), user.id, new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000));
      return token;
    },

    userOf: (token: string) => store.findSessionUser(hash(token)),
    logout: (token: string) => store.deleteSession(hash(token)),
    setPublic: store.setPublic,
    deleteAccount: store.deleteUser,
  };
}

export type Accounts = ReturnType<typeof createAccounts>;
