import type { Entry } from "../../list/domain/entries";
import type { Goal } from "../../list/domain/goal";
import type { SavedSubmissions } from "../../records/domain/records";

export interface Profile {
  name: string;
  avatarUrl: string | null;
  entries: Entry[];
  goals: Goal[];
  /** null: nunca los consultó. */
  submissions: SavedSubmissions | null;
}

export interface ProfileSource {
  /** null: no existe. */
  profile(id: string): Promise<Profile | null>;
}
