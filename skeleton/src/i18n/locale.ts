export type Locale = "en" | "ar";
export const LOCALES: readonly Locale[] = ["en", "ar"];

export const LOCALE_STORAGE_KEY = "hauntkit:locale";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}

/** Read the persisted Locale, or null when absent, invalid or storage is unavailable. */
export function loadLocale(): Locale | null {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Persisting the choice is best effort.
  }
}

export function localeDirection(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}
