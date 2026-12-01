import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Dashboard } from "./dashboard/Dashboard";
import { sampleAdapter } from "./sample/sampleAdapter";
import { validateNarrationPack } from "./narration/narrator";
import samplePack from "./sample/samplePack.json";
import { sampleTheme } from "./theme";

const pack = validateNarrationPack(samplePack);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Dashboard
      adapter={sampleAdapter}
      theme={sampleTheme}
      narrationPack={pack}
      locale="en"
    />
  </StrictMode>,
);

