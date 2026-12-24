import { positionThen } from "../../levels/application/levels";
import type { LevelSource } from "../../levels/application/ports";
import { findLevel, type Level, type Lists } from "../../levels/domain/levels";
import type { RecordSource } from "../../records/application/ports";
import type { Records } from "../../records/domain/records";
import { toDay } from "../../shared/domain/dates";
import { insertAt, type Entry } from "../domain/entries";

const HISTORY_BATCH = 5; // historiales pedidos a la vez, para no sobrecargar a la AREDL

type OnProgress = (done: number, total: number) => void;

interface List {
  entries(): Entry[];
  save(entries: Entry[]): void;
}

/** Traer a la lista los niveles que el usuario ya tiene en la AREDL. */
export function createImports(tracker: List, levels: LevelSource, source: RecordSource) {
  /**
   * Agrega los niveles que faltan, con el puesto que tenían en su fecha.
   * De los que ya están en la lista solo completa la fecha si falta: no pisa nada escrito a mano.
   */
  async function importLevels(imported: Pick<Entry, "name" | "levelId" | "date" | "video">[], lists: Lists, onProgress: OnProgress) {
    // Por el nombre oficial: el guardado puede ser anterior a un cambio de nombre.
    const officialName = (e: Entry) => (findLevel(lists.aredl, e)?.name ?? e.name).trim().toLowerCase();
    let entries = tracker.entries();
    const known = new Map(entries.map(e => [officialName(e), e.name]));
    const dates = new Map<string, string>();
    let added = 0;
    for (const { name, levelId, date, video } of imported) {
      const existing = known.get(name.trim().toLowerCase());
      if (date) dates.set(existing ?? name, date);
      if (existing !== undefined) continue;
      entries = insertAt(entries, {
        name, levelId, attempts: null, enjoyment: null, date, topThen: null, worstFail: null, video, notes: null,
      }, lists.aredl);
      known.set(name.trim().toLowerCase(), name);
      added++;
    }
    entries = entries.map(e => (e.date === null && dates.has(e.name) ? { ...e, date: dates.get(e.name)!, topThen: null } : e));
    tracker.save(entries);

    // También reintenta los que quedaron sin puesto en una importación anterior.
    const missing = entries.filter(e => e.topThen === null && e.date !== null && dates.get(e.name) === e.date);
    let failed = 0;
    for (let i = 0; i < missing.length; i += HISTORY_BATCH) {
      onProgress(i, missing.length);
      const batch = missing.slice(i, i + HISTORY_BATCH);
      const results = await Promise.allSettled(batch.map(e => positionThen(levels, e, lists)));
      const found = new Map<string, number>();
      results.forEach((r, j) => {
        if (r.status === "rejected") failed++;
        else if (r.value !== null) found.set(batch[j].name, r.value);
      });
      // Se relee la lista: pudo editarse mientras tanto.
      if (found.size) tracker.save(tracker.entries().map(e =>
        (found.has(e.name) && e.topThen === null && e.date === dates.get(e.name) ? { ...e, topThen: found.get(e.name)! } : e)));
    }
    return { added, failed };
  }

  return {
    /** Trae los niveles que la AREDL le reconoce al usuario. */
    async importCompleted(lists: Lists, onProgress: OnProgress) {
      const completed = await source.completedLevels();
      if (!completed) return { result: "no-profile" } as const;
      const imported = completed.map(l => ({ name: l.name, levelId: l.levelId, date: toDay(l.achievedAt), video: null }));
      return { result: "imported", ...await importLevels(imported, lists, onProgress) } as const;
    },

    /** Agrega niveles elegidos entre los que el usuario envió a la AREDL, con su video y su fecha. */
    importRecords(chosen: Level[], records: Records, lists: Lists, onProgress: OnProgress) {
      return importLevels(chosen.map(({ id, name, levelId }) => {
        const { date = null, video = null } = records.get(id) ?? {};
        return { name, levelId, date, video };
      }), lists, onProgress);
    },
  };
}
