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
  /** El porcentaje más alto en el que murió. */
  worstFail: number | null;
  /** Dirección http(s) del video. */
  video: string | null;
  notes: string | null;
}

/** Un nivel de la AREDL o de Pointercrate. */
export interface Level {
  id: string;
  name: string;
  position: number;
  /** El id dentro del juego. */
  levelId: number;
  legacy: boolean;
  /** Tier de dificultad de la NLW, o null si no tiene. */
  tier: string | null;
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

/** Desde este día la AREDL tiene historial. Para una fecha anterior solo se puede estimar. */
export const AREDL_START = "2022-08-16";

/** Un nivel de la primera lista de la AREDL: su id en el juego y cuándo se verificó (AAAA-MM-DD). */
export type FirstLevel = readonly [levelId: number, verified: string];

/** Un nivel que la AREDL le reconoce al usuario. */
export interface CompletedLevel {
  name: string;
  levelId: number;
  achievedAt: Date;
}

/** Solo http(s), sin espacios: el perfil público lo muestra como enlace. */
export const isVideoUrl = (text: string) => text.length <= 500 && /^https?:\/\/\S+$/.test(text);

/** AAAA-MM-DD en hora local. */
export const toDay = (date: Date) => date.toLocaleDateString("sv");

export const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Son unos 1700 niveles y se buscan muchas veces: cada lista se indexa una sola vez.
const indexes = new WeakMap<Level[], { byName: Map<string, Level>; byId: Map<number, Level> }>();

function indexOf(list: Level[]) {
  let index = indexes.get(list);
  if (!index) {
    // Al revés: si algo se repite, queda el primero.
    const reversed = list.toReversed();
    index = {
      byName: new Map(reversed.map(l => [l.name.trim().toLowerCase(), l])),
      byId: new Map(reversed.map(l => [l.levelId, l])),
    };
    indexes.set(list, index);
  }
  return index;
}

/** Primero por nombre: las versiones Solo y 2P de un nivel comparten levelId. */
export function findLevel(list: Level[], { name, levelId }: { name: string; levelId?: number | null }) {
  const { byName, byId } = indexOf(list);
  return byName.get(name.trim().toLowerCase()) ?? (levelId == null ? undefined : byId.get(levelId));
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

/**
 * Puesto aproximado antes de que existiera la AREDL: cuántos niveles más difíciles de su primera lista ya estaban
 * verificados ese día. Un nivel que se agregó después toma el lugar del siguiente más fácil que sí estaba.
 */
export function estimatePosition(level: Level, date: string, aredl: Level[], firstList: readonly FirstLevel[]) {
  const placeOf = ({ levelId }: Level) => firstList.findIndex(([id]) => id === levelId);
  let place = placeOf(level);
  if (place < 0) {
    if (level.legacy) return null;
    const easier = aredl.find(l => l.position > level.position && placeOf(l) >= 0);
    place = easier ? placeOf(easier) : firstList.length;
  }
  return firstList.slice(0, place).filter(([, verified]) => verified <= date).length + 1;
}
