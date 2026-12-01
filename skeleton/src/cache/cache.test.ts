import { beforeEach, describe, expect, test } from "vitest";
import fc from "fast-check";
import { cacheKey, loadFromCache, saveToCache } from "./cache";
import { arbEntry } from "../testing/arbitraries";

const NUM_RUNS = 100;

const arbSource = fc.string({ minLength: 1 });

describe("Cache", () => {
  beforeEach(() => localStorage.clear());

  // Feature: hauntkit-skeleton, Property 15: saving Readings and a timestamp then loading them returns deeply equal data.
  test("Property 15: cache save/load round trip", () => {
    fc.assert(
      fc.property(arbSource, arbEntry, (source, entry) => {
        saveToCache(source, entry);
        expect(loadFromCache(source)).toEqual(entry);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  // Feature: hauntkit-skeleton, Property 16: corrupt or wrongly shaped cache entries yield null without throwing and are removed.
  test("Property 16: corrupt cache entries are discarded, never thrown", () => {
    const arbBad = fc.oneof(
      fc.string().filter((s) => {
        try {
          JSON.parse(s);
          return false;
        } catch {
          return true;
        }
      }),
      fc.constantFrom("null", "42", "[]", "{}", '{"readings":1,"retrievedAt":"x"}', '{"readings":[{}],"retrievedAt":"x"}'),
      fc.jsonValue().map((v) => JSON.stringify({ readings: v, retrievedAt: 5 })),
    );
    fc.assert(
      fc.property(arbSource, arbBad, (source, bad) => {
        localStorage.setItem(cacheKey(source), bad);
        expect(loadFromCache(source)).toBeNull();
        expect(localStorage.getItem(cacheKey(source))).toBeNull();
        expect(loadFromCache(source)).toBeNull();
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
