import type { Reading, Severity } from "../adapter/types";
import type { Locale } from "../i18n/locale";
import { pickLine, type NarrationPack } from "../narration/narrator";
import { GhostMarker } from "./GhostMarker";

export interface ListViewProps {
  readings: Reading[];
  getSeverity: (value: number) => Severity;
  narrationPack: NarrationPack;
  locale: Locale;
}

export function ListView({ readings, getSeverity, narrationPack, locale }: ListViewProps) {
  return (
    <ul className="hk-list">
      {readings.map((reading, index) => {
        const severity = getSeverity(reading.value);
        return (
          <li key={reading.id} className="hk-item" data-severity={severity}>
            <strong className="hk-label">
              <bdi dir="ltr">{reading.label}</bdi>
            </strong>
            <span className="hk-value">
              <bdi dir="ltr">
                {reading.value} {reading.unit}
              </bdi>
            </span>
            <GhostMarker severity={severity} locale={locale} />
            <em className="hk-guide">{pickLine(narrationPack, locale, severity, index)}</em>
          </li>
        );
      })}
    </ul>
  );
}
