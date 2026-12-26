import type { ReactNode } from "react";
import type { Session } from "../../account/application/ports";
import { AccountMenu } from "../../account/presentation/AccountMenu";
import { useGoals } from "../../goals/presentation/GoalsContext";

/** Cada página propia por su nombre en la dirección. La lista no lleva nombre. */
const PAGES = { "": "Mi lista", dificultad: "Mi dificultad", calidad: "Calidad", estadisticas: "Estadísticas", pendientes: "Pendientes" };

/** La franja fija de arriba. En un perfil ajeno lleva solo la vuelta a la lista: las secciones de ese perfil van en su página. */
export function MenuBar({ children }: { children: ReactNode }) {
  return (
    <div className="menu">
      <a className="brand" href={location.pathname}><img src="logo.webp" alt="Extreme Demons Tracker" /></a>
      {children}
    </div>
  );
}

export function Menu({ query, session }: { query: URLSearchParams; session: Session }) {
  const goals = useGoals();
  const page = Object.keys(PAGES).find(name => query.has(name)) ?? "";
  return (
    <MenuBar>
      <nav className="sections" aria-label="Secciones">
        {Object.entries(PAGES).map(([name, label]) => (
          <a key={name} href={name ? `?${name}` : location.pathname} aria-current={name === page ? "page" : undefined}>
            {label}{name === "pendientes" && goals.length > 0 && ` (${goals.length})`}
          </a>
        ))}
      </nav>
      <AccountMenu session={session} />
    </MenuBar>
  );
}
