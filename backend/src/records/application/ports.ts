export interface CompletedLevel {
  name: string;
  levelId: number;
  /** Fecha y hora ISO. */
  achievedAt: string;
}

/** Un récord que el usuario envió a la AREDL. */
export interface Submission {
  /** El id del nivel en la AREDL. */
  level: string;
  status: "approved" | "considered" | "review" | "pending" | "denied";
  /** Lo que respondió quien lo revisó. */
  note: string | null;
  video: string | null;
  date: string | null;
}

export interface SavedSubmissions {
  submissions: Submission[];
  /** Cuándo los consultó. */
  updatedAt: Date;
}

export interface SubmissionStore {
  /** null: nunca los consultó. */
  get(userId: string): Promise<SavedSubmissions | null>;
  /** Reemplaza los anteriores. */
  save(userId: string, submissions: Submission[]): Promise<void>;
}

export interface CompletedLevels {
  /** null: ese usuario no tiene perfil. */
  of(discordId: string): Promise<CompletedLevel[] | null>;
}
