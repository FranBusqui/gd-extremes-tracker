import { useSyncExternalStore } from "react";
import { useTracker } from "../../list/presentation/TrackerContext";
import { createService } from "../../shared/presentation/service";
import type { Goals } from "../application/goals";

export const [GoalsContext, useGoalActions] = createService<Goals>();

export function useGoals() {
  const { subscribe, goals } = useTracker();
  return useSyncExternalStore(subscribe, goals);
}
