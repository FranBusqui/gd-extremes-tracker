import type { Entry, Level, PositionChange } from "../domain/entries";

// Lo que la aplicación necesita del exterior. infrastructure/ lo implementa.

export interface EntryRepository {
  get(): Entry[];
  save(entries: Entry[]): void;
  /** Avisa cuando la lista cambia, también desde otra pestaña. Devuelve cómo desuscribirse. */
  subscribe(listener: () => void): () => void;
}

export interface LevelSource {
  aredl(): Promise<Level[]>;
  /** Solo el top 150. */
  pointercrate(): Promise<Level[]>;
  /** Cambios de puesto en la AREDL, del más nuevo al más viejo. */
  history(level: Level): Promise<PositionChange[]>;
}
