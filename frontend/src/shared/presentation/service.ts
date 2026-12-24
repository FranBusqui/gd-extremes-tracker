import { createContext, useContext } from "react";

/** Cada bloque publica así lo que sabe hacer: main.tsx lo conecta y las pantallas lo piden con el hook. */
export function createService<T>() {
  const Context = createContext<T | null>(null);
  function useService() {
    const service = useContext(Context);
    if (!service) throw new Error("Falta conectar un bloque en main.tsx");
    return service;
  }
  return [Context, useService] as const;
}
