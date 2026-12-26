import { use } from "react";
import { GoalsTable } from "../../goals/presentation/GoalsTable";
import { useLists } from "../../levels/presentation/useLists";
import { EntriesTable } from "../../list/presentation/EntriesTable";
import { OrderList } from "../../list/presentation/OrderList";
import { QualityTable } from "../../quality/presentation/QualityTable";
import { RecordsNote } from "../../records/presentation/RecordsNote";
import { useProfileRecords } from "../../records/presentation/useRecords";
import { average } from "../../stats/domain/stats";
import { Stats } from "../../stats/presentation/Stats";
import type { Profile } from "../application/ports";
import { Highlights } from "./Highlights";

/** Cada vista por su nombre en la dirección: ?perfil=<id>&calidad. La lista no lleva nombre. */
const VIEWS = { "": "Lista", dificultad: "Dificultad", estadisticas: "Estadísticas", calidad: "Calidad", pendientes: "Pendientes" };

/** "59 extremes completados, 120.000 intentos, enjoyment promedio de 74". Lo que no se anotó no aparece. */
function describe({ entries }: Profile) {
  const attempts = entries.reduce((sum, e) => sum + (e.attempts ?? 0), 0);
  const enjoyment = average(entries.map(e => e.enjoyment));
  return [
    `${entries.length} ${entries.length === 1 ? "extreme completado" : "extremes completados"}`,
    attempts > 0 && `${attempts.toLocaleString("es")} intentos`,
    enjoyment !== null && `enjoyment promedio de ${enjoyment.toLocaleString("es", { maximumFractionDigits: 1 })}`,
  ].filter(Boolean).join(", ");
}

interface Props {
  id: string;
  query: URLSearchParams;
  /** null: no existe. undefined: no se pudo cargar. */
  loading: Promise<Profile | null | undefined>;
}

export function ProfilePage({ id, query, loading }: Props) {
  const view = Object.keys(VIEWS).find(name => query.has(name)) ?? "";
  const profile = use(loading);
  const { lists, loading: listsLoading, status } = useLists();
  const submissions = profile?.submissions ?? null;
  const records = useProfileRecords(id, submissions, lists);

  return (
    <main>
      {!profile && <p role="status">
        {profile === null ? "Este perfil no existe." : "No pude cargar el perfil. Recarga la página para reintentar."}
      </p>}
      {profile && <>
        <header className="profile">
          {profile.avatarUrl && <img className="avatar" src={profile.avatarUrl} alt="" />}
          <div>
            <h1>{profile.name}</h1>
            <p>{describe(profile)}</p>
          </div>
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
          {listsLoading && profile.entries.length > 0 ? <div className="highlights" /> : <Highlights profile={profile} lists={lists} />}
          {profile.entries.length > 0 && <RecordsNote checkedAt={records ? submissions?.updatedAt ?? null : undefined} readOnly />}
          <EntriesTable entries={profile.entries} lists={lists} readOnly records={records} recordsComplete={submissions !== null} />
        </>}
      </>}
    </main>
  );
}
