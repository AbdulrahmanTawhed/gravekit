import { SEVERITIES, type Severity } from "../adapter/types";
import { LOCALES, type Locale } from "../i18n/locale";

export interface NarrationLocale {
  calm: string[];
  uneasy: string[];
  restless: string[];
  angry: string[];
  wrathful: string[];
  empty: string[];
  error: string[];
}

export interface NarrationPack {
  locales: {
    en: NarrationLocale;
    ar: NarrationLocale;
  };
}

export type NarrationKey = Severity | "empty" | "error";

export const NARRATION_KEYS: readonly NarrationKey[] = [...SEVERITIES, "empty", "error"];

export class NarrationPackError extends Error {
  readonly locale: string;
  readonly list: string;
  constructor(locale: string, list: string, detail: string) {
    super(`Narration pack invalid at locale "${locale}", list "${list}": ${detail}`);
    this.name = "NarrationPackError";
    this.locale = locale;
    this.list = list;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validates a pack and returns it typed. Throws NarrationPackError naming the offending locale and list. */
export function validateNarrationPack(pack: unknown): NarrationPack {
  if (!isRecord(pack) || !isRecord(pack.locales)) {
    throw new NarrationPackError("(root)", "locales", "pack must be an object with a `locales` object");
  }
  const locales = pack.locales;
  for (const locale of LOCALES) {
    const entry = locales[locale];
    if (!isRecord(entry)) {
      throw new NarrationPackError(locale, "(locale)", "locale is missing");
    }
    for (const key of NARRATION_KEYS) {
      const list = entry[key];
      if (!Array.isArray(list)) {
        throw new NarrationPackError(locale, key, "list is missing or not an array");
      }
      if (!list.some((line) => typeof line === "string" && line.trim().length > 0)) {
        throw new NarrationPackError(locale, key, "list needs at least one non-empty string");
      }
      if (!list.every((line) => typeof line === "string")) {
        throw new NarrationPackError(locale, key, "list must contain only strings");
      }
    }
  }
  return pack as unknown as NarrationPack;
}

/** Deterministic: lines[seed mod length]. The same arguments always give the same line. */
export function pickLine(pack: NarrationPack, locale: Locale, key: NarrationKey, seed: number): string {
  const lines = pack.locales[locale][key];
  if (lines.length === 0) {
    throw new NarrationPackError(locale, key, "list is empty");
  }
  const index = ((Math.trunc(seed) % lines.length) + lines.length) % lines.length;
  return lines[index];
}

export function printNarrationPack(pack: NarrationPack): string {
  return JSON.stringify(pack);
}

export function parseNarrationPack(text: string): NarrationPack {
  return validateNarrationPack(JSON.parse(text));
}
