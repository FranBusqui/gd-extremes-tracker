import { useState } from "react";
import type { Level, Lists } from "../../levels/domain/levels";
import { useEntries, useTracker } from "../../list/presentation/TrackerContext";
import type { Records, RecordStatus, Submission } from "../../records/domain/records";
import { RECORD_LABELS } from "../../records/presentation/RecordBadge";
import { SubmissionsDialog } from "../../records/presentation/SubmissionsDialog";
import type { User } from "../application/ports";

interface Props {
  user: User;
  lists: Lists;
  setStatus: (text: string) => void;
  records: Records | null;
  /** false: solo se conocen los récords aprobados. */
  recordsComplete: boolean;
  onSubmissions: (submissions: Submission[]) => void;
}

/** Traer a la lista lo que la AREDL ya sabe de esta cuenta. */
export function ImportActions({ user, lists, setStatus, records, recordsComplete, onSubmissions }: Props) {
  const tracker = useTracker();
  const entries = useEntries();
  const [importing, setImporting] = useState(false);

  const showProgress = (done: number, total: number) =>
    setStatus(`Buscando en qué puesto estaba cada nivel: ${done} de ${total}…`);

  async function addRecords(chosen: Level[]) {
    setImporting(true);
    const { added, failed } = await tracker.importRecords(chosen, records!, lists, showProgress);
    setStatus((added ? `Niveles agregados: ${added}.` : "Fechas completadas.") +
      " Corrige en la tabla las fechas que no sean el día en que lo completaste." +
      (failed ? ` No pude averiguar el puesto de ${failed}: usa «Importar de la AREDL» para reintentar.` : ""));
    setImporting(false);
  }

  async function importLevels() {
    setImporting(true);
    setStatus("Buscando tus niveles en la AREDL…");
    try {
      const imported = await tracker.importCompleted(lists, showProgress);
      if (imported.result === "no-profile") {
        setStatus("Tu cuenta de Discord no tiene un perfil en la AREDL.");
      } else {
        const { added, failed } = imported;
        setStatus((added ? `Niveles agregados: ${added}. Completa los intentos y el enjoyment, y corrige la fecha si la de la AREDL no es la real.` : "No había niveles nuevos en la AREDL.") +
          (failed ? ` No pude averiguar el puesto de ${failed}: vuelve a importar para reintentar.` : ""));
      }
    } catch {
      setStatus("No pude traer tus niveles de la AREDL. Inténtalo de nuevo en unos minutos.");
    } finally {
      setImporting(false);
    }
  }

  function showSubmissions(submissions: Submission[]) {
    onSubmissions(submissions);
    const counts = (Object.entries(RECORD_LABELS) as [RecordStatus, string][])
      .map(([status, label]) => [label, submissions.filter(s => s.status === status).length] as const)
      .filter(([, count]) => count);
    setStatus(`Envíos en la AREDL: ${submissions.length}. ${counts.map(([label, count]) => `${label}: ${count}`).join(" · ")}`);
  }

  return <>
    <button onClick={importLevels} disabled={importing || !lists.aredl.length}>Importar de la AREDL</button>
    <SubmissionsDialog
      userId={user.id} entries={entries} lists={lists} records={records} complete={recordsComplete} disabled={importing}
      onLoad={showSubmissions} onAdd={addRecords}
    />
  </>;
}
