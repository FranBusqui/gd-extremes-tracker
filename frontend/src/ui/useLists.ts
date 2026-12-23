import { useEffect, useState } from "react";
import type { Lists } from "../domain/entries";
import { useTracker } from "./TrackerContext";

const REFRESH_MS = 15 * 60 * 1000; // lo que la AREDL guarda en caché su respuesta

/** Carga las dos listas y las actualiza mientras la página siga abierta. */
export function useLists(setStatus: (text: string) => void) {
  const tracker = useTracker();
  const [lists, setLists] = useState<Lists>({ aredl: [], pointercrate: [] });

  useEffect(() => {
    async function load() {
      const { aredl, pointercrate } = await tracker.loadLists();
      // Si una falla, siguen los últimos datos que llegaron.
      setLists(last => ({ aredl: aredl ?? last.aredl, pointercrate: pointercrate ?? last.pointercrate }));
      const failed = [!aredl && "la AREDL", !pointercrate && "Pointercrate"].filter(Boolean);
      setStatus(failed.length
        ? `No pude actualizar ${failed.join(" ni ")}. Tu lista está a salvo; vuelvo a intentar en 15 minutos.`
        : "");
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [tracker, setStatus]);

  return lists;
}
