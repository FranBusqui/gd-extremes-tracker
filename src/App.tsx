import { useState } from "react";
import { AddForm } from "./components/AddForm";
import { Backup } from "./components/Backup";
import { EntriesTable } from "./components/EntriesTable";
import { fetchHistory } from "./lib/api";
import { findLevel, positionAt } from "./lib/entries";
import { getEntries, patchEntry, useEntries } from "./lib/store";
import { useLists } from "./lib/useLists";

export function App() {
  const entries = useEntries();
  const [status, setStatus] = useState("Cargando las listas…");
  const { aredl, pointercrate } = useLists(setStatus);

  /** Busca en el historial de la AREDL el puesto que tenía el nivel en la fecha elegida. */
  async function fillTopThen(name: string, date: string) {
    const current = () => getEntries().find(e => e.name === name);
    let topThen: number | null = null, problem = "";
    try {
      const level = findLevel(aredl, current()!);
      if (level) topThen = positionAt(await fetchHistory(level.id), date);
      if (topThen === null) problem = `La AREDL no tiene un puesto de ${name} para esa fecha.`;
    } catch {
      problem = `No pude consultar el historial de ${name}.`;
    }
    if (current()?.date !== date) return; // se quitó o cambió de fecha mientras tanto
    patchEntry(name, { topThen });
    setStatus(problem && `${problem} Puedes escribirlo a mano en "Al completarlo".`);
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
      <AddForm entries={entries} aredl={aredl} pointercrate={pointercrate} onDate={fillTopThen} />
      <p id="status" role="status">{status}</p>
      <EntriesTable entries={entries} aredl={aredl} pointercrate={pointercrate} onDate={fillTopThen} />
    </main>
  );
}
