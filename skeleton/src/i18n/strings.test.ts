import { describe, expect, test } from "vitest";
import fc from "fast-check";
import { strings, translate, t, type Catalog, type StringKey } from "./strings";

const NUM_RUNS = 100;
const KEYS = Object.keys(strings.en) as StringKey[];

describe("Strings_Catalog", () => {
  // Feature: hauntkit-skeleton, Property 17: a key missing from the ar catalog resolves to the en value.
  test("Property 17: missing locale keys fall back to English", () => {
    fc.assert(
      fc.property(
        fc.subarray(KEYS, { minLength: 1 }),
        fc.constantFrom(...KEYS),
        (missing, probe) => {
          const partialAr: Partial<Catalog> = { ...strings.ar };
          for (const key of missing) delete partialAr[key];
          const catalogs = { en: strings.en, ar: partialAr };
          for (const key of missing) {
            expect(translate(catalogs, "ar", key)).toBe(strings.en[key]);
          }
          // Keys that are present keep their Arabic value.
          if (!missing.includes(probe)) {
            expect(translate(catalogs, "ar", probe)).toBe(strings.ar[probe]);
          }
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  test("catalogs have identical key sets and no empty values", () => {
    expect(Object.keys(strings.ar).sort()).toEqual(Object.keys(strings.en).sort());
    for (const locale of ["en", "ar"] as const) {
      for (const key of KEYS) {
        expect(t(locale, key).trim().length, `${locale}.${key}`).toBeGreaterThan(0);
      }
    }
  });
});
