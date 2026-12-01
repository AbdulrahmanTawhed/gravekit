import { buildOrderedThresholds, type Adapter, type Reading } from "../../../skeleton/src/adapter/types";

/** Magnitude 2.5+ earthquakes from the last day. USGS needs no key. */
export const FEED_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";

// USGS magnitudes can dip below zero for tiny quakes; 10 is the practical ceiling.
const RANGE = { min: -2, max: 10 };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function finite(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function createAdapter(feedUrl: string = FEED_URL): Adapter<unknown> {
  return {
    // The Dashboard shows sourceName as its title and uses it as the cache key.
    sourceName: "Tremor Wraiths",
    valueRange: RANGE,
    async fetch(): Promise<unknown> {
      const res = await fetch(feedUrl);
      if (!res.ok) throw new Error(`USGS responded with ${res.status}`);
      return res.json();
    },
    normalize(raw: unknown): Reading[] {
      if (!isRecord(raw) || !Array.isArray(raw.features)) return [];
      const readings: Reading[] = [];
      raw.features.forEach((feature: unknown, i: number) => {
        if (!isRecord(feature) || !isRecord(feature.properties)) return;
        const mag = feature.properties.mag;
        if (!finite(mag)) return;

        const coords = isRecord(feature.geometry) ? feature.geometry.coordinates : undefined;
        const lon = Array.isArray(coords) ? coords[0] : undefined;
        const lat = Array.isArray(coords) ? coords[1] : undefined;
        const hasCoordinate = finite(lat) && finite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

        const time = feature.properties.time;
        const date = finite(time) ? new Date(time) : null;
        const place = feature.properties.place;

        readings.push({
          id: typeof feature.id === "string" && feature.id ? feature.id : `quake-${i}`,
          label: typeof place === "string" && place ? place : "Unknown location",
          value: Math.min(RANGE.max, Math.max(RANGE.min, mag)),
          unit: "M",
          timestamp: date && !Number.isNaN(date.getTime()) ? date.toISOString() : new Date().toISOString(),
          ...(hasCoordinate ? { coordinate: { lat, lon } } : {}),
        });
      });
      return readings;
    },
    // Magnitude bands: minor <3, light <4.5, moderate <6, strong <7, major beyond.
    hauntRules: buildOrderedThresholds([3, 4.5, 6, 7]),
  };
}

export const adapter = createAdapter();
