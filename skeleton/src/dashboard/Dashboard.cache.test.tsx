import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import fc from "fast-check";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import type { Adapter, Reading } from "../adapter/types";
import { loadFromCache, saveToCache } from "../cache/cache";
import { validateNarrationPack } from "../narration/narrator";
import samplePack from "../sample/samplePack.json";
import { sampleAdapter } from "../sample/sampleAdapter";
import { arbEntry, arbReading } from "../testing/arbitraries";
import { sampleTheme } from "../theme";
import { Dashboard } from "./Dashboard";

const NUM_RUNS = 100;
const pack = validateNarrationPack(samplePack);

function stubAdapter(fetchImpl: () => Promise<Reading[]>, sourceName = "stub"): Adapter<Reading[]> {
  return {
    sourceName,
    valueRange: { min: -Infinity, max: Infinity },
    fetch: fetchImpl,
    normalize: (raw) => raw,
    hauntRules: sampleAdapter.hauntRules,
  };
}

const uniqueById = (readings: Reading[]) => [...new Map(readings.map((r) => [r.id, r])).values()];
const arbReadings = fc.array(arbReading, { minLength: 1, maxLength: 6 }).map(uniqueById);
const arbSource = fc.string({ minLength: 1 });

const renderedLabels = (container: HTMLElement) =>
  [...container.querySelectorAll(".hk-item strong")].map((el) => el.textContent);

describe("Dashboard cache behavior", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  // Feature: hauntkit-skeleton, Property 13: a successful fetch+normalize cycle stores its Readings and a timestamp in the Cache.
  test("Property 13: successful fetch is retrievable from the cache", async () => {
    await fc.assert(
      fc.asyncProperty(arbSource, arbReadings, async (source, readings) => {
        localStorage.clear();
        const { container, unmount } = render(
          <Dashboard
            adapter={stubAdapter(() => Promise.resolve(readings), source)}
            theme={sampleTheme}
            narrationPack={pack}
            locale="en"
          />,
        );
        await waitFor(() => expect(container.querySelectorAll(".hk-item").length).toBe(readings.length));
        const cached = loadFromCache(source);
        expect(cached?.readings).toEqual(readings);
        expect(Number.isNaN(Date.parse(cached!.retrievedAt))).toBe(false);
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });

  // Feature: hauntkit-skeleton, Property 14: when fetch fails or the browser goes offline, cached Readings and their timestamp are shown.
  test("Property 14: cached readings and timestamp surface on fetch failure", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbSource,
        arbEntry.map((e) => ({ ...e, readings: uniqueById(e.readings) })),
        fc.constantFrom("fetch-rejects", "normalize-throws", "offline-event"),
        async (source, entry, failure) => {
          localStorage.clear();
          saveToCache(source, entry);
          const fetchImpl =
            failure === "offline-event"
              ? () => new Promise<Reading[]>(() => {}) // Never settles.
              : failure === "fetch-rejects"
                ? () => Promise.reject(new Error("network down"))
                : () => Promise.resolve([]);
          const adapter = stubAdapter(fetchImpl, source);
          if (failure === "normalize-throws") {
            adapter.normalize = () => {
              throw new Error("malformed payload");
            };
          }
          const { container, unmount } = render(
            <Dashboard adapter={adapter} theme={sampleTheme} narrationPack={pack} locale="en" />,
          );
          if (failure === "offline-event") {
            act(() => {
              window.dispatchEvent(new Event("offline"));
            });
          }
          await waitFor(() => expect(container.querySelector(".hk-notice")).not.toBeNull());
          expect(renderedLabels(container)).toEqual(entry.readings.map((r) => r.label));
          expect(container.querySelector(".hk-notice time")?.getAttribute("datetime")).toBe(entry.retrievedAt);
          unmount();
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });
});
