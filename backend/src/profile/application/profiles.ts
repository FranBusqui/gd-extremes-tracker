import type { AccountStore } from "../../account/application/ports.ts";
import type { ListStore } from "../../list/application/ports.ts";

export function createProfiles(accounts: Pick<AccountStore, "findUser">, lists: Pick<ListStore, "getList">) {
  return {
    /** null también si el perfil es privado: no se revela que existe. */
    async publicProfile(userId: string) {
      const user = await accounts.findUser(userId);
      if (!user?.isPublic) return null;
      const { entries, goals } = await lists.getList(userId);
      return { name: user.name, avatarUrl: user.avatarUrl, entries, goals };
    },
  };
}

export type Profiles = ReturnType<typeof createProfiles>;
