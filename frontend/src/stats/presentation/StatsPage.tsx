import { useState } from "react";
import { useLists } from "../../levels/presentation/useLists";
import { useEntries } from "../../list/presentation/TrackerContext";
import { Stats } from "./Stats";

/** Las estadísticas de la lista propia. Las de un perfil las muestra ProfilePage. */
export function StatsPage({ notice }: { notice: string }) {
  const entries = useEntries();
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);
  return (
    <main>
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      <header><h1>Mis estadísticas</h1></header>
      {notice && <p className="alert">{notice}</p>}
      <p id="status" role="status">{status}</p>
      {entries.length ? <Stats entries={entries} lists={lists} /> : <p>Todavía no hay niveles en tu lista.</p>}
    </main>
  );
}
