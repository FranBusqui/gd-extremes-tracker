import { AREDL_START, distinctNames, findLevel, positionAt, type Lists } from "../domain/levels";
import type { LevelSource } from "./ports";

/** El puesto que tenía el nivel en su fecha, o null si no tenía. Lanza si la AREDL no responde. */
export async function positionThen(levels: LevelSource, completed: { name: string; levelId: number | null; date: string | null }, { aredl }: Lists) {
  const level = findLevel(aredl, completed);
  return level && completed.date && completed.date >= AREDL_START ? positionAt(await levels.history(level), completed.date) : null;
}

export const REFRESH_MS = 15 * 60 * 1000; // lo que la AREDL guarda en caché su respuesta

export function createLevels(levels: LevelSource) {
  let request: Promise<Partial<Lists>> | undefined;
  let requestedAt = 0;

  async function load(): Promise<Partial<Lists>> {
    const [aredl, pointercrate] = await Promise.allSettled([levels.aredl(), levels.pointercrate()]);
    if (aredl.status === "rejected" || pointercrate.status === "rejected") request = undefined; // que se pueda reintentar
    const ranked = aredl.status === "fulfilled" ? aredl.value : undefined;
    return {
      aredl: ranked,
      pointercrate: pointercrate.status === "fulfilled"
        ? distinctNames({ aredl: ranked ?? levels.last().aredl, pointercrate: pointercrate.value }).pointercrate : undefined,
    };
  }

  return {
    last: () => distinctNames(levels.last()),
    firstList: levels.firstList,

    /**
     * Una lista que no responde no impide cargar la otra: vuelve como undefined.
     * Si las dos llegaron hace menos de REFRESH_MS, no las vuelve a pedir: cada página que se abre llama a esto.
     */
    loadLists() {
      if (!request || Date.now() - requestedAt >= REFRESH_MS) {
        requestedAt = Date.now();
        request = load();
      }
      return request;
    },
  };
}

export type Levels = ReturnType<typeof createLevels>;
