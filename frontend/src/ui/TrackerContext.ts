import { createContext, useContext, useSyncExternalStore } from "react";
import type { Tracker } from "../application/tracker";

export const TrackerContext = createContext<Tracker | null>(null);

export function useTracker() {
  const tracker = useContext(TrackerContext);
  if (!tracker) throw new Error("Falta TrackerContext");
  return tracker;
}

export function useProblem() {
  const { subscribe, problem } = useTracker();
  return useSyncExternalStore(subscribe, problem);
}

export function useGoals() {
  const { subscribe, goals } = useTracker();
  return useSyncExternalStore(subscribe, goals);
}

export function useEntries() {
  const { subscribe, entries } = useTracker();
  return useSyncExternalStore(subscribe, entries);
}
