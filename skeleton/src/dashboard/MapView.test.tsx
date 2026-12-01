import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import fc from "fast-check";
import { useEffect } from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import type { Adapter, Reading } from "../adapter/types";
import { LOCALES, type Locale } from "../i18n/locale";
import { t } from "../i18n/strings";
import { validateNarrationPack } from "../narration/narrator";
import samplePack from "../sample/samplePack.json";
import { sampleAdapter } from "../sample/sampleAdapter";
import { arbReading } from "../testing/arbitraries";
import { sampleTheme } from "../theme";
import { Dashboard } from "./Dashboard";
import { MapView, type MapViewProps } from "./MapView";

const NUM_RUNS = 100;
const pack = validateNarrationPack(samplePack);
const arbLocale = fc.constantFrom<Locale>(...LOCALES);
const uniqueById = (readings: Reading[]) => [...new Map(readings.map((r) => [r.id, r])).values()];

describe("Map_View", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  // Feature: hauntkit-skeleton, Property 10: one marker per Reading that has a coordinate and none for the others.
  test("Property 10: map markers match coordinate-bearing readings", () => {
    fc.assert(
      fc.property(
        fc.array(arbReading, { maxLength: 8 }).map(uniqueById),
        arbLocale,
        (readings, locale) => {
          const { container, unmount } = render(
            <MapView readings={readings} getSeverity={sampleAdapter.hauntRules} locale={locale} />,
          );
          const expected = readings.filter((r) => r.coordinate !== undefined).length;
          expect(container.querySelectorAll(".leaflet-marker-icon").length).toBe(expected);
          unmount();
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  // Feature: hauntkit-skeleton, Property 12: any map failure ends in a visible List_View, a "map unavailable" notice and an enabled switch.
  test("Property 12: map failure always falls back to a usable List_View", async () => {
    const TileFailingMap = ({ onTileError }: MapViewProps) => {
      useEffect(() => {
        onTileError?.();
      }, [onTileError]);
      return <div className="fake-map" />;
    };
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom("import-rejects", "tiles-unreachable"),
        fc.array(arbReading, { minLength: 1, maxLength: 5 }).map(uniqueById),
        arbLocale,
        async (failure, readings, locale) => {
          const adapter: Adapter<Reading[]> = {
            ...sampleAdapter,
            sourceName: "map-failure",
            fetch: () => Promise.resolve(readings),
            normalize: (raw) => raw,
          };
          const loadMapModule =
            failure === "import-rejects"
              ? () => Promise.reject(new Error("chunk failed"))
              : () => Promise.resolve({ MapView: TileFailingMap });
          const { container, unmount } = render(
            <Dashboard
              adapter={adapter}
              theme={sampleTheme}
              narrationPack={pack}
              locale={locale}
              loadMapModule={loadMapModule}
            />,
          );
          await waitFor(() => expect(container.querySelectorAll(".hk-item").length).toBe(readings.length));
          const mapButton = [...container.querySelectorAll("button")].find(
            (b) => b.textContent === t(locale, "viewMap"),
          )!;
          await act(async () => {
            fireEvent.click(mapButton);
          });
          await waitFor(() => expect(container.textContent).toContain(t(locale, "mapUnavailable")));
          expect(container.querySelector(".hk-list")).not.toBeNull();
          expect(mapButton.disabled).toBe(false);
          expect(mapButton.getAttribute("aria-pressed")).toBe("false");
          unmount();
        },
      ),
      { numRuns: NUM_RUNS },
    );
    // 100 full renders take longer than Vitest's default 5s timeout.
  }, 60_000);
});
