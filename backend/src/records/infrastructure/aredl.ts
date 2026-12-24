import type { CompletedLevels } from "../application/ports.ts";

interface Profile {
  records: { achieved_at: string; level: { name: string; level_id: number } }[];
}

export const aredlCompletedLevels: CompletedLevels = {
  // La AREDL acepta el ID de Discord como identificador de perfil.
  async of(discordId) {
    const res = await fetch(`https://api.aredl.net/v2/api/aredl/profile/user/${encodeURIComponent(discordId)}`, {
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`La AREDL respondió ${res.status}`);
    const { records } = await res.json() as Profile;
    return records.map(r => ({ name: r.level.name, levelId: r.level.level_id, achievedAt: r.achieved_at }));
  },
};
