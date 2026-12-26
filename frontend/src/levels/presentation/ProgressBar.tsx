import type { CSSProperties } from "react";

interface Props {
  /** El worst fail si está completado; si no, hasta dónde llegó. null: no se anotó. */
  percent: number | null;
  completed?: boolean;
}

/**
 * La barra que el juego muestra arriba de la pantalla, con el color del tier de su fila (--tier).
 * En un nivel completado, la marca es el worst fail, y lo claro, lo que cruzó una sola vez: al completarlo.
 */
export function ProgressBar({ percent, completed = false }: Props) {
  const shown = percent?.toLocaleString("es");
  const label = completed
    ? shown === undefined ? "Completado, sin worst fail anotado" : `Completado. Worst fail: ${shown} %`
    : `Progreso: ${shown ?? 0} %`;
  return (
    <div className="progress" role="img" aria-label={label} title={label} style={{ "--at": percent ?? (completed ? 100 : 0) } as CSSProperties}>
      <span className="reached" />
      {completed && percent !== null && <><span className="once" /><span className="mark" /><b>{shown} %</b></>}
    </div>
  );
}
