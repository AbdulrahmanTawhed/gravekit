import { afterEach, describe, expect, test, vi } from "vitest";
import fc from "fast-check";
import { runAdapterContractProperties } from "../../../skeleton/src/testing/adapterContract";
import { severityRank } from "../../../skeleton/src/adapter/types";
import { validateNarrationPack } from "../../../skeleton/src/narration/narrator";
import narration from "./narration.json";
import { DEFAULT_CITIES, buildUrl, createAdapter, parseCities, type GhostGridRaw } from "./adapter";

const adapter = createAdapter();

const arbEntry = fc.oneof(
  fc.record({
    current: fc.record({
      time: fc.constant("2025-01-01T00:00"),
      european_aqi: fc.oneof(
        fc.double({ min: -1000, max: 5000, noNaN: true }),
        fc.constant(null),
        fc.constant(Number.NaN),
        fc.constant(Number.POSITIVE_INFINITY),
        fc.string(),
      ),
    }),
  }),
  fc.constant(null),
  fc.constant({}),
  fc.anything(),
);
const arbRaw: fc.Arbitrary<GhostGridRaw> = fc.record({
  cities: fc.constant([...DEFAULT_CITIES]),
  response: fc.oneof(arbEntry, fc.array(arbEntry, { maxLength: 6 }), fc.anything()),
});

runAdapterContractProperties(adapter, arbRaw);

const okPayload = [
  { current: { time: "2025-01-01T12:00", european_aqi: 35 } },
  { current: { time: "2025-01-01T12:00", european_aqi: 85 } },
  { current: { time: "2025-01-01T12:00", european_aqi: 10 } },
  { current: { time: "2025-01-01T12:00", european_aqi: 50 } },
];

describe("GhostGrid adapter mapping", () => {
  test("maps each city to a reading with coordinates", () => {
    const out = adapter.normalize({ cities: [...DEFAULT_CITIES], response: okPayload });
    expect(out.map((r) => r.label)).toEqual(DEFAULT_CITIES.map((c) => c.name));
    expect(out.map((r) => r.value)).toEqual([35, 85, 10, 50]);
    expect(out[0]).toMatchObject({
      id: "cairo",
      unit: "EAQI",
      timestamp: "2025-01-01T12:00:00.000Z",
      coordinate: { lat: 30.0444, lon: 31.2357 },
    });
  });

  test("includes Cairo and Mansoura by default", () => {
    const names = DEFAULT_CITIES.map((c) => c.name);
    expect(names).toContain("Cairo");
    expect(names).toContain("Mansoura");
  });

  test("accepts a single-object response for one city", () => {
    const out = adapter.normalize({ cities: [DEFAULT_CITIES[0]], response: okPayload[0] });
    expect(out).toHaveLength(1);
  });

  test("clamps out-of-range values", () => {
    const out = adapter.normalize({
      cities: DEFAULT_CITIES.slice(0, 2),
      response: [
        { current: { european_aqi: 9999 } },
        { current: { european_aqi: -5 } },
      ],
    });
    expect(out.map((r) => r.value)).toEqual([500, 0]);
  });

  test("maps AQI bands to severities", () => {
    const cases: [number, string][] = [
      [0, "calm"],
      [19.9, "calm"],
      [20, "uneasy"],
      [40, "restless"],
      [60, "angry"],
      [80, "wrathful"],
      [500, "wrathful"],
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

describe("GhostGrid bad or missing data", () => {
  test.each([null, undefined, 42, "text", {}, [], [null], { current: null }, { current: {} }])(
    "returns no readings for %j",
    (response) => {
      expect(adapter.normalize({ cities: [...DEFAULT_CITIES], response })).toEqual([]);
    },
  );

  test("omits records with missing, non-finite or non-numeric values", () => {
    const out = adapter.normalize({
      cities: [...DEFAULT_CITIES],
      response: [
        { current: { european_aqi: null } },
        { current: { european_aqi: "12" } },
        { current: { european_aqi: Number.NaN } },
        { current: { european_aqi: 33 } },
      ],
    });
    expect(out).toHaveLength(1);
    expect(out[0].label).toBe("London");
  });

  test("ignores entries beyond the requested cities", () => {
    const out = adapter.normalize({ cities: [DEFAULT_CITIES[0]], response: okPayload });
    expect(out).toHaveLength(1);
  });

  test("falls back to a valid timestamp when time is bad", () => {
    const out = adapter.normalize({
      cities: [DEFAULT_CITIES[0]],
      response: [{ current: { time: "nope", european_aqi: 10 } }],
    });
    expect(Number.isNaN(Date.parse(out[0].timestamp))).toBe(false);
  });

  test("parseCities skips invalid entries and falls back to defaults", () => {
    expect(parseCities("Cairo:30:31;Bad:x:y;Far:95:0;:1:2")).toEqual([{ name: "Cairo", lat: 30, lon: 31 }]);
    expect(parseCities("garbage")).toEqual([...DEFAULT_CITIES]);
    expect(parseCities(undefined)).toEqual([...DEFAULT_CITIES]);
    expect(parseCities("A::")).toEqual([...DEFAULT_CITIES]);
  });
});

describe("GhostGrid fetch (mocked)", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("sends no API key, credential or Authorization header", async () => {
    const mock = vi.fn(async () => new Response(JSON.stringify(okPayload), { status: 200 }));
    vi.stubGlobal("fetch", mock);
    const raw = await adapter.fetch();
    expect(raw.response).toEqual(okPayload);
    expect(mock).toHaveBeenCalledTimes(1);
    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit | undefined];
    const parsed = new URL(url);
    expect(parsed.origin).toBe("https://air-quality-api.open-meteo.com");
    const keys = [...parsed.searchParams.keys()].map((k) => k.toLowerCase());
    expect(keys.filter((k) => /key|token|secret|auth|apikey/.test(k))).toEqual([]);
    const headers = new Headers(init?.headers);
    expect(headers.has("authorization")).toBe(false);
    expect(init?.credentials).toBeUndefined();
    expect(url).toBe(buildUrl(DEFAULT_CITIES));
  });

  test("rejects on a non-OK response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    await expect(adapter.fetch()).rejects.toThrow("503");
  });

  test("rejects on a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    await expect(adapter.fetch()).rejects.toThrow("offline");
  });
});

describe("GhostGrid narration pack", () => {
  test("is valid", () => {
    expect(() => validateNarrationPack(narration)).not.toThrow();
  });

  test("rejects a pack with a missing list", () => {
    const broken = structuredClone(narration) as { locales: Record<string, Record<string, unknown>> };
    delete broken.locales.ar.error;
    expect(() => validateNarrationPack(broken)).toThrow(/ar/);
  });

  test("rejects a pack with an empty list", () => {
    const broken = structuredClone(narration) as { locales: Record<string, Record<string, unknown>> };
    broken.locales.en.calm = [];
    expect(() => validateNarrationPack(broken)).toThrow(/en/);
  });
});
