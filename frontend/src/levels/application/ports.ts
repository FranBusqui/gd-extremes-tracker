import type { FirstLevel, Level, Lists, PositionChange } from "../domain/levels";

// Lo que el bloque necesita del exterior. infrastructure/ lo implementa.

export interface LevelSource {
  /** Las últimas listas que llegaron en esta pestaña, o vacías: para mostrar algo mientras cargan las nuevas. */
  last(): Lists;
  /** La primera lista de la AREDL (AREDL_START), del más difícil al más fácil. */
  firstList: readonly FirstLevel[];
  aredl(): Promise<Level[]>;
  /** Solo el top 150. */
  pointercrate(): Promise<Level[]>;
  /** Cambios de puesto en la AREDL, del más nuevo al más viejo. */
  history(level: Level): Promise<PositionChange[]>;
}
