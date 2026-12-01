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
  lastUpdated: "Last updated",
  liveDataFrom: "Live data from",
  justNow: "just now",
  footerSource: "Data source",
  footerDisclaimer: "Not medical or safety advice. For fun and awareness only.",
  footerGithub: "GitHub",
  footerBuiltWith: "Built with Kiro",
  errorTitle: "The ghost dropped the data",
  errorBody: "Something spooky blocked the connection. Check your network and try again.",
  skeletonLabel: "Loading readings",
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
  lastUpdated: "آخر تحديث",
  liveDataFrom: "بيانات مباشرة من",
  justNow: "الآن",
  footerSource: "مصدر البيانات",
  footerDisclaimer: "ليست نصيحة طبية أو أمنية. للمتعة والتوعية فقط.",
  footerGithub: "جيت هاب",
  footerBuiltWith: "بُني باستخدام Kiro",
  errorTitle: "الشبح أسقط البيانات",
  errorBody: "شيء مخيف قطع الاتصال. تحقق من الشبكة وحاول مرة أخرى.",
  skeletonLabel: "جارٍ تحميل القراءات",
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
