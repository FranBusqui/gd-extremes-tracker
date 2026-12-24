import type { Entry } from "../domain/entries";
import type { Goal } from "../domain/goal";

// Lo que el bloque necesita del exterior. infrastructure/ lo implementa.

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
