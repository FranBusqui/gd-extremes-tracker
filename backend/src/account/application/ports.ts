import type { User } from "../domain/user.ts";

// Lo que el bloque necesita del exterior. infrastructure/ lo implementa.

export type Identity = Pick<User, "discordId" | "name" | "avatarUrl">;

export interface IdentityProvider {
  loginUrl(state: string): string;
  /** Canjea el código que devuelve el inicio de sesión. */
  identify(code: string): Promise<Identity>;
}

export interface AccountStore {
  /** Crea el usuario o actualiza su nombre y avatar. */
  saveUser(identity: Identity): Promise<User>;
  findUser(id: string): Promise<User | null>;
  setPublic(userId: string, isPublic: boolean): Promise<void>;
  /** Borra también su lista y todas sus sesiones. */
  deleteUser(id: string): Promise<void>;

  createSession(tokenHash: Buffer, userId: string, expiresAt: Date): Promise<void>;
  findSessionUser(tokenHash: Buffer): Promise<User | null>;
  deleteSession(tokenHash: Buffer): Promise<void>;
}
