import { AREDL_START, findLevel, positionAt, type Lists } from "../domain/levels";
import type { LevelSource } from "./ports";

/** El puesto que tenía el nivel en su fecha, o null si no tenía. Lanza si la AREDL no responde. */
export async function positionThen(levels: LevelSource, completed: { name: string; levelId: number | null; date: string | null }, { aredl }: Lists) {
  const level = findLevel(aredl, completed);
  return level && completed.date && completed.date >= AREDL_START ? positionAt(await levels.history(level), completed.date) : null;
}

export function createLevels(levels: LevelSource) {
  return {
    last: levels.last,
    firstList: levels.firstList,

    /** Una lista que no responde no impide cargar la otra: vuelve como undefined. */
    async loadLists(): Promise<Partial<Lists>> {
      const [aredl, pointercrate] = await Promise.allSettled([levels.aredl(), levels.pointercrate()]);
      return {
        aredl: aredl.status === "fulfilled" ? aredl.value : undefined,
        pointercrate: pointercrate.status === "fulfilled" ? pointercrate.value : undefined,
      };
    },
  };
}

export type Levels = ReturnType<typeof createLevels>;
