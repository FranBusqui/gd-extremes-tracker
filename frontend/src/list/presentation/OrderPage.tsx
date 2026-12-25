import { useLists } from "../../levels/presentation/useLists";
import { OrderList } from "./OrderList";
import { ProblemAlert } from "./ProblemAlert";
import { useEntries } from "./TrackerContext";

/** La opinión propia sobre la dificultad. Cada cambio se guarda solo. */
export function OrderPage({ notice }: { notice: string }) {
  const entries = useEntries();
  const { lists, status } = useLists();

  return (
    <main className="narrow">
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      <header>
        <div>
          <h1>Mi dificultad</h1>
          <p>Tu opinión: del más difícil al más fácil para ti, aunque la AREDL diga otra cosa. Arrastra un nivel, usa las flechas o escribe su puesto. Se guarda solo y se ve en tu perfil si es público.</p>
        </div>
      </header>
      {notice && <p className="alert">{notice}</p>}
      <ProblemAlert />
      <p id="status" role="status">{status}</p>
      <OrderList entries={entries} lists={lists} />
    </main>
  );
}
