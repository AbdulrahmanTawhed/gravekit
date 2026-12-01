import { afterEach, describe, expect, test } from "vitest";
import fc from "fast-check";
import { cleanup, render } from "@testing-library/react";
import { SEVERITIES, type Reading } from "../adapter/types";
import { LOCALES, type Locale } from "../i18n/locale";
import { severityName } from "../i18n/strings";
import { pickLine, validateNarrationPack } from "../narration/narrator";
import samplePack from "../sample/samplePack.json";
import { sampleAdapter } from "../sample/sampleAdapter";
import { arbReading } from "../testing/arbitraries";
import { GhostMarker } from "./GhostMarker";
import { ListView } from "./ListView";

const NUM_RUNS = 100;
const pack = validateNarrationPack(samplePack);
const arbLocale = fc.constantFrom<Locale>(...LOCALES);
const uniqueById = (readings: Reading[]) => [...new Map(readings.map((r) => [r.id, r])).values()];

describe("ListView and GhostMarker", () => {
  afterEach(cleanup);

  // Feature: hauntkit-skeleton, Property 9: the List_View shows label, value, unit, Severity name and Ghost_Guide line for every Reading.
  test("Property 9: List_View shows every Reading's fields", () => {
    fc.assert(
      fc.property(
        fc.array(arbReading, { minLength: 1, maxLength: 8 }).map(uniqueById),
        arbLocale,
        (readings, locale) => {
          const { container, unmount } = render(
            <ListView
              readings={readings}
              getSeverity={sampleAdapter.hauntRules}
              narrationPack={pack}
              locale={locale}
            />,
          );
          const items = container.querySelectorAll(".hk-item");
          expect(items.length).toBe(readings.length);
          readings.forEach((reading, index) => {
            const item = items[index];
            const severity = sampleAdapter.hauntRules(reading.value);
            expect(item.querySelector(".hk-label")?.textContent).toBe(reading.label);
            expect(item.querySelector(".hk-value")?.textContent).toBe(`${reading.value} ${reading.unit}`);
            expect(item.querySelector(".hk-marker-label")?.textContent).toBe(severityName(locale, severity));
            expect(item.querySelector(".hk-guide")?.textContent).toBe(pickLine(pack, locale, severity, index));
          });
          unmount();
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  // Feature: hauntkit-skeleton, Property 11: every Severity renders a distinct text label and shape glyph.
  test("Property 11: severity is always distinguishable by text and shape", () => {
    const pair = (severity: (typeof SEVERITIES)[number], locale: Locale) => {
      const { container, unmount } = render(<GhostMarker severity={severity} locale={locale} />);
      const glyph = container.querySelector(".hk-marker-glyph")?.textContent ?? "";
      const label = container.querySelector(".hk-marker-label")?.textContent ?? "";
      unmount();
      return { glyph, label };
    };
    fc.assert(
      fc.property(
        fc.constantFrom(...SEVERITIES),
        fc.constantFrom(...SEVERITIES),
        arbLocale,
        (a, b, locale) => {
          const first = pair(a, locale);
          const second = pair(b, locale);
          expect(first.glyph.length).toBeGreaterThan(0);
          expect(first.label.trim().length).toBeGreaterThan(0);
          if (a !== b) {
            expect(first.glyph).not.toBe(second.glyph);
            expect(first.label).not.toBe(second.label);
          }
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });
});
