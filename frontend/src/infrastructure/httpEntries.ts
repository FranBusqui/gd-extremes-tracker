import type { EntryRepository, SaveProblem } from "../application/ports";
import type { Entry } from "../domain/entries";
import { getJson, HttpError, send } from "./http";

const RETRY_MS = 5000;
const URL = "/api/list";

interface List {
  /** Sube con cada guardado: el servidor rechaza cambios hechos sobre una versión vieja. */
  version: number;
  entries: Entry[];
}

const FIELDS = ["name", "levelId", "attempts", "enjoyment", "date", "topThen", "worstFail", "video", "notes"] as const;
const equal = (a: Entry[], b: Entry[]) =>
  a.length === b.length && a.every((e, i) => FIELDS.every(field => e[field] === b[i][field]));

/** La lista de la cuenta. Los cambios se ven al instante y se guardan en segundo plano, de a uno por vez. */
export async function loadHttpEntries(): Promise<EntryRepository & { isNew: boolean }> {
  let { version, entries } = await getJson<List>(URL);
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
    ({ version, entries } = list);
    notify();
  }

  async function resolveConflict(sent: Entry[]) {
    const saved = await getJson<List>(URL);
    if (equal(saved.entries, sent)) {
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
      const sent = entries;
      try {
        const res = await send("PUT", URL, { version, entries: sent });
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
    const before = entries;
    const list = await getJson<List>(URL).catch(() => null);
    if (list && entries === before && !pending && !sending && list.version > version) replace(list);
  });

  return {
    isNew: version === 0,
    get: () => entries,
    save(next) {
      entries = next;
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
