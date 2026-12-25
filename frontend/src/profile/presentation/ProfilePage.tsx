import { use } from "react";
import { GoalsTable } from "../../goals/presentation/GoalsTable";
import { useLists } from "../../levels/presentation/useLists";
import { EntriesTable } from "../../list/presentation/EntriesTable";
import { OrderList } from "../../list/presentation/OrderList";
import { QualityTable } from "../../quality/presentation/QualityTable";
import { Stats, Summary } from "../../stats/presentation/Stats";
import type { Profile } from "../application/ports";

/** Cada vista por su nombre en la dirección: ?perfil=<id>&calidad. La lista no lleva nombre. */
const VIEWS = { "": "Lista", dificultad: "Dificultad", estadisticas: "Estadísticas", calidad: "Calidad", pendientes: "Pendientes" };

interface Props {
  id: string;
  query: URLSearchParams;
  /** null: no existe o es privado. undefined: no se pudo cargar. */
  loading: Promise<Profile | null | undefined>;
}

export function ProfilePage({ id, query, loading }: Props) {
  const view = Object.keys(VIEWS).find(name => query.has(name)) ?? "";
  const profile = use(loading);
  const { lists, status } = useLists();

  return (
    <main className={["dificultad", "calidad", "pendientes"].includes(view) ? "narrow" : undefined}>
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      {!profile && <p role="status">
        {profile === null ? "Este perfil no existe o es privado." : "No pude cargar el perfil. Recarga la página para reintentar."}
      </p>}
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
        {view === "dificultad" && <OrderList entries={profile.entries} lists={lists} readOnly />}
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
