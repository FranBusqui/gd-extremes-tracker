import { findLevel, type Level } from "../../levels/domain/levels";
import { toDay } from "../../shared/domain/dates";

export type RecordStatus = "approved" | "considered" | "review" | "pending" | "denied";

/** Un nivel que la AREDL le reconoce al usuario. */
export interface CompletedLevel {
  name: string;
  levelId: number;
  achievedAt: Date;
}

/** Un récord que el usuario envió a la AREDL. */
export interface Submission {
  /** El id del nivel en la AREDL. */
  level: string;
  status: RecordStatus;
  /** Lo que respondió quien lo revisó. */
  note: string | null;
  video: string | null;
  /** AAAA-MM-DD. El día del envío: la AREDL solo informa el del logro cuando lo aprueba. */
  date: string | null;
}

/** Los envíos como estaban la última vez que su dueño los consultó. */
export interface SavedSubmissions {
  submissions: Submission[];
  /** Fecha y hora ISO. */
  updatedAt: string;
}

/** Por id del nivel en la AREDL. */
export type Records = Map<string, Omit<Submission, "level">>;

/** Estado por id de nivel. Los aprobados son públicos y están al día: valen más que los envíos guardados. */
export function recordsOf(completed: CompletedLevel[], submissions: Submission[], aredl: Level[]): Records {
  const records: Records = new Map(submissions.map(({ level, ...submission }) => [level, submission]));
  for (const approved of completed) {
    const level = findLevel(aredl, approved);
    if (level) records.set(level.id, {
      status: "approved", note: null, video: records.get(level.id)?.video ?? null, date: toDay(approved.achievedAt),
    });
  }
  return records;
}

/** Lo que hace falta saber de un nivel de la lista. */
interface ListedLevel {
  name: string;
  levelId: number | null;
  date: string | null;
}

/** Los niveles con un récord en la AREDL que no están en la lista, del más difícil al más fácil. */
export function missingLevels(entries: ListedLevel[], records: Records, aredl: Level[]) {
  const own = new Set(entries.map(e => findLevel(aredl, e)?.id));
  return aredl.filter(l => records.has(l.id) && !own.has(l.id));
}

/** Los niveles de la lista que no tienen fecha y la AREDL sí. */
export function undatedLevels(entries: ListedLevel[], records: Records, aredl: Level[]) {
  const undated = new Set(entries.filter(e => e.date === null).map(e => findLevel(aredl, e)?.id));
  return aredl.filter(l => undated.has(l.id) && records.get(l.id)?.date);
}
