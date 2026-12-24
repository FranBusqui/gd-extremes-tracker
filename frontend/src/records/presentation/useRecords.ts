import { useEffect, useState } from "react";
import type { Lists } from "../../levels/domain/levels";
import { recordsOf, type CompletedLevel, type Submission } from "../domain/records";
import { useRecordSource } from "./RecordsContext";

/** El estado de cada récord en la AREDL. records es undefined sin sesión, y null si todavía no se sabe. */
export function useRecords(userId: string | undefined, { aredl }: Lists) {
  const source = useRecordSource();
  const [completed, setCompleted] = useState<CompletedLevel[] | null>(null);
  const [submissions, setSubmissions] = useState<Submission[] | null>(() => (userId ? source.savedSubmissions(userId) : null));

  useEffect(() => {
    if (userId) source.completedLevels().then(levels => setCompleted(levels ?? []), () => { /* queda sin saberse */ });
  }, [source, userId]);

  const known = completed && aredl.length > 0;
  return {
    records: userId ? (known ? recordsOf(completed, submissions ?? [], aredl) : null) : undefined,
    /** false: solo se conocen los aprobados, que son los públicos. */
    complete: submissions !== null,
    setSubmissions,
  };
}
