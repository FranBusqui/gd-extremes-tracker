// Qué es un nivel completado y qué reglas sigue la lista. No sabe de React, ni de APIs, ni del navegador.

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
  id: string;
  name: string;
  position: number;
  /** El id dentro del juego. */
  levelId: number;
  legacy: boolean;
}

export interface Lists {
  aredl: Level[];
  pointercrate: Level[];
}

export interface PositionChange {
  /** null: desde ese momento no tenía puesto (legacy o pendiente). */
  position: number | null;
  at: Date;
}

export const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Primero por nombre: las versiones Solo y 2P de un nivel comparten levelId. */
export function findLevel(list: Level[], { name, levelId }: { name: string; levelId?: number | null }) {
  return list.find(l => same(l.name, name)) ??
    (levelId == null ? undefined : list.find(l => l.levelId === levelId));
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

/** Puesto al terminar ese día (hora local). El historial va del más nuevo al más viejo. */
export function positionAt(history: PositionChange[], date: string) {
  const end = new Date(`${date}T23:59:59.999`);
  return history.find(change => change.at <= end)?.position ?? null;
}
