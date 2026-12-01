import { useEffect, useState } from "react";
import type { Adapter, Reading } from "../adapter/types";
import type { Locale } from "../i18n/locale";
import { pickLine, type NarrationPack } from "../narration/narrator";
import {
  FlickerEffect,
  FogEffect,
  ScanlinesEffect,
  themeToCssVars,
  type Theme,
} from "../theme";
import "./dashboard.css";

export interface DashboardProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  adapter: Adapter<any>;
  theme: Theme;
  narrationPack: NarrationPack;
  locale: Locale;
}

type DataState =
  | { status: "loading" }
  | { status: "ready"; readings: Reading[] }
  | { status: "error" };

// Temporary inline text. Task 5 moves these into the Strings_Catalog.
const LOADING_TEXT = "Summoning the spirits...";

export function Dashboard({ adapter, theme, narrationPack, locale }: DashboardProps) {
  const [state, setState] = useState<DataState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    (async () => {
      try {
        const raw = await adapter.fetch();
        const readings = adapter.normalize(raw);
        if (!cancelled) setState({ status: "ready", readings });
      } catch (error) {
        console.error(error);
        if (!cancelled) setState({ status: "error" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [adapter]);

  const guide = (key: Parameters<typeof pickLine>[2], seed = 0) =>
    pickLine(narrationPack, locale, key, seed);

  return (
    <div
      className="hk-root"
      style={themeToCssVars(theme)}
      aria-busy={state.status === "loading"}
    >
      {theme.effects.fog && <FogEffect />}
      {theme.effects.flicker && <FlickerEffect />}
      {theme.effects.scanlines && <ScanlinesEffect />}
      <main className="hk-main">
        <h1 className="hk-title">{adapter.sourceName}</h1>
        {state.status === "loading" && (
          <p className="hk-guide">
            {LOADING_TEXT} {guide("calm")}
          </p>
        )}
        {state.status === "error" && <p className="hk-guide">{guide("error")}</p>}
        {state.status === "ready" && state.readings.length === 0 && (
          <p className="hk-guide">{guide("empty")}</p>
        )}
        {state.status === "ready" && state.readings.length > 0 && (
          <ul className="hk-list">
            {state.readings.map((reading, index) => {
              const severity = adapter.hauntRules(reading.value);
              return (
                <li key={reading.id} className="hk-item" data-severity={severity}>
                  <strong>{reading.label}</strong>
                  <span>
                    {reading.value} {reading.unit}
                  </span>
                  <span className="hk-severity">{severity}</span>
                  <em className="hk-guide">{guide(severity, index)}</em>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}

