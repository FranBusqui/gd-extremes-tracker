// Único lugar que conoce todas las capas: elige las implementaciones y arranca la página.
import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { EntryRepository, Session } from "./application/ports";
import { createTracker } from "./application/tracker";
import { httpAccount } from "./infrastructure/httpAccount";
import { loadHttpEntries } from "./infrastructure/httpEntries";
import { httpLevelSource } from "./infrastructure/httpLevelSource";
import { createLocalStorageEntries } from "./infrastructure/localStorageEntries";
import { App } from "./ui/App";
import { GoalsPage } from "./ui/GoalsPage";
import { OrderPage } from "./ui/OrderPage";
import { ProfilePage } from "./ui/ProfilePage";
import { StatsPage } from "./ui/StatsPage";
import { TrackerContext } from "./ui/TrackerContext";
import "./ui/styles.css";

const query = new URLSearchParams(location.search);
const stats = query.has("estadisticas");
const local = createLocalStorageEntries();

function render(repository: EntryRepository, page: ReactNode) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <TrackerContext value={createTracker(repository, httpLevelSource, httpAccount)}>{page}</TrackerContext>
    </StrictMode>,
  );
}

/** Con sesión, la lista de la cuenta; sin sesión o sin servidor, la de este navegador. */
async function openList() {
  let session: Session = { user: null, loginAvailable: false };
  let repository: EntryRepository = local;
  let notice = query.get("login") === "error" ? "No se pudo iniciar sesión con Discord. Vuelve a intentarlo." : "";
  if (notice) history.replaceState(null, "", location.pathname); // que no reaparezca al recargar

  try {
    const current = await httpAccount.session();
    if (current.user) {
      const remote = await loadHttpEntries();
      const count = local.get().length + local.goals().length;
      if (remote.isNew && count && confirm(`¿Copiar a tu cuenta los ${count} niveles guardados en este navegador?`))
        remote.save(local.get(), local.goals());
      repository = remote;
    }
    session = current;
  } catch {
    notice = "No pude conectar con el servidor. Esta es la lista guardada en este navegador, no la de tu cuenta.";
  }
  render(repository, stats ? <StatsPage notice={notice} />
    : query.has("ordenar") ? <OrderPage notice={notice} />
    : query.has("pendientes") ? <GoalsPage notice={notice} />
    : <App session={session} notice={notice} />);
}

const profileId = query.get("perfil");
if (profileId) render(local, <ProfilePage id={profileId} stats={stats} />);
else openList();
