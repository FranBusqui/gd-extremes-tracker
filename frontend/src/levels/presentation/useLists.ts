import { useEffect, useState } from "react";
import { REFRESH_MS } from "../application/levels";
import type { Lists } from "../domain/levels";
import { useLevels } from "./LevelsContext";

/** Carga las dos listas y las actualiza mientras la página siga abierta. status es el aviso que se muestra arriba; loading, si todavía no hay nada que mostrar. */
export function useLists() {
  const levels = useLevels();
  const [lists, setLists] = useState<Lists>(levels.last);
  const [loading, setLoading] = useState(!lists.aredl.length);
  const [status, setStatus] = useState(lists.aredl.length ? "" : "Cargando las listas…");

  useEffect(() => {
    async function load() {
      const { aredl, pointercrate } = await levels.loadLists();
      // Si una falla, siguen los últimos datos que llegaron.
      setLists(last => ({ aredl: aredl ?? last.aredl, pointercrate: pointercrate ?? last.pointercrate }));
      setLoading(false);
      const failed = [!aredl && "la AREDL", !pointercrate && "Pointercrate"].filter(Boolean);
      setStatus(failed.length
        ? `No pude actualizar ${failed.join(" ni ")}. Tu lista está a salvo; vuelvo a intentar en 15 minutos.`
        : "");
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [levels]);

  return { lists, loading, status, setStatus };
}
