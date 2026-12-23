import { useSyncExternalStore } from "react";
import type { Entry } from "./entries";

// La lista vive fuera de React para que el código asíncrono siempre lea la versión actual.
const KEY = "extremes";

const read = (): Entry[] =>
  JSON.parse(localStorage.getItem(KEY) ?? "[]").map((e: Entry) => ({ ...e, date: e.date ?? null, topThen: e.topThen ?? null }));

let entries = read();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());

// Otra pestaña cambió la lista: sin esto, la próxima edición aquí la pisaría.
window.addEventListener("storage", () => {
  entries = read();
  notify();
});

export const getEntries = () => entries;

export function saveEntries(next: Entry[]) {
  localStorage.setItem(KEY, JSON.stringify(next));
  entries = next;
  notify();
}

export const patchEntry = (name: string, patch: Partial<Entry>) =>
  saveEntries(entries.map(e => (e.name === name ? { ...e, ...patch } : e)));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useEntries = () => useSyncExternalStore(subscribe, getEntries);
