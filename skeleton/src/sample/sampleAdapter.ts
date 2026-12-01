import { buildOrderedThresholds, type Adapter, type Reading } from "../adapter/types";

export interface SampleRecord {
  id: string;
  name: string;
  /** Intentionally untyped: real feeds contain missing and malformed values. */
  value?: unknown;
  lat?: number;
  lon?: number;
}

export interface SamplePayload {
  retrievedAt: string;
  records: SampleRecord[];
}

const STATIC_PAYLOAD: SamplePayload = {
  retrievedAt: "2024-10-31T00:00:00.000Z",
  records: [
    { id: "crypt", name: "The Crypt", value: 12, lat: 30.04, lon: 31.23 },
    { id: "attic", name: "The Attic", value: 85, lat: 31.04, lon: 31.38 },
    { id: "cellar", name: "The Cellar", value: 160 },
    { id: "tower", name: "The Tower", value: 320 },
    { id: "void", name: "The Void", value: null },
  ],
};

const RANGE = { min: 0, max: 500 };

/** Fixture Adapter: local static payload, no network, no keys. */
export const sampleAdapter: Adapter<SamplePayload> = {
  sourceName: "sample",
  valueRange: RANGE,
  fetch: () => Promise.resolve(STATIC_PAYLOAD),
  normalize(raw: SamplePayload): Reading[] {
    const readings: Reading[] = [];
    for (const rec of raw.records) {
      if (typeof rec.value !== "number" || !Number.isFinite(rec.value)) continue;
      const reading: Reading = {
        id: rec.id,
        label: rec.name,
        value: Math.min(RANGE.max, Math.max(RANGE.min, rec.value)),
        unit: "ecto",
        timestamp: raw.retrievedAt,
      };
      if (typeof rec.lat === "number" && typeof rec.lon === "number") {
        reading.coordinate = { lat: rec.lat, lon: rec.lon };
      }
      readings.push(reading);
    }
    return readings;
  },
  hauntRules: buildOrderedThresholds([50, 100, 200, 300]),
};
