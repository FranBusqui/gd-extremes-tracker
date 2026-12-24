import type { Entry } from "../../list/domain/entries";

export interface Profile {
  name: string;
  avatarUrl: string | null;
  entries: Entry[];
}

export interface ProfileSource {
  /** null: no existe o es privado. */
  profile(id: string): Promise<Profile | null>;
}
