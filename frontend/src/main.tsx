// Único lugar que conoce todos los bloques y sus capas: elige las implementaciones y arranca la página.
import { startTransition, StrictMode, use, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Session } from "./account/application/ports";
import { httpAccount } from "./account/infrastructure/httpAccount";
import { AccountContext } from "./account/presentation/AccountContext";
import { createGoals } from "./goals/application/goals";
import { GoalsContext } from "./goals/presentation/GoalsContext";
import { GoalsPage } from "./goals/presentation/GoalsPage";
import { HomePage } from "./home/presentation/HomePage";
import { Menu, MenuBar } from "./home/presentation/Menu";
import { createLevels } from "./levels/application/levels";
import { httpLevelSource } from "./levels/infrastructure/httpLevelSource";
import { LevelsContext } from "./levels/presentation/LevelsContext";
import type { EntryRepository } from "./list/application/ports";
import { createTracker } from "./list/application/tracker";
import { loadHttpEntries } from "./list/infrastructure/httpEntries";
import { createLocalStorageEntries } from "./list/infrastructure/localStorageEntries";
import { OrderPage } from "./list/presentation/OrderPage";
import { TrackerContext } from "./list/presentation/TrackerContext";
import type { Profile } from "./profile/application/ports";
import { httpProfiles } from "./profile/infrastructure/httpProfiles";
import { ProfilePage } from "./profile/presentation/ProfilePage";
import { QualityPage } from "./quality/presentation/QualityPage";
import { httpRecords } from "./records/infrastructure/httpRecords";
import { RecordsContext } from "./records/presentation/RecordsContext";
import { StatsPage } from "./stats/presentation/StatsPage";
import { ask } from "./shared/presentation/dialogs";
import "./shared/presentation/styles.css";

const local = createLocalStorageEntries();

/** Lo que dice la dirección. */
interface Place {
  query: URLSearchParams;
  profileId: string | null;
  /** null: no existe o es privado. undefined: no se pudo cargar. */
  profile: Promise<Profile | null | undefined>;
  /** Se llama cuando ya está en pantalla. */
  shown?: () => void;
}

/** El perfil se pide una vez al entrar, y no de nuevo al pasar de una de sus vistas a otra. */
function placeAt({ search }: URL | Location, previous?: Place): Place {
  const query = new URLSearchParams(search);
  const profileId = query.get("perfil");
  if (profileId === previous?.profileId) return { query, profileId, profile: previous.profile };
  return { query, profileId, profile: profileId ? httpProfiles.profile(profileId).catch(() => undefined) : Promise.resolve(null) };
}

const start = placeAt(location);

let loginError = "";
if (start.query.get("login") === "error") {
  loginError = "No se pudo iniciar sesión con Discord. Vuelve a intentarlo.";
  history.replaceState(null, "", location.pathname); // que no reaparezca al recargar
}

function connect(repository: EntryRepository) {
  const tracker = createTracker(repository, httpLevelSource, httpRecords);
  return { tracker, goals: createGoals(tracker) };
}

/** Con sesión, la lista de la cuenta; sin sesión o sin servidor, la de este navegador. */
async function openList() {
  let session: Session = { user: null, loginAvailable: false };
  let repository: EntryRepository = local;
  let notice = "";

  try {
    const current = await httpAccount.session();
    if (current.user) {
      const remote = await loadHttpEntries();
      const count = local.get().length + local.goals().length;
      if (remote.isNew && count && await ask("¿Copiar tu lista a tu cuenta?", "Copiar", `Hay ${count} niveles guardados en este navegador y tu cuenta está vacía.`))
        remote.save(local.get(), local.goals());
      repository = remote;
    }
    session = current;
  } catch {
    notice = "No pude conectar con el servidor. Esta es la lista guardada en este navegador, no la de tu cuenta. Recarga la página para reintentar.";
  }
  return { session, notice, list: connect(repository) };
}

let opened: ReturnType<typeof openList> | undefined;

function ListProvider({ list: { tracker, goals }, children }: { list: ReturnType<typeof connect>; children: ReactNode }) {
  return <TrackerContext value={tracker}><GoalsContext value={goals}>{children}</GoalsContext></TrackerContext>;
}

/** Las páginas de la lista propia, que se abre una sola vez: en un perfil ajeno no hace falta. */
function MyPages({ query }: { query: URLSearchParams }) {
  const { session, notice, list } = use(opened ??= openList());
  return (
    <ListProvider list={list}>
      <Menu query={query} session={session} />
      {query.has("estadisticas") ? <StatsPage notice={notice} />
        : query.has("dificultad") ? <OrderPage notice={notice} />
        : query.has("pendientes") ? <GoalsPage notice={notice} />
        : query.has("calidad") ? <QualityPage notice={notice} />
        : <HomePage session={session} notice={notice || loginError} />}
    </ListProvider>
  );
}

const profileList = connect(local);

function App() {
  const [place, setPlace] = useState(start);

  // Los enlaces entre páginas no recargan: la que está sigue a la vista hasta que la próxima esté lista.
  // El navegador se ocupa del historial y de dónde queda la pantalla. Uno sin Navigation API recarga, como siempre.
  useEffect(() => {
    function onNavigate(ev: NavigateEvent) {
      const to = new URL(ev.destination.url);
      if (!ev.canIntercept || ev.hashChange || ev.downloadRequest !== null || ev.navigationType === "reload" || to.pathname !== location.pathname) return;
      ev.intercept({
        handler: () => new Promise<void>(shown => startTransition(() => setPlace({ ...placeAt(to, place), shown }))),
      });
    }
    window.navigation?.addEventListener("navigate", onNavigate);
    return () => window.navigation?.removeEventListener("navigate", onNavigate);
  }, [place]);
  useLayoutEffect(() => place.shown?.(), [place]);

  return place.profileId
    ? <ListProvider list={profileList}>
        <MenuBar><nav><a href={location.pathname}>Ir a mi lista</a></nav></MenuBar>
        <ProfilePage key={place.profileId} id={place.profileId} query={place.query} loading={place.profile} />
      </ListProvider>
    : <MyPages query={place.query} />;
}

// Como transición, "Cargando…" (index.html) sigue a la vista hasta que haya algo que mostrar.
startTransition(() => createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LevelsContext value={createLevels(httpLevelSource)}>
      <RecordsContext value={httpRecords}>
        <AccountContext value={httpAccount}><App /></AccountContext>
      </RecordsContext>
    </LevelsContext>
  </StrictMode>,
));
