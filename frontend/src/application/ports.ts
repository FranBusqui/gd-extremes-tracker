import type { CompletedLevel, Entry, FirstLevel, Level, Lists, PositionChange } from "../domain/entries";
import type { Goal } from "../domain/goals";
import type { Submission } from "../domain/records";

// Lo que la aplicación necesita del exterior. infrastructure/ lo implementa.

/**
 * offline: no hay conexión y se sigue reintentando. conflict: otro dispositivo guardó antes y se cargó su versión.
 * expired: la sesión venció. rejected: el servidor no aceptó los datos.
 */
export type SaveProblem = "offline" | "conflict" | "expired" | "rejected";

export interface EntryRepository {
  get(): Entry[];
  /** Los pendientes. Se guardan junto con la lista: al completar uno, no puede quedar en los dos lados ni en ninguno. */
  goals(): Goal[];
  save(entries: Entry[], goals: Goal[]): void;
  /** Problema con el último guardado, o null si está todo guardado. */
  problem(): SaveProblem | null;
  /** Avisa cuando cambia la lista o el problema, también desde otra pestaña. Devuelve cómo desuscribirse. */
  subscribe(listener: () => void): () => void;
}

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

export interface User {
  id: string;
  name: string;
  avatarUrl: string | null;
  isPublic: boolean;
}

export interface Session {
  user: User | null;
  loginAvailable: boolean;
}

export interface Profile {
  name: string;
  avatarUrl: string | null;
  entries: Entry[];
}

export interface AccountService {
  session(): Promise<Session>;
  logout(): Promise<void>;
  setPublic(isPublic: boolean): Promise<void>;
  /** Borra para siempre la cuenta, su lista y su perfil. */
  deleteAccount(): Promise<void>;
  /** null: el usuario no tiene perfil en la AREDL. */
  completedLevels(): Promise<CompletedLevel[] | null>;
  /**
   * Todos los récords que el usuario envió a la AREDL, también los pendientes y rechazados.
   * Necesita una API key suya, que no se guarda. null: la AREDL no la aceptó.
   */
  fetchSubmissions(userId: string, apiKey: string): Promise<Submission[] | null>;
  /** Los de la última consulta en este navegador, o null si no hubo ninguna. */
  savedSubmissions(userId: string): Submission[] | null;
  /** null: no existe o es privado. */
  profile(id: string): Promise<Profile | null>;
}
