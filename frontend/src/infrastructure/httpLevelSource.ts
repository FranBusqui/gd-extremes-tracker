import type { LevelSource } from "../application/ports";
import type { Level } from "../domain/entries";
import { getJson } from "./http";
import { fetchListworthyTiers } from "./listworthySheet";

const AREDL = "https://api.aredl.net/v2/api/aredl/levels";
const POINTERCRATE = "https://pointercrate.com/api/v2/demons/listed/";

// Formato de las APIs. Si alguna cambia, solo se toca este archivo.
interface ApiLevel {
  id: string | number;
  name: string;
  position: number;
  level_id: number;
  /** Solo lo trae la AREDL. */
  status?: string;
  /** Tier de la NLW. La AREDL no lo trae para el top 150. */
  nlw_tier?: string | null;
}

interface ApiHistoryEvent {
  position: number | null;
  status: string;
  action_at: string;
}

const toLevel = (l: ApiLevel): Level =>
  ({ id: String(l.id), name: l.name, position: l.position, levelId: l.level_id, legacy: l.status === "Legacy", tier: l.nlw_tier ?? null });

export const httpLevelSource: LevelSource = {
  async aredl() {
    const [levels, listworthy] = await Promise.all([getJson<ApiLevel[]>(AREDL), fetchListworthyTiers()]);
    return levels.map(toLevel).map(l => ({ ...l, tier: l.tier ?? listworthy.get(l.levelId) ?? null }));
  },

  async pointercrate() {
    // La API entrega 100 niveles por página como máximo.
    const pages = await Promise.all([
      getJson<ApiLevel[]>(`${POINTERCRATE}?limit=100`),
      getJson<ApiLevel[]>(`${POINTERCRATE}?limit=50&after=100`),
    ]);
    return pages.flat().map(toLevel);
  },

  async history(level) {
    const events = await getJson<ApiHistoryEvent[]>(`${AREDL}/${level.id}/history`);
    return events.map(e => ({ position: e.status === "MainList" ? e.position : null, at: new Date(e.action_at) }));
  },
};
