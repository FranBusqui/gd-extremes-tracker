/** Un nivel completado. El orden del array es la lista personal. */
export interface Entry {
  name: string;
  levelId: number | null;
  attempts: number | null;
  enjoyment: number | null;
  /** AAAA-MM-DD */
  date: string | null;
  /** Puesto en la AREDL al completarlo. */
  topThen: number | null;
  /** El porcentaje más alto en el que murió. */
  worstFail: number | null;
  /** Dirección http(s) del video. */
  video: string | null;
  notes: string | null;
}

export interface List {
  version: number;
  entries: Entry[];
}

export interface User {
  id: string;
  discordId: string;
  name: string;
  avatarUrl: string | null;
  isPublic: boolean;
}

export function hasDuplicates(entries: Entry[]) {
  return new Set(entries.map(e => e.name.trim().toLowerCase())).size < entries.length;
}
