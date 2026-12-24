import { useSyncExternalStore } from "react";
import { createService } from "../../shared/presentation/service";
import type { Tracker } from "../application/tracker";

export const [TrackerContext, useTracker] = createService<Tracker>();

export function useProblem() {
  const { subscribe, problem } = useTracker();
  return useSyncExternalStore(subscribe, problem);
}

export function useEntries() {
  const { subscribe, entries } = useTracker();
  return useSyncExternalStore(subscribe, entries);
}
