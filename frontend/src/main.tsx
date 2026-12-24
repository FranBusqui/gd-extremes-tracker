// Único lugar que conoce todos los bloques y sus capas: elige las implementaciones y arranca la página.
import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { Session } from "./account/application/ports";
import { httpAccount } from "./account/infrastructure/httpAccount";
import { AccountContext } from "./account/presentation/AccountContext";
import { createGoals } from "./goals/application/goals";
import { GoalsContext } from "./goals/presentation/GoalsContext";
import { GoalsPage } from "./goals/presentation/GoalsPage";
import { HomePage } from "./home/presentation/HomePage";
import { createLevels } from "./levels/application/levels";
import { httpLevelSource } from "./levels/infrastructure/httpLevelSource";
import { LevelsContext } from "./levels/presentation/LevelsContext";
import type { EntryRepository } from "./list/application/ports";
import { createTracker } from "./list/application/tracker";
import { loadHttpEntries } from "./list/infrastructure/httpEntries";
import { createLocalStorageEntries } from "./list/infrastructure/localStorageEntries";
import { OrderPage } from "./list/presentation/OrderPage";
import { TrackerContext } from "./list/presentation/TrackerContext";
import { httpProfiles } from "./profile/infrastructure/httpProfiles";
import { ProfilePage } from "./profile/presentation/ProfilePage";
import { ProfilesContext } from "./profile/presentation/ProfilesContext";
import { QualityPage } from "./quality/presentation/QualityPage";
import { httpRecords } from "./records/infrastructure/httpRecords";
import { RecordsContext } from "./records/presentation/RecordsContext";
import { StatsPage } from "./stats/presentation/StatsPage";
import "./shared/presentation/styles.css";

const query = new URLSearchParams(location.search);
const stats = query.has("estadisticas");
const local = createLocalStorageEntries();

function render(repository: EntryRepository, page: ReactNode) {
  const tracker = createTracker(repository, httpLevelSource, httpRecords);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <LevelsContext value={createLevels(httpLevelSource)}>
        <RecordsContext value={httpRecords}>
          <TrackerContext value={tracker}>
            <GoalsContext value={createGoals(tracker)}>
              <ProfilesContext value={httpProfiles}>
                <AccountContext value={httpAccount}>{page}</AccountContext>
              </ProfilesContext>
            </GoalsContext>
          </TrackerContext>
        </RecordsContext>
      </LevelsContext>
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
    : query.has("calidad") ? <QualityPage notice={notice} />
    : <HomePage session={session} notice={notice} />);
}

const profileId = query.get("perfil");
if (profileId) render(local, <ProfilePage id={profileId} stats={stats} />);
else openList();
