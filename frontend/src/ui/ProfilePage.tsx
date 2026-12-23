import { useEffect, useState } from "react";
import type { Profile } from "../application/ports";
import { findLevel, type Entry, type Lists } from "../domain/entries";
import { EntriesTable } from "./components/EntriesTable";
import { useTracker } from "./TrackerContext";
import { useLists } from "./useLists";

function Stats({ entries, lists }: { entries: Entry[]; lists: Lists }) {
  const hardest = entries
    .map(e => findLevel(lists.aredl, e))
    .filter(l => l !== undefined && !l.legacy)
    .reduce((best, l) => (!best || l!.position < best.position ? l : best), undefined);
  const enjoyments = entries.map(e => e.enjoyment).filter(n => n !== null);
  const average = enjoyments.reduce((sum, n) => sum + n, 0) / enjoyments.length;
  const attempts = entries.reduce((sum, e) => sum + (e.attempts ?? 0), 0);
  return (
    <dl className="stats">
      <div><dt>Extremes completados</dt><dd>{entries.length}</dd></div>
      <div><dt>Más difícil según la AREDL</dt><dd>{hardest ? `${hardest.name} (#${hardest.position})` : "—"}</dd></div>
      <div><dt>Intentos en total</dt><dd>{attempts.toLocaleString("es")}</dd></div>
      <div><dt>Enjoyment promedio</dt><dd>{enjoyments.length ? average.toLocaleString("es", { maximumFractionDigits: 1 }) : "—"}</dd></div>
    </dl>
  );
}

export function ProfilePage({ id }: { id: string }) {
  const tracker = useTracker();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("Cargando el perfil…");
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);

  useEffect(() => {
    tracker.profile(id).then(
      found => {
        setProfile(found);
        setMessage(found ? "" : "Este perfil no existe o es privado.");
      },
      () => setMessage("No pude cargar el perfil. Recarga la página para reintentar."),
    );
  }, [tracker, id]);

  return (
    <main>
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      {message && <p role="status">{message}</p>}
      {profile && <>
        <header className="profile">
          {profile.avatarUrl && <img className="avatar" src={profile.avatarUrl} alt="" />}
          <h1>{profile.name}</h1>
        </header>
        <Stats entries={profile.entries} lists={lists} />
        <p id="status" role="status">{status}</p>
        <EntriesTable entries={profile.entries} lists={lists} readOnly />
      </>}
    </main>
  );
}
