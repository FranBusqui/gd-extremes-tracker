import { useRef, type ChangeEvent } from "react";
import type { Entry } from "../../list/domain/entries";
import { useTracker } from "../../list/presentation/TrackerContext";
import { ask, tell } from "../../shared/presentation/dialogs";
import { parseBackup } from "../application/backup";
import { downloadBackup } from "./downloadBackup";

export function Backup({ entries }: { entries: Entry[] }) {
  const tracker = useTracker();
  const file = useRef<HTMLInputElement>(null);

  async function load(ev: ChangeEvent<HTMLInputElement>) {
    const input = ev.target;
    const chosen = input.files?.[0];
    if (!chosen) return;
    try {
      const next = parseBackup(await chosen.text());
      const current = tracker.goals().length;
      const replaced = `${entries.length} niveles por los ${next.entries.length} de la copia` +
        (next.goals ? `, y tus ${current} pendientes por los ${next.goals.length} de la copia` : "");
      if ((entries.length || current) && !await ask("¿Cargar esta copia?", "Reemplazar", `Esto reemplaza tus ${replaced}. No se puede deshacer.`, true)) return;
      tracker.save(next.entries, next.goals);
    } catch (err) {
      tell("No pude cargar la copia", (err as Error).message);
    } finally {
      input.value = "";
    }
  }

  return (
    <div className="actions">
      <button onClick={() => downloadBackup(entries, tracker.goals())}>Guardar copia</button>
      <button onClick={() => file.current?.click()}>Cargar copia</button>
      <input ref={file} type="file" accept=".json" hidden onChange={load} />
    </div>
  );
}
