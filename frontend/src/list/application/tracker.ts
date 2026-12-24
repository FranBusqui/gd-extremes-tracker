import { positionThen } from "../../levels/application/levels";
import type { LevelSource } from "../../levels/application/ports";
import { AREDL_START, findLevel, same, type Lists } from "../../levels/domain/levels";
import type { RecordSource } from "../../records/application/ports";
import { insertAt, move, type Entry } from "../domain/entries";
import { settle } from "../domain/goal";
import { createImports } from "./imports";
import type { EntryRepository } from "./ports";

export type Draft = Pick<Entry, "name" | "attempts" | "enjoyment" | "date" | "worstFail">;

/** Todo lo que se puede hacer con la lista, sin saber cómo se muestra ni dónde se guarda. */
export function createTracker(repository: EntryRepository, levels: LevelSource, records: RecordSource) {
  /** Todo guardado pasa por acá: lo que ya está en la lista sale de los pendientes. */
  function save(entries: Entry[], goals = repository.goals()) {
    const settled = settle(entries, goals);
    repository.save(settled.entries, settled.goals);
  }

  const find = (name: string) => repository.get().find(e => e.name === name);

  const updateEntry = (name: string, patch: Partial<Entry>) =>
    save(repository.get().map(e => (e.name === name ? { ...e, ...patch } : e)));

  return {
    entries: repository.get,
    goals: repository.goals,
    problem: repository.problem,
    subscribe: repository.subscribe,
    save,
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
        video: null,
        notes: null,
      };
      const entries = repository.get();
      if (entries.some(e => same(e.name, entry.name))) return { result: "duplicate", name: entry.name } as const;
      if (!level && !allowUnknown) return { result: "unknown", name: entry.name } as const;
      save(insertAt(entries, entry, aredl));
      return { result: "added", name: entry.name } as const;
    },

    moveEntry: (from: number, to: number) => save(move(repository.get(), from, to)),

    removeEntry: (name: string) => save(repository.get().filter(e => e.name !== name)),

    /** Guarda el puesto que tenía el nivel en la AREDL en la fecha elegida. */
    async recordPositionThen(name: string, date: string, lists: Lists) {
      let topThen: number | null = null, failed = false;
      try {
        topThen = await positionThen(levels, find(name)!, lists);
      } catch {
        failed = true;
      }
      if (find(name)?.date !== date) return "outdated"; // se quitó o cambió de fecha mientras tanto
      updateEntry(name, { topThen });
      if (date < AREDL_START) return "too-early";
      if (failed) return "unavailable";
      return topThen === null ? "unranked" : "recorded";
    },

    ...createImports({ entries: repository.get, save }, levels, records),
  };
}

export type Tracker = ReturnType<typeof createTracker>;
