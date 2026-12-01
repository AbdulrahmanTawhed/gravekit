import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { Adapter, Reading } from "../adapter/types";
import { loadFromCache, saveToCache } from "../cache/cache";
import { GhostIcon } from "./GhostIcon";
import { ListView } from "./ListView";
import type { MapViewProps } from "./MapView";
import { loadLocale, localeDirection, saveLocale, type Locale } from "../i18n/locale";
import { t } from "../i18n/strings";
import { pickLine, type NarrationPack } from "../narration/narrator";
import {
  FlickerEffect,
  FogEffect,
  ScanlinesEffect,
  themeToCssVars,
  type Theme,
} from "../theme";
import "./dashboard.css";

export interface DataSource {
  name: string;
  url: string;
}

export interface DashboardProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  adapter: Adapter<any>;
  theme: Theme;
  narrationPack: NarrationPack;
  locale: Locale;
  /** Optional one-line tagline shown under the title, per locale. Falls back to English. */
  tagline?: Partial<Record<Locale, string>>;
  /** Optional data provider. Shown as a link in the status line and footer. Defaults to the adapter's sourceName. */
  dataSource?: DataSource;
  /** Optional extra footer attribution, per locale (e.g. a license credit). */
  attribution?: { text: Partial<Record<Locale, string>>; url?: string };
  /** Optional GitHub repository URL. Shown as a footer link when given. */
  githubUrl?: string;
  /** Time between automatic refreshes. Defaults to 5 minutes. */
  refreshIntervalMs?: number;
  /**
   * Loads the lazy Map_View module. Defaults to a dynamic import of "./MapView".
   * Exists so tests can simulate a failed import.
   */
  loadMapModule?: () => Promise<{ MapView: ComponentType<MapViewProps> }>;
}

const defaultLoadMapModule = () => import("./MapView");

type ViewMode = "list" | "map";

export const DEFAULT_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

type DataState =
  | { status: "loading" }
  | { status: "ready"; readings: Reading[] }
  | { status: "empty" }
  | { status: "offline"; readings: Reading[]; retrievedAt: string }
  | { status: "error" };

const timeCache = new Map<string, string>();
function formatStatusTime(iso: string, locale: Locale): string {
  const key = `${locale}|${iso}`;
  let text = timeCache.get(key);
  if (text === undefined) {
    text = new Date(iso).toLocaleString(locale);
    if (timeCache.size > 50) timeCache.clear();
    timeCache.set(key, text);
  }
  return text;
}

