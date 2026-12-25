import type { CompletedLevel, Submission } from "../domain/records";

export interface RecordSource {
  /** null: el usuario no tiene perfil en la AREDL. */
  completedLevels(): Promise<CompletedLevel[] | null>;
  /** Los últimos que llegaron, para mostrar algo mientras se piden de nuevo. null: todavía ninguno. */
  lastCompletedLevels(): CompletedLevel[] | null;
  /**
   * Todos los récords que el usuario envió a la AREDL, también los pendientes y rechazados.
   * Necesita una API key suya, que no se guarda. null: la AREDL no la aceptó.
   */
  fetchSubmissions(userId: string, apiKey: string): Promise<Submission[] | null>;
  /** Los de la última consulta en este navegador, o null si no hubo ninguna. */
  savedSubmissions(userId: string): Submission[] | null;
}
