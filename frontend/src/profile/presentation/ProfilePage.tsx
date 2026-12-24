import { useEffect, useState } from "react";
import { useLists } from "../../levels/presentation/useLists";
import { EntriesTable } from "../../list/presentation/EntriesTable";
import { Stats, Summary } from "../../stats/presentation/Stats";
import type { Profile } from "../application/ports";
import { useProfiles } from "./ProfilesContext";

export function ProfilePage({ id, stats }: { id: string; stats: boolean }) {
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
    <main>
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      {message && <p role="status">{message}</p>}
      {profile && <>
        <header className="profile">
          {profile.avatarUrl && <img className="avatar" src={profile.avatarUrl} alt="" />}
          <h1>{profile.name}</h1>
        </header>
        <a className="back" href={stats ? `?perfil=${id}` : `?perfil=${id}&estadisticas`}>{stats ? "Ver la lista" : "Ver estadísticas"}</a>
        <p id="status" role="status">{status}</p>
        {stats ? <Stats entries={profile.entries} lists={lists} /> : <>
          <Summary entries={profile.entries} lists={lists} />
          <EntriesTable entries={profile.entries} lists={lists} readOnly />
        </>}
      </>}
    </main>
  );
}
