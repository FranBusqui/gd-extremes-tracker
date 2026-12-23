import { useRef, type ChangeEvent } from "react";
import { parseBackup } from "../../application/backup";
import type { Entry } from "../../domain/entries";
import { downloadBackup } from "../downloadBackup";
import { useTracker } from "../TrackerContext";

export function Backup({ entries }: { entries: Entry[] }) {
  const tracker = useTracker();
  const file = useRef<HTMLInputElement>(null);

  async function load(ev: ChangeEvent<HTMLInputElement>) {
    const input = ev.target;
    const chosen = input.files?.[0];
    if (!chosen) return;
    try {
      const next = parseBackup(await chosen.text());
      if (entries.length && !confirm(`Esto reemplaza tus ${entries.length} niveles por los ${next.length} de la copia. ¿Continuar?`)) return;
      tracker.replaceEntries(next);
    } catch (err) {
      alert(`No pude cargar la copia: ${(err as Error).message}`);
    } finally {
      input.value = "";
    }
  }

  return (
    <div className="actions">
      <button onClick={() => downloadBackup(entries)}>Guardar copia</button>
      <button onClick={() => file.current?.click()}>Cargar copia</button>
      <input ref={file} type="file" accept=".json" hidden onChange={load} />
    </div>
  );
}
