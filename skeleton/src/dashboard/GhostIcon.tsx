import type { Severity } from "../adapter/types";

export interface GhostIconProps {
  severity: Severity;
  /** Rendered size in px. Defaults to 72. */
  size?: number;
}

const BODY = "M12 58V30C12 16 21 7 32 7s20 9 20 23v28l-6-5-7 5-7-5-7 5-7-5z";
const BODY_SPIKY = "M12 58V34L8 18l11 7 5-14 8 10 8-10 5 14 11-7-4 16v24l-6-5-7 5-7-5-7 5-7-5z";

/** Face details per severity. Eyes and mouth are drawn in the theme background color. */
function Face({ severity }: { severity: Severity }) {
  switch (severity) {
    case "calm":
      return (
        <g fill="none" stroke="var(--hk-bg)" strokeWidth="3" strokeLinecap="round">
          <path d="M20 29q4-5 8 0M36 29q4-5 8 0" />
          <path d="M25 38q7 7 14 0" />
        </g>
      );
    case "uneasy":
      return (
        <g>
          <circle cx="25" cy="30" r="4.5" fill="var(--hk-bg)" />
          <circle cx="41" cy="30" r="4.5" fill="var(--hk-bg)" />
          <circle cx="27" cy="30" r="1.8" fill="currentColor" />
          <circle cx="43" cy="30" r="1.8" fill="currentColor" />
          <path
            d="M24 42q4-3 8 0t8 0"
            fill="none"
            stroke="var(--hk-bg)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      );
    case "restless":
      return (
        <g>
          <circle cx="24" cy="28" r="6" fill="var(--hk-bg)" />
          <circle cx="42" cy="28" r="6" fill="var(--hk-bg)" />
          <circle cx="24" cy="28" r="2" fill="currentColor" />
          <circle cx="42" cy="28" r="2" fill="currentColor" />
          <ellipse cx="33" cy="42" rx="4" ry="5" fill="var(--hk-bg)" />
        </g>
      );
    case "angry":
      return (
        <g>
          <path d="M18 22l13 6M48 22L35 28" stroke="var(--hk-bg)" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="25" cy="32" r="3.5" fill="var(--hk-bg)" />
          <circle cx="41" cy="32" r="3.5" fill="var(--hk-bg)" />
          <path
            d="M24 46q9-8 18 0"
            fill="none"
            stroke="var(--hk-bg)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      );
    case "wrathful":
      return (
        <g>
          <path d="M16 24l15 7M50 24L35 31" stroke="var(--hk-bg)" strokeWidth="4" strokeLinecap="round" />
          <path d="M20 34l9 3-9 2zM46 34l-9 3 9 2z" fill="var(--hk-bg)" />
          <path d="M22 44h22l-3 9-4-5-4 5-4-5-4 5z" fill="var(--hk-bg)" />
        </g>
      );
  }
}

/** Decorative ghost, one distinct shape and face per Severity. Colored by the theme's severity color. */
export function GhostIcon({ severity, size = 72 }: GhostIconProps) {
  return (
    <svg
      className="hk-ghost-icon"
      data-severity={severity}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={severity === "wrathful" ? BODY_SPIKY : BODY}
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <Face severity={severity} />
    </svg>
  );
}
