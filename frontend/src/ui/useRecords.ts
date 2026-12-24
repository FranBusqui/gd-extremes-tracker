import { useEffect, useState } from "react";
import type { User } from "../application/ports";
import type { CompletedLevel, Lists } from "../domain/entries";
import { recordsOf, type Submission } from "../domain/records";
import { useTracker } from "./TrackerContext";

/** El estado de cada récord en la AREDL. records es undefined sin sesión, y null si todavía no se sabe. */
export function useRecords(user: User | null, { aredl }: Lists) {
  const tracker = useTracker();
  const [completed, setCompleted] = useState<CompletedLevel[] | null>(null);
  const [submissions, setSubmissions] = useState<Submission[] | null>(() => user && tracker.savedSubmissions(user.id));

  useEffect(() => {
    if (user) tracker.completedLevels().then(levels => setCompleted(levels ?? []), () => { /* queda sin saberse */ });
  }, [tracker, user]);

  const known = completed && aredl.length > 0;
  return {
    records: user ? (known ? recordsOf(completed, submissions ?? [], aredl) : null) : undefined,
    /** false: solo se conocen los aprobados, que son los públicos. */
    complete: submissions !== null,
    setSubmissions,
  };
}
