import { findLevel, insertAt, move, positionAt, same, type Entry, type Lists } from "../domain/entries";
import type { EntryRepository, LevelSource } from "./ports";

export type Draft = Pick<Entry, "name" | "attempts" | "enjoyment" | "date">;

/** Todo lo que se puede hacer en la página, sin saber cómo se muestra ni dónde se guarda. */
export function createTracker(repository: EntryRepository, levels: LevelSource) {
  const find = (name: string) => repository.get().find(e => e.name === name);

  const updateEntry = (name: string, patch: Partial<Entry>) =>
    repository.save(repository.get().map(e => (e.name === name ? { ...e, ...patch } : e)));

  return {
    entries: repository.get,
    subscribe: repository.subscribe,
    replaceEntries: repository.save,
    updateEntry,

    /** Un nivel que no está en ninguna lista solo se agrega con allowUnknown. */
    addEntry(draft: Draft, { aredl, pointercrate }: Lists, allowUnknown = false) {
      const ranked = findLevel(aredl, draft);
      const level = ranked ?? findLevel(pointercrate, draft);
      const entry: Entry = {
        ...draft,
        name: level?.name ?? draft.name,
        levelId: level?.levelId ?? null,
        // Sin fecha, vale el puesto de hoy; con fecha, lo completa recordPositionThen.
        topThen: !draft.date && ranked && !ranked.legacy ? ranked.position : null,
      };
      const entries = repository.get();
      if (entries.some(e => same(e.name, entry.name))) return { result: "duplicate", name: entry.name } as const;
      if (!level && !allowUnknown) return { result: "unknown", name: entry.name } as const;
      repository.save(insertAt(entries, entry, aredl));
      return { result: "added", name: entry.name } as const;
    },

    moveEntry: (from: number, to: number) => repository.save(move(repository.get(), from, to)),

    removeEntry: (name: string) => repository.save(repository.get().filter(e => e.name !== name)),

    /** Guarda el puesto que tenía el nivel en la AREDL en la fecha elegida. */
    async recordPositionThen(name: string, date: string, { aredl }: Lists) {
      let topThen: number | null = null, failed = false;
      try {
        const level = findLevel(aredl, find(name)!);
        if (level) topThen = positionAt(await levels.history(level), date);
      } catch {
        failed = true;
      }
      if (find(name)?.date !== date) return "outdated"; // se quitó o cambió de fecha mientras tanto
      updateEntry(name, { topThen });
      if (failed) return "unavailable";
      return topThen === null ? "unranked" : "recorded";
    },

    /** Una lista que no responde no impide cargar la otra: vuelve como undefined. */
    async loadLists(): Promise<Partial<Lists>> {
      const [aredl, pointercrate] = await Promise.allSettled([levels.aredl(), levels.pointercrate()]);
      return {
        aredl: aredl.status === "fulfilled" ? aredl.value : undefined,
        pointercrate: pointercrate.status === "fulfilled" ? pointercrate.value : undefined,
      };
    },
  };
}

export type Tracker = ReturnType<typeof createTracker>;
