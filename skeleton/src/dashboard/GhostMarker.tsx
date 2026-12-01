import type { Severity } from "../adapter/types";
import type { Locale } from "../i18n/locale";
import { severityName } from "../i18n/strings";

/** One distinct shape per Severity, so meaning never depends on color alone. */
export const SEVERITY_GLYPHS: Record<Severity, string> = {
  calm: "●",
  uneasy: "◐",
  restless: "◑",
  angry: "▲",
  wrathful: "✴",
};

export interface GhostMarkerProps {
  severity: Severity;
  locale: Locale;
}

/** Severity marker with a shape glyph and a visible text label. */
export function GhostMarker({ severity, locale }: GhostMarkerProps) {
  return (
    <span className="hk-marker" data-severity={severity}>
      <span className="hk-marker-glyph" aria-hidden="true">
        {SEVERITY_GLYPHS[severity]}
      </span>{" "}
      <span className="hk-marker-label">{severityName(locale, severity)}</span>
    </span>
  );
}
