import { createHash, randomBytes } from "node:crypto";
import { hasDuplicates, type Entry, type Goal } from "../domain/list.ts";
import type { CompletedLevels, IdentityProvider, Store } from "./ports.ts";

export const SESSION_DAYS = 30;

// En la base solo queda el hash: quien la lea no puede usar las sesiones.
const hash = (token: string) => createHash("sha256").update(token).digest();

/** Todo lo que se puede hacer con una cuenta, sin saber de HTTP ni de SQL. */
export function createAccounts(store: Store, identities: IdentityProvider, completed: CompletedLevels) {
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
    getList: store.getList,

    async saveList(userId: string, expectedVersion: number, entries: Entry[], goals?: Goal[]) {
      if (hasDuplicates(entries) || (goals && hasDuplicates(goals))) return "duplicates";
      return (await store.saveList(userId, expectedVersion, entries, goals)) ?? "conflict";
    },

    completedLevels: completed.of,

    /** null también si el perfil es privado: no se revela que existe. */
    async publicProfile(userId: string) {
      const user = await store.findUser(userId);
      if (!user?.isPublic) return null;
      const { entries } = await store.getList(userId);
      return { name: user.name, avatarUrl: user.avatarUrl, entries };
    },
  };
}

export type Accounts = ReturnType<typeof createAccounts>;
