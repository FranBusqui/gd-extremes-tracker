import { useEffect, useState } from "react";
import type { Lists } from "../../levels/domain/levels";
import { recordsOf, type CompletedLevel, type SavedSubmissions } from "../domain/records";
import { useRecordSource } from "./RecordsContext";

/** El estado de cada récord en la AREDL. records es undefined sin sesión, y null si todavía no se sabe. */
export function useRecords(userId: string | undefined, { aredl }: Lists) {
  const source = useRecordSource();
  const [completed, setCompleted] = useState(source.lastCompletedLevels);
  const [saved, setSaved] = useState(source.lastSavedSubmissions);

  useEffect(() => {
    if (!userId) return;
    source.completedLevels().then(levels => setCompleted(levels ?? []), () => { /* queda sin saberse */ });
    source.savedSubmissions(userId).then(setSaved, () => { /* queda sin saberse */ });
  }, [source, userId]);

  const known = completed && saved !== undefined && aredl.length > 0;
  return {
    records: userId ? (known ? recordsOf(completed, saved?.submissions ?? [], aredl) : null) : undefined,
    /** Cuándo se consultaron los envíos. null: nunca, y solo se conocen los aprobados, que son los públicos. */
    checkedAt: saved?.updatedAt ?? null,
    setSaved,
  };
}

/** Lo mismo, para un perfil: sus envíos ya vienen con él. null: todavía no se sabe. */
export function useProfileRecords(profileId: string, saved: SavedSubmissions | null, { aredl }: Lists) {
  const source = useRecordSource();
  const [completed, setCompleted] = useState<CompletedLevel[] | null>(null);

  useEffect(() => {
    source.completedLevels(profileId).then(levels => setCompleted(levels ?? []), () => { /* queda sin saberse */ });
  }, [source, profileId]);

  return completed && aredl.length ? recordsOf(completed, saved?.submissions ?? [], aredl) : null;
}
