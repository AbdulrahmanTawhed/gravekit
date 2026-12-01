import { Dashboard } from "../../../skeleton/src/dashboard/Dashboard";
import { validateNarrationPack } from "../../../skeleton/src/narration/narrator";
import { adapter } from "./adapter";
import narrationJson from "./narration.json";
import { cryptTheme } from "./theme";

const pack = validateNarrationPack(narrationJson);

const envInterval = Number(import.meta.env.VITE_REFRESH_INTERVAL_MS);
const refreshIntervalMs = Number.isFinite(envInterval) && envInterval > 0 ? envInterval : undefined;

export function App() {
  return (
    <Dashboard
      adapter={adapter}
      theme={cryptTheme}
      narrationPack={pack}
      locale="en"
      refreshIntervalMs={refreshIntervalMs}
    />
  );
}
