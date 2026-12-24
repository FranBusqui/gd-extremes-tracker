import { useState } from "react";
import type { Session } from "../../account/application/ports";
import { AccountBar } from "../../account/presentation/AccountBar";
import { Backup } from "../../backup/presentation/Backup";
import { useGoals } from "../../goals/presentation/GoalsContext";
import { useLists } from "../../levels/presentation/useLists";
import { AddForm } from "../../list/presentation/AddForm";
import { EntriesTable } from "../../list/presentation/EntriesTable";
import { ProblemAlert } from "../../list/presentation/ProblemAlert";
import { useEntries, useTracker } from "../../list/presentation/TrackerContext";
import { useRecords } from "../../records/presentation/useRecords";

interface Props {
  session: Session;
  /** Aviso del arranque, si algo no salió bien. */
  notice: string;
}

/** La página principal: junta la cuenta, la lista y la copia de seguridad. */
export function HomePage({ session, notice }: Props) {
  const tracker = useTracker();
  const entries = useEntries();
  const goals = useGoals();
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);
  const { records, complete, setSubmissions } = useRecords(session.user?.id, lists);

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
          <p id="count">
            {entries.length} {entries.length === 1 ? "completado" : "completados"}
            {entries.length > 0 && <> · <a href="?estadisticas">Ver estadísticas</a> · <a href="?ordenar">Ordenar</a> · <a href="?calidad">Calidad</a></>}
            {" · "}<a href="?pendientes">Pendientes{goals.length > 0 && ` (${goals.length})`}</a>
          </p>
        </div>
        <Backup entries={entries} />
      </header>
      <AccountBar session={session} lists={lists} setStatus={setStatus} records={records ?? null} recordsComplete={complete} onSubmissions={setSubmissions} />
      {notice && <p className="alert">{notice}</p>}
      <ProblemAlert />
      <AddForm lists={lists} onDate={recordPositionThen} />
      <p id="status" role="status">{status}</p>
      <EntriesTable entries={entries} lists={lists} onDate={recordPositionThen} records={records} recordsComplete={complete} />
    </main>
  );
}
