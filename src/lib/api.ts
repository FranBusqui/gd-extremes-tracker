import type { HistoryEvent, Level } from "./entries";

const AREDL = "https://api.aredl.net/v2/api/aredl/levels";
const POINTERCRATE = "https://pointercrate.com/api/v2/demons/listed/";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} en ${url}`);
  return res.json();
}

export const fetchAredl = () => getJson<Level[]>(AREDL);

export const fetchHistory = (id: Level["id"]) => getJson<HistoryEvent[]>(`${AREDL}/${id}/history`);

/** Top 150: la API entrega 100 niveles por página como máximo. */
export async function fetchPointercrate() {
  const pages = await Promise.all([
    getJson<Level[]>(`${POINTERCRATE}?limit=100`),
    getJson<Level[]>(`${POINTERCRATE}?limit=50&after=100`),
  ]);
  return pages.flat();
}
