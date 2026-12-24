import { AREDL_START, findLevel, insertAt, move, positionAt, same, toDay, type Entry, type Level, type Lists } from "../domain/entries";
import { settle, type Goal } from "../domain/goals";
import type { Records } from "../domain/records";
import type { AccountService, EntryRepository, LevelSource } from "./ports";

const HISTORY_BATCH = 5; // historiales pedidos a la vez, para no sobrecargar a la AREDL

type OnProgress = (done: number, total: number) => void;

export type Draft = Pick<Entry, "name" | "attempts" | "enjoyment" | "date" | "worstFail">;

/** Todo lo que se puede hacer en la página, sin saber cómo se muestra ni dónde se guarda. */
export function createTracker(repository: EntryRepository, levels: LevelSource, accounts: AccountService) {
  /** Todo guardado pasa por acá: lo que ya está en la lista sale de los pendientes. */
  function save(entries: Entry[], goals = repository.goals()) {
    const settled = settle(entries, goals);
    repository.save(settled.entries, settled.goals);
  }

  const find = (name: string) => repository.get().find(e => e.name === name);

  const updateEntry = (name: string, patch: Partial<Entry>) =>
    save(repository.get().map(e => (e.name === name ? { ...e, ...patch } : e)));

  /** El puesto que tenía el nivel en su fecha, o null si no tenía. Lanza si la AREDL no responde. */
  async function positionThen(entry: Entry, { aredl }: Lists) {
    const level = findLevel(aredl, entry);
    return level && entry.date && entry.date >= AREDL_START ? positionAt(await levels.history(level), entry.date) : null;
  }

  /**
   * Agrega los niveles que faltan, con el puesto que tenían en su fecha.
   * De los que ya están en la lista solo completa la fecha si falta: no pisa nada escrito a mano.
   */
  async function importLevels(imported: Pick<Entry, "name" | "levelId" | "date" | "video">[], lists: Lists, onProgress: OnProgress) {
    // Por el nombre oficial: el guardado puede ser anterior a un cambio de nombre.
    const officialName = (e: Entry) => (findLevel(lists.aredl, e)?.name ?? e.name).trim().toLowerCase();
    let entries = repository.get();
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
    save(entries);

    // También reintenta los que quedaron sin puesto en una importación anterior.
    const missing = entries.filter(e => e.topThen === null && e.date !== null && dates.get(e.name) === e.date);
    let failed = 0;
    for (let i = 0; i < missing.length; i += HISTORY_BATCH) {
      onProgress(i, missing.length);
      const batch = missing.slice(i, i + HISTORY_BATCH);
      const results = await Promise.allSettled(batch.map(e => positionThen(e, lists)));
      const found = new Map<string, number>();
      results.forEach((r, j) => {
        if (r.status === "rejected") failed++;
        else if (r.value !== null) found.set(batch[j].name, r.value);
      });
      // Se relee la lista: pudo editarse mientras tanto.
      if (found.size) save(repository.get().map(e =>
        (found.has(e.name) && e.topThen === null && e.date === dates.get(e.name) ? { ...e, topThen: found.get(e.name)! } : e)));
    }
    return { added, failed };
  }

  return {
    entries: repository.get,
    problem: repository.problem,
    subscribe: repository.subscribe,
    replaceEntries: save,
    logout: accounts.logout,
    setPublic: accounts.setPublic,
    deleteAccount: accounts.deleteAccount,
    profile: accounts.profile,
    completedLevels: accounts.completedLevels,
    fetchSubmissions: accounts.fetchSubmissions,
    savedSubmissions: accounts.savedSubmissions,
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

    goals: repository.goals,

    addGoal(draft: Omit<Goal, "levelId">, { aredl, pointercrate }: Lists, allowUnknown = false) {
      const level = findLevel(aredl, draft) ?? findLevel(pointercrate, draft);
      const goal = { ...draft, name: level?.name ?? draft.name, levelId: level?.levelId ?? null };
      const { name } = goal;
      if (repository.get().some(e => same(e.name, name))) return { result: "completed", name } as const;
      if (repository.goals().some(g => same(g.name, name))) return { result: "duplicate", name } as const;
      if (!level && !allowUnknown) return { result: "unknown", name } as const;
      save(repository.get(), [...repository.goals(), goal]);
      return { result: "added", name } as const;
    },

    updateGoal: (name: string, patch: Partial<Goal>) =>
      save(repository.get(), repository.goals().map(g => (g.name === name ? { ...g, ...patch } : g))),
    removeGoal: (name: string) => save(repository.get(), repository.goals().filter(g => g.name !== name)),

    /** Pasa un pendiente a la lista con la fecha y el puesto de hoy. Sus intentos y su progreso los lleva settle. */
    completeGoal({ name, levelId }: Goal, { aredl }: Lists) {
      const level = findLevel(aredl, { name, levelId });
      save(insertAt(repository.get(), {
        name, levelId, date: toDay(new Date()), topThen: level && !level.legacy ? level.position : null,
        attempts: null, enjoyment: null, worstFail: null, video: null, notes: null,
      }, aredl));
    },

    /** Guarda el puesto que tenía el nivel en la AREDL en la fecha elegida. */
    async recordPositionThen(name: string, date: string, lists: Lists) {
      let topThen: number | null = null, failed = false;
      try {
        topThen = await positionThen(find(name)!, lists);
      } catch {
        failed = true;
      }
      if (find(name)?.date !== date) return "outdated"; // se quitó o cambió de fecha mientras tanto
      updateEntry(name, { topThen });
      if (date < AREDL_START) return "too-early";
      if (failed) return "unavailable";
      return topThen === null ? "unranked" : "recorded";
    },

    /** Trae los niveles que la AREDL le reconoce al usuario. */
    async importCompleted(lists: Lists, onProgress: OnProgress) {
      const completed = await accounts.completedLevels();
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

    lastLists: levels.last,
    firstList: levels.firstList,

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
