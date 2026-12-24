import { useEffect, useState } from "react";
import { GoalsTable } from "../../goals/presentation/GoalsTable";
import { useLists } from "../../levels/presentation/useLists";
import { EntriesTable } from "../../list/presentation/EntriesTable";
import { QualityTable } from "../../quality/presentation/QualityTable";
import { Stats, Summary } from "../../stats/presentation/Stats";
import type { Profile } from "../application/ports";
import { useProfiles } from "./ProfilesContext";

/** Cada vista por su nombre en la dirección: ?perfil=<id>&calidad. La lista no lleva nombre. */
const VIEWS = { "": "Lista", estadisticas: "Estadísticas", calidad: "Calidad", pendientes: "Pendientes" };

export function ProfilePage({ id, query }: { id: string; query: URLSearchParams }) {
  const view = Object.keys(VIEWS).find(name => query.has(name)) ?? "";
  const profiles = useProfiles();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("Cargando el perfil…");
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);

  useEffect(() => {
    profiles.profile(id).then(
      found => {
        setProfile(found);
        setMessage(found ? "" : "Este perfil no existe o es privado.");
      },
      () => setMessage("No pude cargar el perfil. Recarga la página para reintentar."),
    );
  }, [profiles, id]);

  return (
    <main className={view === "calidad" || view === "pendientes" ? "narrow" : undefined}>
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      {message && <p role="status">{message}</p>}
      {profile && <>
        <header className="profile">
          {profile.avatarUrl && <img className="avatar" src={profile.avatarUrl} alt="" />}
          <h1>{profile.name}</h1>
        </header>
        <nav className="views" aria-label="Partes del perfil">
          {Object.entries(VIEWS).map(([name, label]) => (
            <a key={name} href={`?perfil=${id}${name && `&${name}`}`} aria-current={name === view ? "page" : undefined}>
              {label}{name === "pendientes" && profile.goals.length > 0 && ` (${profile.goals.length})`}
            </a>
          ))}
        </nav>
        <p id="status" role="status">{status}</p>
        {view === "estadisticas" && <Stats entries={profile.entries} lists={lists} />}
        {view === "calidad" && <QualityTable entries={profile.entries} lists={lists} readOnly />}
        {view === "pendientes" && <GoalsTable goals={profile.goals} lists={lists} readOnly />}
        {view === "" && <>
          <Summary entries={profile.entries} lists={lists} />
          <EntriesTable entries={profile.entries} lists={lists} readOnly />
        </>}
      </>}
    </main>
  );
}
