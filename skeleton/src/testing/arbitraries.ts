import fc from "fast-check";
import type { Reading } from "../adapter/types";
import type { CacheEntry } from "../cache/cache";

export const noNegZero = (n: number) => (n === 0 ? 0 : n);

/** Readings with and without a coordinate, unicode labels and extreme finite numbers. */
export const arbReading: fc.Arbitrary<Reading> = fc
  .record(
    {
      id: fc.string({ unit: "grapheme" }),
      label: fc.string({ unit: "grapheme" }),
      value: fc.double({ noNaN: true, noDefaultInfinity: true }),
      unit: fc.string({ unit: "grapheme" }),
      timestamp: fc.date({ noInvalidDate: true }).map((d) => d.toISOString()),
      coordinate: fc.record({
        lat: fc.double({ min: -90, max: 90, noNaN: true }),
        lon: fc.double({ min: -180, max: 180, noNaN: true }),
      }),
    },
    { requiredKeys: ["id", "label", "value", "unit", "timestamp"] },
  )
  // JSON turns -0 into 0, so normalize it for deep-equality checks.
  .map((r) => ({
    ...r,
    value: noNegZero(r.value),
    ...(r.coordinate && {
      coordinate: { lat: noNegZero(r.coordinate.lat), lon: noNegZero(r.coordinate.lon) },
    }),
  }));

export const arbEntry: fc.Arbitrary<CacheEntry> = fc.record({
  readings: fc.array(arbReading, { maxLength: 8 }),
  retrievedAt: fc.date({ noInvalidDate: true }).map((d) => d.toISOString()),
});
