import { useRef, useState, type FormEvent } from "react";
import type { Level, Lists } from "../../levels/domain/levels";
import { missingLevels, undatedLevels, type Records, type Submission } from "../domain/records";
import { RecordBadge } from "./RecordBadge";
import { useRecordSource } from "./RecordsContext";

interface Props {
  /** La lista del usuario. */
  entries: Parameters<typeof missingLevels>[0];
  lists: Lists;
  records: Records | null;
  /** true: ya se cargaron los envíos con una clave. */
  complete: boolean;
  disabled: boolean;
  onLoad: (submissions: Submission[]) => void;
  onAdd: (levels: Level[]) => void;
}

/** Los envíos que no están en la lista, para elegir cuáles agregar. */
function MissingForm({ missing, undated, records, onAdd, onRefresh, onClose }: {
  missing: Level[]; undated: Level[]; records: Records; onAdd: Props["onAdd"]; onRefresh: () => void; onClose: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const mark = (checked: boolean) =>
    form.current!.querySelectorAll<HTMLInputElement>("[name=level]").forEach(box => { box.checked = checked; });

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const ids = new Set(new FormData(ev.currentTarget).getAll("level"));
    if (ids.size) onAdd(missing.filter(l => ids.has(l.id)));
    onClose();
  }

  return (
    <form ref={form} onSubmit={submit}>
      {missing.length ? <>
        <p>Niveles que enviaste y no están en tu lista: {missing.length}. Marca los que quieras agregar.</p>
        <div className="actions">
          <button type="button" className="cancel" onClick={() => mark(true)}>Marcar todos</button>
          <button type="button" className="cancel" onClick={() => mark(false)}>Desmarcar todos</button>
        </div>
        <ul className="missing">
          {missing.map(level => {
            const record = records.get(level.id)!;
            return (
              <li key={level.id}>
                <label>
                  <input type="checkbox" name="level" value={level.id} defaultChecked={record.status !== "denied"} />
                  <span>{level.name}</span>
                  <RecordBadge record={record} complete />
                </label>
              </li>
            );
          })}
        </ul>
      </> : <p>Todos los niveles que enviaste ya están en tu lista.</p>}
      {undated.length > 0 && <div>
        <p>Niveles de tu lista sin fecha: {undated.length}. Puedes completarla con la que tiene la AREDL.</p>
        <button type="button" className="cancel" onClick={() => {
          onAdd(undated);
          onClose();
        }}>Completar fechas</button>
      </div>}
      <div className="actions">
        <button type="button" className="cancel" onClick={onClose}>Cerrar</button>
        <button type="button" className="cancel" onClick={onRefresh}>Actualizar estados</button>
        {missing.length > 0 && <button>Agregar los marcados</button>}
      </div>
    </form>
  );
}

/** La AREDL solo le muestra los envíos pendientes y rechazados a su dueño: hace falta una clave suya. */
export function SubmissionsDialog({ entries, lists, records, complete, disabled, onLoad, onAdd }: Props) {
  const source = useRecordSource();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [askKey, setAskKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const key = (new FormData(ev.currentTarget).get("key") as string).trim();
    setLoading(true);
    setProblem("");
    try {
      const submissions = await source.fetchSubmissions(key);
      if (submissions) {
        onLoad(submissions);
        setAskKey(false);
      } else {
        setProblem("La AREDL no aceptó la clave. Revisa que esté completa y que no haya vencido.");
      }
    } catch {
      setProblem("No pude traer tus envíos de la AREDL. Inténtalo de nuevo en unos minutos.");
    } finally {
      setLoading(false);
    }
  }

  return <>
    <button disabled={disabled} onClick={() => {
      setAskKey(!complete);
      setOpen(true);
      dialog.current!.showModal();
    }}>Ver mis envíos</button>
    <dialog ref={dialog} aria-labelledby="submissions-title" onClose={() => {
      setOpen(false); // al desmontarse, el formulario olvida la clave
      setProblem("");
    }}>
      <h2 id="submissions-title">Ver mis envíos de la AREDL</h2>
      {open && !askKey && (records
        ? <MissingForm
            missing={missingLevels(entries, records, lists.aredl)} undated={undatedLevels(entries, records, lists.aredl)}
            records={records}
            onAdd={onAdd} onRefresh={() => setAskKey(true)} onClose={() => dialog.current!.close()}
          />
        : <p>Esperando los datos de la AREDL…</p>)}
      {open && askKey && <>
        <p>Los récords aprobados son públicos, pero los pendientes y rechazados la AREDL solo te los muestra a ti. Para verlos aquí y elegir cuáles agregar a tu lista:</p>
      <ol>
        <li>Entra en <a href="https://aredl.net" target="_blank" rel="noreferrer">aredl.net</a> y crea una API key en los ajustes de tu cuenta, con la duración más corta que te deje.</li>
        <li>Pégala aquí abajo.</li>
      </ol>
      <p>Esa clave da acceso a tu cuenta de la AREDL. Se usa una sola vez, desde este navegador: no se guarda ni pasa por nuestro servidor. Por eso los estados no se actualizan solos: para ponerlos al día, repite estos pasos.</p>
      <p>Los estados se guardan en tu cuenta y se ven en tu perfil, también los rechazados y lo que respondió el revisor.</p>
      <form onSubmit={submit}>
        <label>API key <input name="key" type="password" autoComplete="off" required /></label>
        {problem && <p className="alert" role="alert">{problem}</p>}
        <div className="actions">
          <button type="button" className="cancel" onClick={() => dialog.current!.close()}>Cancelar</button>
          <button disabled={loading}>{loading ? "Buscando…" : "Ver mis envíos"}</button>
        </div>
      </form>
      </>}
    </dialog>
  </>;
}
