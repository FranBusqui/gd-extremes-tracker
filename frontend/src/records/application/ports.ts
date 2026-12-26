import type { CompletedLevel, SavedSubmissions, Submission } from "../domain/records";

export interface RecordSource {
  /** Los de la sesión, o los de un perfil. null: no tiene perfil en la AREDL. */
  completedLevels(profileId?: string): Promise<CompletedLevel[] | null>;
  /** Los últimos que llegaron, para mostrar algo mientras se piden de nuevo. null: todavía ninguno. */
  lastCompletedLevels(): CompletedLevel[] | null;
  /**
   * Todos los récords que el usuario envió a la AREDL, también los pendientes y rechazados.
   * Necesita una API key suya, que no se guarda. null: la AREDL no la aceptó.
   */
  fetchSubmissions(apiKey: string): Promise<Submission[] | null>;
  /** Los de la última consulta, guardados en la cuenta. null: todavía no hizo ninguna. */
  savedSubmissions(userId: string): Promise<SavedSubmissions | null>;
  /** Los últimos que llegaron, para mostrar algo mientras se piden de nuevo. undefined: todavía no llegaron. */
  lastSavedSubmissions(): SavedSubmissions | null | undefined;
  saveSubmissions(submissions: Submission[]): Promise<void>;
}
