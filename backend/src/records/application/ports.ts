export interface CompletedLevel {
  name: string;
  levelId: number;
  /** Fecha y hora ISO. */
  achievedAt: string;
}

export interface CompletedLevels {
  /** null: ese usuario no tiene perfil. */
  of(discordId: string): Promise<CompletedLevel[] | null>;
}
