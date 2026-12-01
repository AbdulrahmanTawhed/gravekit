import { Dashboard } from "../../../skeleton/src/dashboard/Dashboard";
import { validateNarrationPack } from "../../../skeleton/src/narration/narrator";
import { adapter } from "./adapter";
import narrationJson from "./narration.json";
import { frankensteinTheme } from "./theme";

const pack = validateNarrationPack(narrationJson);

const envInterval = Number(import.meta.env.VITE_REFRESH_INTERVAL_MS);
const refreshIntervalMs = Number.isFinite(envInterval) && envInterval > 0 ? envInterval : undefined;

export function App() {
  return (
    <Dashboard
      adapter={adapter}
      theme={frankensteinTheme}
      narrationPack={pack}
      locale="en"
      tagline={{ en: "Breathe easy, or at least know what is lurking in the air.", ar: "تنفّس براحة، أو اعرف على الأقل ما يتربص في الهواء." }}
      dataSource={{ name: "Open-Meteo", url: "https://open-meteo.com/" }}
      attribution={{
        text: { en: "Weather data by Open-Meteo.com (CC BY 4.0)", ar: "?????? ????? ?? Open-Meteo.com (CC BY 4.0)" },
        url: "https://open-meteo.com/",
      }}
      refreshIntervalMs={refreshIntervalMs}
    />
  );
}
