// Lógica de la lista, sin interfaz ni red.

/** Un nivel completado. El orden del array de entradas es la lista personal. */
export interface Entry {
  name: string;
  levelId: number | null;
  attempts: number | null;
  enjoyment: number | null;
  /** AAAA-MM-DD */
  date: string | null;
  /** Puesto en la AREDL al completarlo. */
  topThen: number | null;
}

/** Un nivel de la AREDL o de Pointercrate. */
export interface Level {
  id: string | number;
  name: string;
  position: number;
  level_id: number;
  /** Solo lo trae la AREDL. */
  status?: string;
}

export interface HistoryEvent {
  position: number | null;
  status: string;
  action_at: string;
}

export const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const isLegacy = (level: Level) => level.status === "Legacy";

/** Primero por nombre: las versiones Solo y 2P de un nivel comparten level_id. */
export function findLevel(list: Level[], { name, levelId }: { name: string; levelId?: number | null }) {
  return list.find(l => same(l.name, name)) ??
    (levelId == null ? undefined : list.find(l => l.level_id === levelId));
}

/** Lugar inicial en la lista personal: el que le correspondería según la AREDL. */
export function insertAt(entries: Entry[], entry: Entry, aredl: Level[]) {
  const pos = findLevel(aredl, entry)?.position ?? Infinity;
  const i = entries.findIndex(e => (findLevel(aredl, e)?.position ?? 0) > pos);
  return entries.toSpliced(i < 0 ? entries.length : i, 0, entry);
}

export function move<T>(items: T[], from: number, to: number) {
  const target = Math.max(0, Math.min(items.length - 1, to));
  return items.toSpliced(from, 1).toSpliced(target, 0, items[from]);
}

/** Puesto al terminar ese día (hora local). El historial de la AREDL viene del más nuevo al más viejo. */
export function positionAt(history: HistoryEvent[], date: string) {
  const end = new Date(`${date}T23:59:59.999`);
  const event = history.find(h => new Date(h.action_at) <= end);
  return event?.status === "MainList" ? event.position : null;
}

/** Valida datos que vienen de afuera (una copia importada). Lanza si no sirven. */
export function parseBackup(text: string): Entry[] {
  const data: unknown = JSON.parse(text);
  const optional = (n: unknown, max = Infinity) =>
    n == null || (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max);
  const optionalDate = (d: unknown) =>
    d == null || (typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)));
  if (!Array.isArray(data)) throw new Error("no es una lista");
  return data.map((e, i) => {
    if (typeof e?.name !== "string" || !e.name.trim() ||
        !optional(e.attempts) || !optional(e.enjoyment, 100) || !optional(e.levelId) ||
        !optional(e.topThen) || !optionalDate(e.date))
      throw new Error(`el nivel ${i + 1} tiene datos inválidos`);
    if (data.findIndex(o => typeof o?.name === "string" && same(o.name, e.name)) !== i)
      throw new Error(`"${e.name}" está repetido`);
    return {
      name: e.name.trim(), levelId: e.levelId ?? null, attempts: e.attempts ?? null,
      enjoyment: e.enjoyment ?? null, date: e.date ?? null, topThen: e.topThen ?? null,
    };
  });
}
