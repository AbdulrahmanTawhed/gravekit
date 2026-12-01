import { describe, test, expect } from "vitest";
import fc from "fast-check";
import { severityRank, type Adapter } from "../adapter/types";

const NUM_RUNS = 100;

/**
 * Registers the generic Adapter contract properties:
 * Property 1 (range) and Property 4 (monotonic haunt rules).
 * Range violations are reported, never silently clamped here.
 */
export function runAdapterContractProperties<TRaw>(
  adapter: Adapter<TRaw>,
  arbRaw: fc.Arbitrary<TRaw>,
): void {
  const { min, max } = adapter.valueRange;
  const arbValue = fc.double({ min, max, noNaN: true, noDefaultInfinity: true });

  describe(`Adapter contract: ${adapter.sourceName}`, () => {
    // Feature: hauntkit-skeleton, Property 1: Every normalized Reading value is within the Adapter's ValueRange.
    test("Property 1: normalized readings stay within range", () => {
      fc.assert(
        fc.property(arbRaw, (raw) => {
          for (const reading of adapter.normalize(raw)) {
            expect(Number.isFinite(reading.value)).toBe(true);
            expect(reading.value).toBeGreaterThanOrEqual(min);
            expect(reading.value).toBeLessThanOrEqual(max);
          }
        }),
        { numRuns: NUM_RUNS },
      );
    });

    // Feature: hauntkit-skeleton, Property 4: For a <= b in range, severityRank(hauntRules(a)) <= severityRank(hauntRules(b)).
    test("Property 4: haunt rules are monotonic", () => {
      fc.assert(
        fc.property(arbValue, arbValue, (x, y) => {
          const a = Math.min(x, y);
          const b = Math.max(x, y);
          expect(severityRank(adapter.hauntRules(a))).toBeLessThanOrEqual(
            severityRank(adapter.hauntRules(b)),
          );
        }),
        { numRuns: NUM_RUNS },
      );
    });
  });
}
