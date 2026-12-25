import { useEffect, useRef, useState } from "react";
import { findLevel, type Lists } from "../../levels/domain/levels";
import { TierBadge } from "../../levels/presentation/TierBadge";
import { tierStyle } from "../../levels/presentation/tiers";
import { CellInput } from "../../shared/presentation/CellInput";
import { opinions, type Entry } from "../domain/entries";
import { useTracker } from "./TrackerContext";

interface Props {
  entries: Entry[];
  lists: Lists;
  /** Para perfiles: muestra el orden sin poder cambiarlo. */
  readOnly?: boolean;
}

const describe = (places: number) => places !== 0 &&
  `${Math.abs(places)} ${Math.abs(places) === 1 ? "puesto" : "puestos"} más ${places > 0 ? "difícil" : "fácil"} que en la AREDL`;

/** Los niveles por dificultad según el jugador, y en qué se diferencia de la AREDL. */
export function OrderList({ entries, lists: { aredl }, readOnly = false }: Props) {
  const tracker = useTracker();
  const opinion = opinions(entries, aredl);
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

  if (!entries.length) return <p>Todavía no hay niveles{!readOnly && " en tu lista"}.</p>;
  return (
    <ol className="order" ref={list} onDragEnd={endDrag}>
      {entries.map((entry, index) => {
        const { name } = entry;
        const level = findLevel(aredl, entry);
        const difference = describe(opinion.get(name) ?? 0);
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
            {readOnly ? <span className="rank">{index + 1}</span> : <CellInput
              className="rank" type="number" min={1} max={entries.length} required
              aria-label={`Puesto de ${name} en tu top`} value={index + 1}
              onCommit={value => move(index, Number(value) - 1)}
            />}
            <div
              className="grab" draggable={!readOnly}
              onDragStart={ev => {
                ev.dataTransfer.setData("text/plain", name);
                ev.dataTransfer.setDragImage(ev.currentTarget.parentElement!, 0, 0);
                setDragged(index);
              }}
            >
              {!readOnly && <span aria-hidden="true">⠿</span>}
              <span className="title">{name}{difference && <small>{difference}</small>}</span>
              <TierBadge tier={level?.tier} />
              <span className="none" title="Puesto en la AREDL">{level ? (level.legacy ? "Legacy" : `#${level.position}`) : "—"}</span>
            </div>
            {!readOnly && <>
              <button aria-label={`Subir ${name}`} disabled={index === 0} onClick={() => move(index, index - 1)}>↑</button>
              <button aria-label={`Bajar ${name}`} disabled={index === entries.length - 1} onClick={() => move(index, index + 1)}>↓</button>
            </>}
          </li>
        );
      })}
    </ol>
  );
}
