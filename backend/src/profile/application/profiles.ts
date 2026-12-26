import type { AccountStore } from "../../account/application/ports.ts";
import type { ListStore } from "../../list/application/ports.ts";
import type { CompletedLevels, SubmissionStore } from "../../records/application/ports.ts";

export function createProfiles(
  accounts: Pick<AccountStore, "findUser">, lists: Pick<ListStore, "getList">,
  submissions: Pick<SubmissionStore, "get">, completed: CompletedLevels,
) {
  return {
    async publicProfile(userId: string) {
      const user = await accounts.findUser(userId);
      if (!user) return null;
      const [{ entries, goals }, saved] = await Promise.all([lists.getList(userId), submissions.get(userId)]);
      return { name: user.name, avatarUrl: user.avatarUrl, entries, goals, submissions: saved };
    },

    /** Lo que la AREDL le reconoce. Aparte, para que el perfil no espere a la AREDL. null: no existe o no tiene perfil ahí. */
    // shortcut: una consulta a la AREDL por visita; con muchas visitas, recordar la respuesta unos minutos.
    async completed(userId: string) {
      const user = await accounts.findUser(userId);
      return user && completed.of(user.discordId);
    },
  };
}

export type Profiles = ReturnType<typeof createProfiles>;
