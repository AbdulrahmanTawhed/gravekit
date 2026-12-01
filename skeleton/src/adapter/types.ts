export type Severity = "calm" | "uneasy" | "restless" | "angry" | "wrathful";

export const SEVERITIES: readonly Severity[] = ["calm", "uneasy", "restless", "angry", "wrathful"];

export interface ValueRange {
  min: number;
  max: number;
}

export interface Reading {
  id: string;
  label: string;
  value: number;
  unit: string;
  timestamp: string; // ISO 8601
  coordinate?: { lat: number; lon: number };
}

export interface Adapter<TRaw = unknown> {
  sourceName: string;
  valueRange: ValueRange;
  fetch(): Promise<TRaw>;
  normalize(raw: TRaw): Reading[];
  hauntRules(value: number): Severity;
}

/** Index of a Severity in the ordered list calm < uneasy < restless < angry < wrathful. */
export function severityRank(severity: Severity): number {
  return SEVERITIES.indexOf(severity);
}

/**
 * Build a monotonic hauntRules function from four ascending breakpoints.
 * value < b0 -> calm, < b1 -> uneasy, < b2 -> restless, < b3 -> angry, otherwise wrathful.
 */
export function buildOrderedThresholds(breakpoints: number[]): (value: number) => Severity {
  if (breakpoints.length !== 4) {
    throw new Error("buildOrderedThresholds needs exactly four breakpoints");
  }
  for (let i = 0; i < breakpoints.length; i++) {
    if (!Number.isFinite(breakpoints[i]) || (i > 0 && breakpoints[i] < breakpoints[i - 1])) {
      throw new Error("buildOrderedThresholds needs finite, ascending breakpoints");
    }
  }
  const bps = [...breakpoints];
  return (value: number): Severity => {
    for (let i = 0; i < bps.length; i++) {
      if (value < bps[i]) return SEVERITIES[i];
    }
    return SEVERITIES[4];
  };
}
