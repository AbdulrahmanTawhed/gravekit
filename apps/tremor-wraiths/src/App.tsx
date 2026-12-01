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
      tagline={{ en: "The ground is restless. See who is stirring below.", ar: "الأرض مضطربة. اكتشف من يتحرك في الأعماق." }}
      dataSource={{ name: "USGS Earthquake Hazards Program", url: "https://earthquake.usgs.gov/" }}
      refreshIntervalMs={refreshIntervalMs}
    />
  );
}
