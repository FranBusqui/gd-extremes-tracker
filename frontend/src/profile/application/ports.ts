import type { Entry } from "../../list/domain/entries";
import type { Goal } from "../../list/domain/goal";

export interface Profile {
  name: string;
  avatarUrl: string | null;
  entries: Entry[];
  goals: Goal[];
}

export interface ProfileSource {
  /** null: no existe o es privado. */
  profile(id: string): Promise<Profile | null>;
}
