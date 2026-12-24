import { useState } from "react";
import type { Session } from "../../application/ports";
import type { Lists } from "../../domain/entries";
import { useTracker } from "../TrackerContext";
import { DeleteAccount } from "./DeleteAccount";

interface Props {
  session: Session;
  lists: Lists;
  setStatus: (text: string) => void;
}

export function AccountBar({ session: { user, loginAvailable }, lists, setStatus }: Props) {
  const tracker = useTracker();
  const [importing, setImporting] = useState(false);
  const [isPublic, setIsPublic] = useState(user?.isPublic ?? false);

  if (!user) return loginAvailable && (
    <div className="account">
      <a className="login" href="/api/auth/discord">Entrar con Discord</a>
      <span>para guardar tu lista en tu cuenta e importar tus niveles de la AREDL.</span>
    </div>
  );

  async function importLevels() {
    setImporting(true);
    setStatus("Buscando tus niveles en la AREDL…");
    try {
      const imported = await tracker.importCompleted(lists, (done, total) =>
        setStatus(`Buscando en qué puesto estaba cada nivel: ${done} de ${total}…`));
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

  async function changePublic(next: boolean) {
    setIsPublic(next);
    try {
      await tracker.setPublic(next);
    } catch {
      setIsPublic(!next);
      setStatus("No pude cambiar la visibilidad de tu perfil.");
    }
  }

  async function logout() {
    try {
      await tracker.logout();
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
