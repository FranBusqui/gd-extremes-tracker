import { useState } from "react";
import { useLists } from "../../levels/presentation/useLists";
import { ProblemAlert } from "../../list/presentation/ProblemAlert";
import { useEntries } from "../../list/presentation/TrackerContext";
import { QualityTable } from "./QualityTable";

/** Los niveles completados, del que más le gustó al que menos. */
export function QualityPage({ notice }: { notice: string }) {
  const entries = useEntries();
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);

  return (
    <main className="narrow">
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      <header>
        <div>
          <h1>Ranking por calidad</h1>
          <p>Puntúa cada nivel de 0 a 100. Con los tres puntajes entra en el ranking. Se guarda solo y no cambia el orden de tu lista. Se ve en tu perfil si es público.</p>
        </div>
      </header>
      {notice && <p className="alert">{notice}</p>}
      <ProblemAlert />
      <p id="status" role="status">{status}</p>
      <QualityTable entries={entries} lists={lists} />
    </main>
  );
}
