import type { LevelSource } from "../application/ports";
import type { Level } from "../domain/entries";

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
}

interface ApiHistoryEvent {
  position: number | null;
  status: string;
  action_at: string;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} en ${url}`);
  return res.json();
}

const toLevel = (l: ApiLevel): Level =>
  ({ id: String(l.id), name: l.name, position: l.position, levelId: l.level_id, legacy: l.status === "Legacy" });

export const httpLevelSource: LevelSource = {
  aredl: async () => (await getJson<ApiLevel[]>(AREDL)).map(toLevel),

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
