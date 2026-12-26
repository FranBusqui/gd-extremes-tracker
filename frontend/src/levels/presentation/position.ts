import { findLevel, type Level, type Lists } from "../domain/levels";

export const position = (level: Level) => (level.legacy ? "Legacy" : `${level.unratedBy === undefined ? "" : "Rated+ "}#${level.position}`);

/** "AREDL #27, Pointercrate #27", o vacío si no está en ninguna de las dos. */
export function positions({ aredl, pointercrate }: Lists, level: { name: string; levelId?: number | null }) {
  const ranked = findLevel(aredl, level), other = findLevel(pointercrate, level);
  return [ranked && `AREDL ${position(ranked)}`, other && `${other.unratedBy === undefined ? "Pointercrate " : ""}${position(other)}`].filter(Boolean).join(", ");
}
