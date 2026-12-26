import { findLevel, placeIn, type Level, type Lists } from "../../levels/domain/levels";

/** Un nivel completado. El orden del array de entradas es la opinión del jugador: del más difícil al más fácil para él. */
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
  /** Puntajes de calidad, de 0 a 100. */
  gameplay: number | null;
  decoration: number | null;
  song: number | null;
}

/** Un nivel del que todavía no se anotó nada. Un campo nuevo se agrega acá y ya lo tienen todos. */
export const EMPTY: Omit<Entry, "name"> = {
  levelId: null, attempts: null, enjoyment: null, date: null, topThen: null, worstFail: null, video: null, notes: null,
  gameplay: null, decoration: null, song: null,
};

/** Del más difícil al más fácil según la AREDL, con los sin rate en su lugar (placeIn). Los desconocidos van al final, en el orden que tenían. */
export function byAredl(entries: Entry[], lists: Lists) {
  const position = (e: Entry) => placeIn(lists, e) ?? Number.MAX_SAFE_INTEGER;
  return entries.toSorted((a, b) => position(a) - position(b));
}

/**
 * Cuántos puestos más difícil (o más fácil, en negativo) le parece cada nivel que a la AREDL.
 * Solo se comparan entre sí los que están en la AREDL: de los demás no hay opinión general.
 */
export function opinions(entries: Entry[], aredl: Level[]) {
  const ranked = entries.filter(e => findLevel(aredl, e));
  return new Map(byAredl(ranked, { aredl, pointercrate: [] }).map((e, place) => [e.name, place - ranked.indexOf(e)]));
}

/** Lugar inicial en la lista personal: el que le correspondería según la dificultad general. */
export function insertAt(entries: Entry[], entry: Entry, lists: Lists) {
  const pos = placeIn(lists, entry) ?? Infinity;
  const i = entries.findIndex(e => (placeIn(lists, e) ?? 0) > pos);
  return entries.toSpliced(i < 0 ? entries.length : i, 0, entry);
}

export function move<T>(items: T[], from: number, to: number) {
  const target = Math.max(0, Math.min(items.length - 1, to));
  return items.toSpliced(from, 1).toSpliced(target, 0, items[from]);
}
