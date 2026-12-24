import { getJson, HttpError, send } from "../../shared/infrastructure/http";
import type { EntryRepository, SaveProblem } from "../application/ports";
import type { Entry } from "../domain/entries";
import type { Goal } from "../domain/goal";

const RETRY_MS = 5000;
const URL = "/api/list";

interface List {
  /** Sube con cada guardado: el servidor rechaza cambios hechos sobre una versión vieja. */
  version: number;
  entries: Entry[];
  goals: Goal[];
}

const FIELDS = ["name", "levelId", "attempts", "enjoyment", "date", "topThen", "worstFail", "video", "notes"] as const;
const GOAL_FIELDS = ["name", "levelId", "attempts", "progress"] as const;
const equal = <T>(a: T[], b: T[], fields: readonly (keyof T)[]) =>
  a.length === b.length && a.every((item, i) => fields.every(field => item[field] === b[i][field]));

/** La lista de la cuenta. Los cambios se ven al instante y se guardan en segundo plano, de a uno por vez. */
export async function loadHttpEntries(): Promise<EntryRepository & { isNew: boolean }> {
  let { version, entries, goals } = await getJson<List>(URL);
  let problem: SaveProblem | null = null;
  let pending = false, sending = false;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());

  function setProblem(next: SaveProblem | null) {
    if (next === problem) return;
    problem = next;
    notify();
  }

  function replace(list: List) {
    ({ version, entries, goals } = list);
    notify();
  }

  async function resolveConflict(sent: Omit<List, "version">) {
    const saved = await getJson<List>(URL);
    if (equal(saved.entries, sent.entries, FIELDS) && equal(saved.goals, sent.goals, GOAL_FIELDS)) {
      version = saved.version; // sí se había guardado: lo que se perdió fue la respuesta
      return;
    }
    pending = false;
    replace(saved);
    setProblem("conflict");
  }

  async function flush() {
    if (sending) return;
    sending = true;
    while (pending) {
      pending = false;
      const sent = { entries, goals };
      try {
        const res = await send("PUT", URL, { version, ...sent });
        version = (await res.json()).version;
        setProblem(null);
      } catch (err) {
        const status = err instanceof HttpError ? err.status : 0;
        try {
          if (status === 409) {
            await resolveConflict(sent);
            continue;
          }
        } catch { /* sin conexión: se reintenta abajo */ }
        pending = true;
        if (status >= 400 && status < 500 && status !== 409) {
          // Reintentar no lo arregla. Queda pendiente y se vuelve a probar con el próximo cambio.
          setProblem(status === 401 ? "expired" : "rejected");
          break;
        }
        setProblem("offline");
        await new Promise(resolve => setTimeout(resolve, RETRY_MS));
      }
    }
    sending = false;
  }

  window.addEventListener("beforeunload", ev => {
    if (pending || sending) ev.preventDefault();
  });

  // Al volver a la pestaña, trae lo que se haya cambiado en otro dispositivo.
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || pending || sending) return;
    const before = entries; // cada guardado trae un array nuevo
    const list = await getJson<List>(URL).catch(() => null);
    if (list && entries === before && !pending && !sending && list.version > version) replace(list);
  });

  return {
    isNew: version === 0,
    get: () => entries,
    goals: () => goals,
    save(nextEntries, nextGoals) {
      entries = nextEntries;
      goals = nextGoals;
      pending = true;
      notify();
      flush();
    },
    problem: () => problem,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
