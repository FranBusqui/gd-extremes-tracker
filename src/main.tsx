// Único lugar que conoce todas las capas: elige las implementaciones y arranca la página.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createTracker } from "./application/tracker";
import { httpLevelSource } from "./infrastructure/httpLevelSource";
import { createLocalStorageEntries } from "./infrastructure/localStorageEntries";
import { App } from "./ui/App";
import { TrackerContext } from "./ui/TrackerContext";
import "./ui/styles.css";

const tracker = createTracker(createLocalStorageEntries(), httpLevelSource);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TrackerContext value={tracker}>
      <App />
    </TrackerContext>
  </StrictMode>,
);
