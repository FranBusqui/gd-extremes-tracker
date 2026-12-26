import type { Session } from "../../account/application/ports";
import { ImportActions } from "../../account/presentation/ImportActions";
import { Backup } from "../../backup/presentation/Backup";
import { useLists } from "../../levels/presentation/useLists";
import { AddForm } from "../../list/presentation/AddForm";
import { EntriesTable } from "../../list/presentation/EntriesTable";
import { ProblemAlert } from "../../list/presentation/ProblemAlert";
import { useEntries, useTracker } from "../../list/presentation/TrackerContext";
import { RecordsNote } from "../../records/presentation/RecordsNote";
import { useRecords } from "../../records/presentation/useRecords";

interface Props {
  session: Session;
  /** Aviso del arranque, si algo no salió bien. */
  notice: string;
}

/** La página principal: junta la lista, las importaciones y la copia de seguridad. */
export function HomePage({ session: { user, loginAvailable }, notice }: Props) {
  const tracker = useTracker();
  const entries = useEntries();
  const { lists, status, setStatus } = useLists();
  const { records, checkedAt, setSaved } = useRecords(user?.id, lists);

  async function recordPositionThen(name: string, date: string) {
    const result = await tracker.recordPositionThen(name, date, lists);
    const byHand = 'Puedes escribirlo a mano en "Al completarlo".';
    if (result === "recorded") setStatus("");
    if (result === "too-early") setStatus(`Antes del 16/8/2022 la AREDL no existía: si ${name} está en la lista, su puesto se muestra estimado, con ≈. ${byHand}`);
    if (result === "unranked") setStatus(`La AREDL no tiene un puesto de ${name} para esa fecha. ${byHand}`);
    if (result === "unavailable") setStatus(`No pude consultar el historial de ${name}. ${byHand}`);
  }

  return (
    <main>
      <header>
        <div>
          <h1>Mis extreme demons</h1>
          <p>
            {entries.length} {entries.length === 1 ? "completado" : "completados"}
          </p>
          {!user && loginAvailable && <p>Entra con Discord para guardar tu lista en tu cuenta e importar tus niveles de la AREDL.</p>}
        </div>
        <div className="actions">
          {user && <ImportActions lists={lists} setStatus={setStatus} records={records ?? null} recordsComplete={checkedAt !== null} onSubmissions={setSaved} />}
          <Backup entries={entries} />
        </div>
      </header>
      {notice && <p className="alert">{notice}</p>}
      <ProblemAlert />
      <AddForm lists={lists} onDate={recordPositionThen} />
      <p id="status" role="status">{status}</p>
      {user && entries.length > 0 && <RecordsNote checkedAt={records ? checkedAt : undefined} />}
      <EntriesTable entries={entries} lists={lists} onDate={recordPositionThen} records={records} recordsComplete={checkedAt !== null} />
    </main>
  );
}
