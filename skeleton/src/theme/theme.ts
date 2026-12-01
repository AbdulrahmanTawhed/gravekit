import type { CSSProperties } from "react";

export interface Theme {
  name: string;
  cssVariables: Record<string, string>; // --hk-bg, --hk-fg, --hk-accent, --hk-severity-calm, ...
  effects: {
    fog: boolean;
    flicker: boolean;
    scanlines: boolean;
  };
}

/** CSS variable keys every Theme must declare. */
export const REQUIRED_THEME_VARIABLES = [
  "--hk-bg",
  "--hk-fg",
  "--hk-accent",
  "--hk-severity-calm",
  "--hk-severity-uneasy",
  "--hk-severity-restless",
  "--hk-severity-angry",
  "--hk-severity-wrathful",
  "--hk-font-family",
  "--hk-space-1",
  "--hk-space-2",
  "--hk-space-3",
  "--hk-space-4",
  "--hk-space-5",
] as const;

export function themeToCssVars(theme: Theme): CSSProperties {
  return { ...theme.cssVariables } as CSSProperties;
}

/** Dark CRT/gothic sample theme with high contrast. */
export const sampleTheme: Theme = {
  name: "sample-crt",
  cssVariables: {
    "--hk-bg": "#0a0d0b",
    "--hk-fg": "#d4f5dc",
    "--hk-accent": "#7dff9b",
    "--hk-severity-calm": "#6ee7a0",
    "--hk-severity-uneasy": "#e6e36a",
    "--hk-severity-restless": "#ffb454",
    "--hk-severity-angry": "#ff7a6b",
    "--hk-severity-wrathful": "#ff6b9a",
    "--hk-font-family": "'Courier New', ui-monospace, monospace",
    "--hk-space-1": "0.25rem",
    "--hk-space-2": "0.5rem",
    "--hk-space-3": "1rem",
    "--hk-space-4": "1.5rem",
    "--hk-space-5": "2.5rem",
  },
  effects: { fog: true, flicker: true, scanlines: true },
};