export function Dashboard({
  adapter,
  theme,
  narrationPack,
  locale: initialLocale,
  tagline,
  githubUrl,
  dataSource,
  attribution,
  refreshIntervalMs = DEFAULT_REFRESH_INTERVAL_MS,
  loadMapModule = defaultLoadMapModule,
}: DashboardProps) {
  const [state, setState] = useState<DataState>({ status: "loading" });
  const [locale, setLocale] = useState<Locale>(() => loadLocale() ?? initialLocale);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const requestId = useRef(0);
  const [view, setView] = useState<ViewMode>("list");
  const [MapComponent, setMapComponent] = useState<ComponentType<MapViewProps> | null>(null);
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const getSeverity = useCallback((value: number) => adapter.hauntRules(value), [adapter]);

  const showList = () => setView("list");

  const showMap = async () => {
    if (MapComponent) {
      setMapUnavailable(false);
      setView("map");
      return;
    }
    try {
      // First switch to the Map_View: only now is the map code downloaded.
      const mod = await loadMapModule();
      setMapComponent(() => mod.MapView);
      setMapUnavailable(false);
      setView("map");
    } catch (error) {
      console.error(error);
      setMapUnavailable(true);
      setView("list");
    }
  };

  const onTileError = useCallback(() => {
    setMapUnavailable(true);
    setView("list");
  }, []);

  const switchLocale = () => {
    const next: Locale = locale === "en" ? "ar" : "en";
    setLocale(next);
    saveLocale(next);
  };

  const showCachedOr = useCallback(
    (fallback: DataState): DataState => {
      const cached = loadFromCache(adapter.sourceName);
      return cached
        ? { status: "offline", readings: cached.readings, retrievedAt: cached.retrievedAt }
        : fallback;
    },
    [adapter],
  );

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState({ status: "loading" });
    try {
      const raw = await adapter.fetch();
      const readings = adapter.normalize(raw);
      if (id !== requestId.current) return;
      const retrievedAt = new Date().toISOString();
      saveToCache(adapter.sourceName, { readings, retrievedAt });
      setUpdatedAt(retrievedAt);
      setState(readings.length > 0 ? { status: "ready", readings } : { status: "empty" });
    } catch (error) {
      // Developer diagnosis only. End users see the offline or error state.
      console.error(error);
      if (id !== requestId.current) return;
      setState(showCachedOr({ status: "error" }));
    }
  }, [adapter, showCachedOr]);

  // Initial load, and reload when the adapter changes.
  useEffect(() => {
    void load();
    return () => {
      requestId.current++; // Invalidate in-flight requests on unmount.
    };
  }, [load]);

  // Periodic refresh.
  useEffect(() => {
    const timer = setInterval(() => void load(), refreshIntervalMs);
    return () => clearInterval(timer);
  }, [load, refreshIntervalMs]);

  // Browser connectivity events share the Offline state with failed fetches.
  useEffect(() => {
    const onOffline = () => {
      requestId.current++; // Drop any in-flight request.
      setState((current) => {
        const cached = loadFromCache(adapter.sourceName);
        if (cached) {
          return { status: "offline", readings: cached.readings, retrievedAt: cached.retrievedAt };
        }
        return current.status === "loading" ? { status: "error" } : current;
      });
    };
    const onOnline = () => void load();
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [adapter, load]);

  const guide = (key: Parameters<typeof pickLine>[2], seed = 0) =>
    pickLine(narrationPack, locale, key, seed);

  const announcement = {
    loading: t(locale, "announceLoading"),
    ready: t(locale, "announceReady"),
    empty: t(locale, "announceEmpty"),
    offline: t(locale, "announceOffline"),
    error: t(locale, "announceError"),
  }[state.status];

  const readings =
    state.status === "ready" || state.status === "offline" ? state.readings : null;

  const sourceLabel = dataSource ? (
    <a href={dataSource.url} target="_blank" rel="noopener noreferrer">
      <bdi dir="ltr">{dataSource.name}</bdi>
    </a>
  ) : (
    <bdi dir="ltr">{adapter.sourceName}</bdi>
  );
  const attributionText = attribution && (attribution.text[locale] ?? attribution.text.en);

  const statusTime = state.status === "offline" ? state.retrievedAt : updatedAt;
  return (
    <div
      className="hk-root"
      style={themeToCssVars(theme)}
      dir={localeDirection(locale)}
      lang={locale}
      aria-busy={state.status === "loading"}
    >
      <div aria-hidden="true" className="hk-ambient">
        <span className="hk-ambient-fog hk-ambient-fog--a" />
        <span className="hk-ambient-fog hk-ambient-fog--b" />
        <span className="hk-ambient-ghost hk-ambient-ghost--a" />
        <span className="hk-ambient-ghost hk-ambient-ghost--b" />
        <span className="hk-ambient-ghost hk-ambient-ghost--c" />
      </div>
      {theme.effects.fog && <FogEffect />}
      {theme.effects.flicker && <FlickerEffect />}
      {theme.effects.scanlines && <ScanlinesEffect />}
      <main className="hk-main">
        <header className="hk-hero">
          <h1 className="hk-title">{adapter.sourceName}</h1>
          {tagline && (tagline[locale] ?? tagline.en) && (
            <p className="hk-tagline">{tagline[locale] ?? tagline.en}</p>
          )}
          <p className="hk-status">
            {statusTime && (
              <span>
                {t(locale, "lastUpdated")}{" "}
                <time dateTime={statusTime}>{formatStatusTime(statusTime, locale)}</time>
              </span>
            )}
            {state.status === "loading" && !statusTime && <span>{t(locale, "loading")}</span>}
            {(state.status === "ready" || state.status === "empty") && (
              <span className="hk-status-live">
                <span className="hk-pulse" aria-hidden="true" />
                {t(locale, "liveDataFrom")} {sourceLabel}
              </span>
            )}
          </p>
        </header>
        <div className="hk-controls">
          <button type="button" className="hk-button hk-button--primary" onClick={() => void load()}>
            {t(locale, "refresh")}
          </button>
          <div className="hk-view-switch" role="group" aria-label={t(locale, "viewSwitch")}>
            <button
              type="button"
              className="hk-button"
              aria-pressed={view === "list"}
              onClick={showList}
            >
              {t(locale, "viewList")}
            </button>
            <button
              type="button"
              className="hk-button"
              aria-pressed={view === "map"}
              onClick={() => void showMap()}
            >
              {t(locale, "viewMap")}
            </button>
          </div>
          <button
            type="button"
            className="hk-button hk-button--lang"
            lang={locale === "en" ? "ar" : "en"}
            onClick={switchLocale}
          >
            {t(locale, "localeSwitch")}
          </button>
        </div>
        <div className="hk-live" role="status" aria-live="polite">
          {announcement}
        </div>
        {state.status === "loading" && (
          <>
            <p className="hk-guide">
              {t(locale, "loading")} {guide("calm")}
            </p>
            <ul className="hk-list hk-skeleton-list" aria-label={t(locale, "skeletonLabel")}>
              {[0, 1, 2, 3].map((n) => (
                <li key={n} className="hk-item hk-skeleton" aria-hidden="true">
                  <span className="hk-skeleton-icon" />
                  <span className="hk-skeleton-lines">
                    <span className="hk-skeleton-line" />
                    <span className="hk-skeleton-line hk-skeleton-line--big" />
                    <span className="hk-skeleton-line hk-skeleton-line--short" />
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {state.status === "error" && (
          <div className="hk-state hk-error" role="group" aria-label={t(locale, "errorTitle")}>
            <GhostIcon severity="uneasy" size={96} />
            <h2 className="hk-error-title">{t(locale, "errorTitle")}</h2>
            <p>{t(locale, "errorBody")}</p>
            <p className="hk-guide">{guide("error")}</p>
            <button type="button" className="hk-button hk-button--primary" onClick={() => void load()}>
              {t(locale, "retry")}
            </button>
          </div>
        )}
        {state.status === "empty" && <p className="hk-guide">{guide("empty")}</p>}
        {state.status === "offline" && (
          <p className="hk-notice">
            {t(locale, "offlineNotice")}{" "}
            <time dateTime={state.retrievedAt}>
              {new Date(state.retrievedAt).toLocaleString(locale)}
            </time>
          </p>
        )}        {mapUnavailable && <p className="hk-notice hk-guide">{t(locale, "mapUnavailable")}</p>}
        {readings && view === "list" && (
          <ListView
            readings={readings}
            getSeverity={getSeverity}
            narrationPack={narrationPack}
            locale={locale}
          />
        )}
        {readings && view === "map" && MapComponent && (
          <MapComponent
            readings={readings}
            getSeverity={getSeverity}
            locale={locale}
            narrationPack={narrationPack}
            onTileError={onTileError}
          />
        )}
      </main>
      <footer className="hk-footer">
        <p>
          {t(locale, "footerSource")}: {sourceLabel}
        </p>
        {attributionText && (
          <p>
            {attribution?.url ? (
              <a href={attribution.url} target="_blank" rel="noopener noreferrer">
                {attributionText}
              </a>
            ) : (
              attributionText
            )}
          </p>
        )}
        <p>{t(locale, "footerDisclaimer")}</p>
        <p className="hk-footer-links">
          {githubUrl && (
            <a href={githubUrl} target="_blank" rel="noopener noreferrer">
              {t(locale, "footerGithub")}
            </a>
          )}
          <span>{t(locale, "footerBuiltWith")}</span>
        </p>
      </footer>
    </div>
  );
}
