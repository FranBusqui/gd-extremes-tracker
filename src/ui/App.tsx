import { useState } from "react";
import { AddForm } from "./components/AddForm";
import { Backup } from "./components/Backup";
import { EntriesTable } from "./components/EntriesTable";
import { useEntries, useTracker } from "./TrackerContext";
import { useLists } from "./useLists";

export function App() {
  const tracker = useTracker();
  const entries = useEntries();
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);

  async function recordPositionThen(name: string, date: string) {
    const result = await tracker.recordPositionThen(name, date, lists);
    const byHand = 'Puedes escribirlo a mano en "Al completarlo".';
    if (result === "recorded") setStatus("");
    if (result === "unranked") setStatus(`La AREDL no tiene un puesto de ${name} para esa fecha. ${byHand}`);
    if (result === "unavailable") setStatus(`No pude consultar el historial de ${name}. ${byHand}`);
  }

  return (
    <main>
      <header>
        <div>
          <h1>Mis extreme demons</h1>
          <p id="count">{entries.length} {entries.length === 1 ? "completado" : "completados"}</p>
        </div>
        <Backup entries={entries} />
      </header>
      <AddForm lists={lists} onDate={recordPositionThen} />
      <p id="status" role="status">{status}</p>
      <EntriesTable entries={entries} lists={lists} onDate={recordPositionThen} />
    </main>
  );
}
