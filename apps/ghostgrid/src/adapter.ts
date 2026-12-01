import { buildOrderedThresholds, type Adapter, type Reading } from "../../../skeleton/src/adapter/types";

export interface City {
  name: string;
  lat: number;
  lon: number;
}

export const DEFAULT_CITIES: readonly City[] = [
  { name: "Cairo", lat: 30.0444, lon: 31.2357 },
  { name: "Mansoura", lat: 31.0409, lon: 31.3785 },
  { name: "Alexandria", lat: 31.2001, lon: 29.9187 },
  { name: "London", lat: 51.5072, lon: -0.1276 },
];

/** Raw payload: the requested cities plus the Open-Meteo response. */
export interface GhostGridRaw {
  cities: City[];
  response: unknown;
}

const ENDPOINT = "https://air-quality-api.open-meteo.com/v1/air-quality";
const RANGE = { min: 0, max: 500 };

/**
 * Parse a city list written as "Name:lat:lon;Name:lat:lon".
 * Invalid entries are skipped. Falls back to DEFAULT_CITIES when nothing is valid.
 */
export function parseCities(text: string | undefined): City[] {
  if (!text) return [...DEFAULT_CITIES];
  const cities: City[] = [];
  for (const part of text.split(";")) {
    const [name, latText, lonText] = part.split(":").map((s) => s.trim());
    const lat = Number(latText);
    const lon = Number(lonText);
    if (
      name &&
      latText !== "" &&
      lonText !== "" &&
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lon) <= 180
    ) {
      cities.push({ name, lat, lon });
    }
  }
  return cities.length > 0 ? cities : [...DEFAULT_CITIES];
}

export function buildUrl(cities: readonly City[]): string {
  const params = new URLSearchParams({
    latitude: cities.map((c) => c.lat).join(","),
    longitude: cities.map((c) => c.lon).join(","),
    current: "european_aqi",
    timezone: "UTC",
  });
  return `${ENDPOINT}?${params.toString()}`;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export function createAdapter(cities: readonly City[] = DEFAULT_CITIES): Adapter<GhostGridRaw> {
  const list = [...cities];
  return {
    sourceName: "Open-Meteo Air Quality",
    valueRange: RANGE,
    async fetch(): Promise<GhostGridRaw> {
      const res = await fetch(buildUrl(list));
      if (!res.ok) throw new Error(`Open-Meteo responded with ${res.status}`);
      return { cities: list, response: await res.json() };
    },
    normalize(raw: GhostGridRaw): Reading[] {
      // Open-Meteo returns an object for one location and an array for several.
      const entries = Array.isArray(raw.response) ? raw.response : [raw.response];
      const readings: Reading[] = [];
      entries.forEach((entry, i) => {
        const city = raw.cities[i];
        if (!city || !isRecord(entry) || !isRecord(entry.current)) return;
        const value = entry.current.european_aqi;
        if (typeof value !== "number" || !Number.isFinite(value)) return;
        const time = entry.current.time;
        const parsed = typeof time === "string" ? new Date(time.endsWith("Z") ? time : `${time}Z`) : null;
        readings.push({
          id: city.name.toLowerCase().replace(/\s+/g, "-"),
          label: city.name,
          value: Math.min(RANGE.max, Math.max(RANGE.min, value)),
          unit: "EAQI",
          timestamp:
            parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString(),
          coordinate: { lat: city.lat, lon: city.lon },
        });
      });
      return readings;
    },
    // European AQI bands: good <20, fair <40, moderate <60, poor <80, very poor beyond.
    hauntRules: buildOrderedThresholds([20, 40, 60, 80]),
  };
}

export const adapter = createAdapter(parseCities(import.meta.env.VITE_GHOSTGRID_CITIES));
