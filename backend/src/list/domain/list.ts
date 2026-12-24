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
  /** Puntajes de calidad, de 0 a 100. */
  gameplay: number | null;
  decoration: number | null;
  song: number | null;
}

/** Un pendiente: un nivel que todavía no completó. */
export interface Goal {
  name: string;
  levelId: number | null;
  attempts: number | null;
  /** El porcentaje más alto al que llegó. */
  progress: number | null;
}

export interface List {
  version: number;
  entries: Entry[];
  goals: Goal[];
}

export function hasDuplicates(levels: { name: string }[]) {
  return new Set(levels.map(l => l.name.trim().toLowerCase())).size < levels.length;
}
