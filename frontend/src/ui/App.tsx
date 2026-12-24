import { useState } from "react";
import type { SaveProblem, Session } from "../application/ports";
import { AccountBar } from "./components/AccountBar";
import { AddForm } from "./components/AddForm";
import { Backup } from "./components/Backup";
import { EntriesTable } from "./components/EntriesTable";
import { useEntries, useProblem, useTracker } from "./TrackerContext";
import { useLists } from "./useLists";
import { useRecords } from "./useRecords";

const PROBLEMS: Record<SaveProblem, string> = {
  offline: "No pude guardar los últimos cambios. Sigo intentando; no cierres la página.",
  conflict: "Tu lista cambió en otro dispositivo y cargué esa versión. Revisa si falta tu último cambio.",
  expired: "Tu sesión venció y los últimos cambios no se guardaron. Usa «Guardar copia» y vuelve a entrar.",
  rejected: "El servidor no aceptó los últimos cambios. Usa «Guardar copia» y recarga la página.",
};

interface Props {
  session: Session;
  /** Aviso del arranque, si algo no salió bien. */
  notice: string;
}

export function App({ session, notice }: Props) {
  const tracker = useTracker();
  const entries = useEntries();
  const problem = useProblem();
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);
  const { records, complete, setSubmissions } = useRecords(session.user, lists);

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
            {entries.length > 0 && <> · <a href="?estadisticas">Ver estadísticas</a></>}
          </p>
        </div>
        <Backup entries={entries} />
      </header>
      <AccountBar session={session} lists={lists} setStatus={setStatus} records={records ?? null} recordsComplete={complete} onSubmissions={setSubmissions} />
      {notice && <p className="alert">{notice}</p>}
      <p className="alert" role="alert">{problem && PROBLEMS[problem]}</p>
      <AddForm lists={lists} onDate={recordPositionThen} />
      <p id="status" role="status">{status}</p>
      <EntriesTable entries={entries} lists={lists} onDate={recordPositionThen} records={records} recordsComplete={complete} />
    </main>
  );
}
