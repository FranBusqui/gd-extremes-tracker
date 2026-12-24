import { useRef, useState } from "react";
import { downloadBackup } from "../../backup/presentation/downloadBackup";
import { useEntries, useTracker } from "../../list/presentation/TrackerContext";
import { useAccount } from "./AccountContext";

export function DeleteAccount() {
  const account = useAccount();
  const tracker = useTracker();
  const entries = useEntries();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"idle" | "deleting" | "failed">("idle");

  async function remove() {
    setState("deleting");
    try {
      await account.deleteAccount();
      location.reload();
    } catch {
      setState("failed");
    }
  }

  return <>
    <button onClick={() => dialog.current!.showModal()}>Eliminar cuenta</button>
    <dialog ref={dialog} aria-labelledby="delete-title" onClose={() => setState("idle")}>
      <h2 id="delete-title">¿Eliminar tu cuenta?</h2>
      <p>Se borran para siempre tu lista ({entries.length} {entries.length === 1 ? "nivel" : "niveles"}), tus pendientes, tu perfil y tus sesiones en todos los dispositivos. No se puede deshacer.</p>
      <p>Tus cuentas de Discord y de la AREDL no cambian.</p>
      {state === "failed" && <p className="alert" role="alert">No pude eliminar la cuenta. Inténtalo de nuevo.</p>}
      <div className="actions">
        <button autoFocus onClick={() => dialog.current!.close()}>Cancelar</button>
        <button onClick={() => downloadBackup(entries, tracker.goals())}>Guardar copia</button>
        <button className="danger" disabled={state === "deleting"} onClick={remove}>Eliminar para siempre</button>
      </div>
    </dialog>
  </>;
}
