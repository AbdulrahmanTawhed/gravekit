import type { Severity } from "../adapter/types";
import type { Locale } from "./locale";

const en = {
  loading: "Summoning the spirits...",
  refresh: "Refresh",
  retry: "Retry",
  offlineNotice: "You are offline. Showing the last known readings from",
  viewSwitch: "Choose a view",
  viewList: "List",
  viewMap: "Map",
  localeSwitch: "العربية",
  mapUnavailable: "The map is haunted and unreachable. Showing the list instead.",
  announceLoading: "Loading readings",
  announceReady: "Readings updated",
  announceEmpty: "No readings available",
  announceOffline: "Offline. Showing cached readings",
  announceError: "Could not load readings",
  severityCalm: "Calm",
  severityUneasy: "Uneasy",
  severityRestless: "Restless",
  severityAngry: "Angry",
  severityWrathful: "Wrathful",
};

export type StringKey = keyof typeof en;
export type Catalog = Record<StringKey, string>;

const ar: Catalog = {
  loading: "جارٍ استدعاء الأرواح...",
  refresh: "تحديث",
  retry: "إعادة المحاولة",
  offlineNotice: "أنت غير متصل. نعرض آخر القراءات المعروفة من",
  viewSwitch: "اختر طريقة العرض",
  viewList: "قائمة",
  viewMap: "خريطة",
  localeSwitch: "English",
  mapUnavailable: "الخريطة مسكونة ولا يمكن الوصول إليها. نعرض القائمة بدلاً منها.",
  announceLoading: "جارٍ تحميل القراءات",
  announceReady: "تم تحديث القراءات",
  announceEmpty: "لا توجد قراءات",
  announceOffline: "غير متصل. نعرض القراءات المخزنة",
  announceError: "تعذّر تحميل القراءات",
  severityCalm: "هادئ",
  severityUneasy: "قلق",
  severityRestless: "مضطرب",
  severityAngry: "غاضب",
  severityWrathful: "ساخط",
};

export const strings: Record<Locale, Catalog> = { en, ar };

/** Look up a string, falling back to English when the locale lacks the key. */
export function translate(
  catalogs: Record<Locale, Partial<Catalog>>,
  locale: Locale,
  key: StringKey,
): string {
  return catalogs[locale]?.[key] ?? catalogs.en[key] ?? key;
}

export function t(locale: Locale, key: StringKey): string {
  return translate(strings, locale, key);
}

const SEVERITY_KEYS: Record<Severity, StringKey> = {
  calm: "severityCalm",
  uneasy: "severityUneasy",
  restless: "severityRestless",
  angry: "severityAngry",
  wrathful: "severityWrathful",
};

export function severityName(locale: Locale, severity: Severity): string {
  return t(locale, SEVERITY_KEYS[severity]);
}
