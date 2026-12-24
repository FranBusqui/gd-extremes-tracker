import { findLevel, type Level } from "../../levels/domain/levels";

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
