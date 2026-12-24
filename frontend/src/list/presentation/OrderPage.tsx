import { useEffect, useRef, useState } from "react";
import { findLevel } from "../../levels/domain/levels";
import { TierBadge } from "../../levels/presentation/TierBadge";
import { tierStyle } from "../../levels/presentation/tiers";
import { useLists } from "../../levels/presentation/useLists";
import { CellInput } from "../../shared/presentation/CellInput";
import { ProblemAlert } from "./ProblemAlert";
import { useEntries, useTracker } from "./TrackerContext";

/** Para acomodar la lista propia. Cada cambio se guarda solo. */
export function OrderPage({ notice }: { notice: string }) {
  const tracker = useTracker();
  const entries = useEntries();
  const [status, setStatus] = useState("Cargando las listas…");
  const { aredl } = useLists(setStatus);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const landing = useRef<number | null>(null);

  function move(from: number, to: number) {
    landing.current = to;
    tracker.moveEntry(from, to);
  }

  // Si el nivel saltó lejos, la página lo sigue.
  useEffect(() => {
    if (landing.current !== null) list.current?.children[landing.current]?.scrollIntoView({ block: "nearest" });
    landing.current = null;
  }, [entries]);

  function endDrag() {
    setDragged(null);
    setOver(null);
  }

  function dropClass(index: number) {
    if (dragged === null || over !== index) return undefined;
    return index > dragged ? "drop below" : "drop";
  }

  return (
    <main className="narrow">
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      <header>
        <div>
          <h1>Ordenar mi lista</h1>
          <p>Del más difícil al más fácil, a tu criterio. Arrastra un nivel, usa las flechas o escribe su puesto. Se guarda solo.</p>
        </div>
      </header>
      {notice && <p className="alert">{notice}</p>}
      <ProblemAlert />
      <p id="status" role="status">{status}</p>
      {!entries.length && <p>Todavía no hay niveles en tu lista.</p>}
      <ol className="order" ref={list} onDragEnd={endDrag}>
        {entries.map((entry, index) => {
          const { name } = entry;
          const level = findLevel(aredl, entry);
          return (
            <li
              key={name}
              className={dropClass(index)}
              style={tierStyle(level?.tier)}
              onDragOver={ev => {
                if (dragged === null) return;
                ev.preventDefault();
                setOver(index);
              }}
              onDrop={ev => {
                if (dragged === null) return;
                ev.preventDefault();
                move(dragged, index);
                endDrag();
              }}
            >
              <CellInput
                className="rank" type="number" min={1} max={entries.length} required
                aria-label={`Puesto de ${name} en tu top`} value={index + 1}
                onCommit={value => move(index, Number(value) - 1)}
              />
              <div
                className="grab" draggable
                onDragStart={ev => {
                  ev.dataTransfer.setData("text/plain", name);
                  ev.dataTransfer.setDragImage(ev.currentTarget.parentElement!, 0, 0);
                  setDragged(index);
                }}
              >
                <span aria-hidden="true">⠿</span>
                <span className="title">{name}</span>
                <TierBadge tier={level?.tier} />
                <span className="none" title="Puesto en la AREDL">{level ? (level.legacy ? "Legacy" : `#${level.position}`) : "—"}</span>
              </div>
              <button aria-label={`Subir ${name}`} disabled={index === 0} onClick={() => move(index, index - 1)}>↑</button>
              <button aria-label={`Bajar ${name}`} disabled={index === entries.length - 1} onClick={() => move(index, index + 1)}>↓</button>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
