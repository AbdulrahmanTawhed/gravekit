import { describe, test, expect } from "vitest";
import fc from "fast-check";
import { SEVERITIES, buildOrderedThresholds } from "./adapter/types";
import { runAdapterContractProperties } from "./testing/adapterContract";
import { sampleAdapter, type SamplePayload, type SampleRecord } from "./sample/sampleAdapter";

const arbRecord: fc.Arbitrary<SampleRecord> = fc.record({
  id: fc.string(),
  name: fc.string(),
  value: fc.oneof(
    fc.double({ noNaN: true, noDefaultInfinity: true }),
    fc.constant(NaN),
    fc.constant(Infinity),
    fc.constant(undefined),
    fc.constant(null),
    fc.string(),
  ),
});

const arbPayload: fc.Arbitrary<SamplePayload> = fc.record({
  retrievedAt: fc.constant("2024-10-31T00:00:00.000Z"),
  records: fc.array(arbRecord, { maxLength: 30 }),
});

runAdapterContractProperties(sampleAdapter, arbPayload);

describe("sample adapter", () => {
  // Feature: hauntkit-skeleton, Property 2: normalize omits records with a missing or non-finite value and keeps all valid ones.
  test("Property 2: invalid numeric records are omitted", () => {
    fc.assert(
      fc.property(
        fc.array(fc.double({ min: 0, max: 500, noNaN: true }), { maxLength: 15 }),
        fc.array(
          fc.oneof(fc.constant(NaN), fc.constant(Infinity), fc.constant(-Infinity), fc.constant(undefined), fc.constant(null), fc.string()),
          { maxLength: 15 },
        ),
        (valid, invalid) => {
          const records: SampleRecord[] = [
            ...valid.map((value, i) => ({ id: `v${i}`, name: "v", value })),
            ...invalid.map((value, i) => ({ id: `i${i}`, name: "i", value })),
          ];
          const ids = sampleAdapter.normalize({ retrievedAt: "x", records }).map((r) => r.id);
          expect(ids).toEqual(valid.map((_, i) => `v${i}`));
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: hauntkit-skeleton, Property 3: hauntRules returns exactly one of the five Severities for any in-range value.
  test("Property 3: haunt rules always return a valid Severity", () => {
    fc.assert(
      fc.property(
        fc.double({ min: sampleAdapter.valueRange.min, max: sampleAdapter.valueRange.max, noNaN: true }),
        (value) => {
          expect(SEVERITIES).toContain(sampleAdapter.hauntRules(value));
        },
      ),
      { numRuns: 100 },
    );
  });

  test("buildOrderedThresholds rejects bad breakpoints", () => {
    expect(() => buildOrderedThresholds([1, 2, 3])).toThrow();
    expect(() => buildOrderedThresholds([3, 2, 1, 0])).toThrow();
  });

  test("fixture fetch needs no network and normalizes", async () => {
    const readings = sampleAdapter.normalize(await sampleAdapter.fetch());
    expect(readings.length).toBe(4);
  });
});
