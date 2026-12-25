import { useState } from "react";
import type { Level, Lists } from "../../levels/domain/levels";
import { useEntries, useTracker } from "../../list/presentation/TrackerContext";
import type { Records, RecordStatus, Submission } from "../../records/domain/records";
import { RECORD_LABELS } from "../../records/presentation/RecordBadge";
import { SubmissionsDialog } from "../../records/presentation/SubmissionsDialog";
import type { Session } from "../application/ports";
import { useAccount } from "./AccountContext";
import { DeleteAccount } from "./DeleteAccount";

interface Props {
  session: Session;
  lists: Lists;
  setStatus: (text: string) => void;
  records: Records | null;
  /** false: solo se conocen los récords aprobados. */
  recordsComplete: boolean;
  onSubmissions: (submissions: Submission[]) => void;
}

export function AccountBar({ session: { user, loginAvailable }, lists, setStatus, records, recordsComplete, onSubmissions }: Props) {
  const account = useAccount();
  const tracker = useTracker();
  const entries = useEntries();
  const [importing, setImporting] = useState(false);
  const [isPublic, setIsPublic] = useState(user?.isPublic ?? false);

  if (!user) return loginAvailable && (
    <div className="account">
      <a className="login" href="/api/auth/discord">Entrar con Discord</a>
      <span>para guardar tu lista en tu cuenta e importar tus niveles de la AREDL.</span>
    </div>
  );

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

  async function changePublic(next: boolean) {
    setIsPublic(next);
    try {
      await account.setPublic(next);
      user!.isPublic = next; // la sesión se lee una sola vez: al volver a esta página tiene que estar al día
    } catch {
      setIsPublic(!next);
      setStatus("No pude cambiar la visibilidad de tu perfil.");
    }
  }

  async function logout() {
    try {
      await account.logout();
      location.reload();
    } catch {
      setStatus("No pude cerrar la sesión.");
    }
  }

  return (
    <div className="account">
      {user.avatarUrl && <img className="avatar" src={user.avatarUrl} alt="" />}
      <strong>{user.name}</strong>
      <button onClick={importLevels} disabled={importing || !lists.aredl.length}>Importar de la AREDL</button>
      <SubmissionsDialog
        userId={user.id} entries={entries} lists={lists} records={records} complete={recordsComplete} disabled={importing}
        onLoad={showSubmissions} onAdd={addRecords}
      />
      <label>
        <input type="checkbox" checked={isPublic} onChange={ev => changePublic(ev.target.checked)} />
        Perfil público
      </label>
      {isPublic && <a href={`?perfil=${user.id}`}>Ver mi perfil</a>}
      <button onClick={logout}>Salir</button>
      <DeleteAccount />
    </div>
  );
}
