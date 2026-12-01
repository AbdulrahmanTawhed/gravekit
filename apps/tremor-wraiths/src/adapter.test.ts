import { afterEach, describe, expect, test, vi } from "vitest";
import fc from "fast-check";
import { runAdapterContractProperties } from "../../../skeleton/src/testing/adapterContract";
import { severityRank } from "../../../skeleton/src/adapter/types";
import { validateNarrationPack } from "../../../skeleton/src/narration/narrator";
import narration from "./narration.json";
import { FEED_URL, createAdapter } from "./adapter";

const adapter = createAdapter();

const arbFeature = fc.oneof(
  fc.record({
    id: fc.string(),
    properties: fc.record({
      mag: fc.oneof(
        fc.double({ min: -1000, max: 1000, noNaN: true }),
        fc.constant(null),
        fc.constant(Number.NaN),
        fc.constant(Number.NEGATIVE_INFINITY),
        fc.string(),
      ),
      place: fc.oneof(fc.string(), fc.constant(null)),
      time: fc.oneof(fc.integer(), fc.constant(null), fc.double()),
    }),
    geometry: fc.oneof(
      fc.record({ coordinates: fc.array(fc.double(), { maxLength: 3 }) }),
      fc.constant(null),
    ),
  }),
  fc.constant(null),
  fc.constant({}),
  fc.anything(),
);
const arbRaw = fc.oneof(
  fc.record({ features: fc.array(arbFeature, { maxLength: 8 }) }),
  fc.anything(),
);

runAdapterContractProperties(adapter, arbRaw);

const feature = (mag: unknown, extra: Record<string, unknown> = {}) => ({
  id: "us1",
  properties: { mag, place: "10 km N of Somewhere", time: 1735732800000 },
  geometry: { coordinates: [31.2, 30.1, 10] },
  ...extra,
});

describe("Tremor Wraiths adapter mapping", () => {
  test("maps a feature to a reading with coordinates", () => {
    const [r] = adapter.normalize({ features: [feature(4.2)] });
    expect(r).toEqual({
      id: "us1",
      label: "10 km N of Somewhere",
      value: 4.2,
      unit: "M",
      timestamp: "2025-01-01T12:00:00.000Z",
      coordinate: { lat: 30.1, lon: 31.2 },
    });
  });

  test("clamps magnitudes to the value range", () => {
    const out = adapter.normalize({ features: [feature(15), feature(-9)] });
    expect(out.map((r) => r.value)).toEqual([10, -2]);
  });

  test("maps magnitude bands to severities", () => {
    const cases: [number, string][] = [
      [-1, "calm"],
      [2.9, "calm"],
      [3, "uneasy"],
      [4.5, "restless"],
      [6, "angry"],
      [7, "wrathful"],
      [9.5, "wrathful"],
    ];
    for (const [v, s] of cases) expect(adapter.hauntRules(v)).toBe(s);
  });

  test("severity mapping is monotonic and total (property)", () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true }), fc.double({ noNaN: true }), (x, y) => {
        const [a, b] = x <= y ? [x, y] : [y, x];
        expect(severityRank(adapter.hauntRules(a))).toBeLessThanOrEqual(severityRank(adapter.hauntRules(b)));
      }),
      { numRuns: 200 },
    );
  });
});

describe("Tremor Wraiths bad or missing data", () => {
  test.each([null, undefined, 7, "x", {}, [], { features: null }, { features: "no" }])(
    "returns no readings for %j",
    (raw) => {
      expect(adapter.normalize(raw)).toEqual([]);
    },
  );

  test("omits features with missing or non-finite magnitude", () => {
    const out = adapter.normalize({
      features: [feature(null), feature("5"), feature(Number.NaN), null, {}, { properties: null }, feature(5)],
    });
    expect(out.map((r) => r.value)).toEqual([5]);
  });

  test("keeps the reading but drops bad coordinates", () => {
    const out = adapter.normalize({
      features: [
        feature(4, { geometry: null }),
        feature(4, { geometry: { coordinates: [200, 10] } }),
        feature(4, { geometry: { coordinates: [10] } }),
      ],
    });
    expect(out).toHaveLength(3);
    for (const r of out) expect(r.coordinate).toBeUndefined();
  });

  test("falls back for missing id, place and time", () => {
    const [r] = adapter.normalize({ features: [{ properties: { mag: 3 } }] });
    expect(r.id).toBe("quake-0");
    expect(r.label).toBe("Unknown location");
    expect(Number.isNaN(Date.parse(r.timestamp))).toBe(false);
  });
});

describe("Tremor Wraiths fetch (mocked)", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("sends no API key, credential or Authorization header", async () => {
    const body = { features: [feature(3)] };
    const mock = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    vi.stubGlobal("fetch", mock);
    expect(await adapter.fetch()).toEqual(body);
    expect(mock).toHaveBeenCalledTimes(1);
    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit | undefined];
    expect(url).toBe(FEED_URL);
    const parsed = new URL(url);
    expect(parsed.origin).toBe("https://earthquake.usgs.gov");
    const keys = [...parsed.searchParams.keys()].map((k) => k.toLowerCase());
    expect(keys.filter((k) => /key|token|secret|auth/.test(k))).toEqual([]);
    expect(new Headers(init?.headers).has("authorization")).toBe(false);
    expect(init?.credentials).toBeUndefined();
  });

  test("rejects on a non-OK response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
    await expect(adapter.fetch()).rejects.toThrow("500");
  });

  test("rejects on a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    await expect(adapter.fetch()).rejects.toThrow("offline");
  });
});

describe("Tremor Wraiths narration pack", () => {
  test("is valid", () => {
    expect(() => validateNarrationPack(narration)).not.toThrow();
  });

  test("rejects a pack with a missing list", () => {
    const broken = structuredClone(narration) as unknown as { locales: Record<string, Record<string, unknown>> };
    delete broken.locales.ar.wrathful;
    expect(() => validateNarrationPack(broken)).toThrow(/ar/);
  });

  test("rejects a pack with an empty list", () => {
    const broken = structuredClone(narration) as unknown as { locales: Record<string, Record<string, unknown>> };
    broken.locales.en.error = [];
    expect(() => validateNarrationPack(broken)).toThrow(/error/);
  });
});
