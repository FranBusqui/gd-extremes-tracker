import type { Entry } from "../../list/domain/entries";

/** Cuánto pesa cada puntaje en el total. Suman 100. */
export const WEIGHTS = { gameplay: 60, decoration: 30, song: 10 };

/** De 0 a 100, o null si falta algún puntaje: con uno solo, el nivel no se puede comparar con los demás. */
export function score({ gameplay, decoration, song }: Entry) {
  if (gameplay === null || decoration === null || song === null) return null;
  return (gameplay * WEIGHTS.gameplay + decoration * WEIGHTS.decoration + song * WEIGHTS.song) / 100;
}

/** Los niveles puntuados, del mejor al peor, y los que falta puntuar. Los empates y el resto, en el orden de la lista. */
export function ranking(entries: Entry[]) {
  const scored = entries.map(entry => ({ entry, total: score(entry) }));
  return {
    rated: scored.filter(({ total }) => total !== null).sort((a, b) => b.total! - a.total!),
    unrated: scored.filter(({ total }) => total === null),
  };
}
