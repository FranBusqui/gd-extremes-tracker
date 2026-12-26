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
  /** Quién lo publicó, solo en los que todavía no tienen rate en el juego: su puesto es el de la Rated+ de Pointercrate. */
  unratedBy?: string;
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

/** Un nivel sin rate puede llamarse igual que otro que sí tiene: se le agrega quién lo publicó, como hace la AREDL. */
export function distinctNames({ aredl, pointercrate }: Lists): Lists {
  const rated = pointercrate.filter(l => l.unratedBy === undefined);
  return {
    aredl,
    pointercrate: pointercrate.map(l =>
      l.unratedBy !== undefined && (findLevel(aredl, { name: l.name }) ?? findLevel(rated, { name: l.name }))
        ? { ...l, name: `${l.name} (${l.unratedBy})` } : l),
  };
}

/**
 * Lugar de un nivel en la dificultad general: su puesto en la AREDL. Uno sin rate va justo antes del siguiente
 * con rate de la Rated+, en el puesto que ese tiene en la AREDL. undefined: no se sabe.
 */
export function placeIn({ aredl, pointercrate }: Lists, level: { name: string; levelId?: number | null }) {
  const ranked = findLevel(aredl, level);
  if (ranked) return ranked.position;
  const unrated = findLevel(pointercrate, level);
  if (unrated?.unratedBy === undefined) return undefined;
  // El puesto que tendría en la Demonlist: el de la Rated+ sin contar los sin rate de más arriba.
  const place = unrated.position - pointercrate.filter(l => l.unratedBy !== undefined && l.position < unrated.position).length;
  const next = pointercrate.find(l => l.unratedBy === undefined && l.position >= place && findLevel(aredl, l));
  return next && findLevel(aredl, next)!.position - 0.5 + unrated.position / 1000; // la fracción ordena los sin rate seguidos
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
