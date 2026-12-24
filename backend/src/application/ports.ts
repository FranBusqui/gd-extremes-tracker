import type { Entry, Goal, List, User } from "../domain/list.ts";

// Lo que la aplicación necesita del exterior. infrastructure/ lo implementa.

export type Identity = Pick<User, "discordId" | "name" | "avatarUrl">;

export interface CompletedLevel {
  name: string;
  levelId: number;
  /** Fecha y hora ISO. */
  achievedAt: string;
}

export interface IdentityProvider {
  loginUrl(state: string): string;
  /** Canjea el código que devuelve el inicio de sesión. */
  identify(code: string): Promise<Identity>;
}

export interface CompletedLevels {
  /** null: ese usuario no tiene perfil. */
  of(discordId: string): Promise<CompletedLevel[] | null>;
}

export interface Store {
  /** Crea el usuario o actualiza su nombre y avatar. */
  saveUser(identity: Identity): Promise<User>;
  findUser(id: string): Promise<User | null>;
  setPublic(userId: string, isPublic: boolean): Promise<void>;
  /** Borra también su lista y todas sus sesiones. */
  deleteUser(id: string): Promise<void>;

  createSession(tokenHash: Buffer, userId: string, expiresAt: Date): Promise<void>;
  findSessionUser(tokenHash: Buffer): Promise<User | null>;
  deleteSession(tokenHash: Buffer): Promise<void>;

  getList(userId: string): Promise<List>;
  /**
   * Devuelve la versión nueva, o null si la guardada ya no es expectedVersion.
   * Sin goals, los pendientes quedan como estaban.
   */
  saveList(userId: string, expectedVersion: number, entries: Entry[], goals?: Goal[]): Promise<number | null>;
}
