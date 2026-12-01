import type { Reading } from "../adapter/types";

export interface CacheEntry {
  readings: Reading[];
  retrievedAt: string; // ISO 8601
}

export function cacheKey(sourceName: string): string {
  return `hauntkit:cache:${sourceName}`;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function isReading(v: unknown): v is Reading {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  if (
    typeof r.id !== "string" ||
    typeof r.label !== "string" ||
    !isFiniteNumber(r.value) ||
    typeof r.unit !== "string" ||
    typeof r.timestamp !== "string"
  ) {
    return false;
  }
  if (r.coordinate !== undefined) {
    const c = r.coordinate as Record<string, unknown> | null;
    if (typeof c !== "object" || c === null || !isFiniteNumber(c.lat) || !isFiniteNumber(c.lon)) {
      return false;
    }
  }
  return true;
}

function isCacheEntry(v: unknown): v is CacheEntry {
  if (typeof v !== "object" || v === null) return false;
  const e = v as Record<string, unknown>;
  return typeof e.retrievedAt === "string" && Array.isArray(e.readings) && e.readings.every(isReading);
}

/** Best-effort save. Quota and storage errors are swallowed. */
export function saveToCache(sourceName: string, entry: CacheEntry): void {
  try {
    localStorage.setItem(cacheKey(sourceName), JSON.stringify(entry));
  } catch {
    // Caching is an optimization, not a requirement.
  }
}

/** Returns null when the entry is absent, corrupt or has the wrong shape. Bad entries are removed. */
export function loadFromCache(sourceName: string): CacheEntry | null {
  const key = cacheKey(sourceName);
  try {
    const text = localStorage.getItem(key);
    if (text === null) return null;
    const parsed: unknown = JSON.parse(text);
    if (isCacheEntry(parsed)) return parsed;
  } catch {
    // Fall through to discard.
  }
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors.
  }
  return null;
}
