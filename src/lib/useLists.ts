import { useEffect, useState } from "react";
import { fetchAredl, fetchPointercrate } from "./api";
import type { Level } from "./entries";

const REFRESH_MS = 15 * 60 * 1000; // lo que la AREDL guarda en caché su respuesta

/** Carga las dos listas y las actualiza mientras la página siga abierta. */
export function useLists(setStatus: (text: string) => void) {
  const [aredl, setAredl] = useState<Level[]>([]);
  const [pointercrate, setPointercrate] = useState<Level[]>([]);

  useEffect(() => {
    async function load() {
      const [a, p] = await Promise.allSettled([fetchAredl(), fetchPointercrate()]);
      // Si una falla, siguen los últimos datos que llegaron.
      if (a.status === "fulfilled") setAredl(a.value);
      if (p.status === "fulfilled") setPointercrate(p.value);
      const failed = [a.status === "rejected" && "la AREDL", p.status === "rejected" && "Pointercrate"].filter(Boolean);
      setStatus(failed.length
        ? `No pude actualizar ${failed.join(" ni ")}. Tu lista está a salvo; vuelvo a intentar en 15 minutos.`
        : "");
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [setStatus]);

  return { aredl, pointercrate };
}
