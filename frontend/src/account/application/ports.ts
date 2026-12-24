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

export interface AccountService {
  session(): Promise<Session>;
  logout(): Promise<void>;
  setPublic(isPublic: boolean): Promise<void>;
  /** Borra para siempre la cuenta, su lista y su perfil. */
  deleteAccount(): Promise<void>;
}
