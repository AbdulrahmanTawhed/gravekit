import type { Theme } from "../../../skeleton/src/theme";

/** Frankenstein: retro green phosphor terminal, bolt-yellow and stitched-purple accents. */
export const frankensteinTheme: Theme = {
  name: "frankenstein",
  cssVariables: {
    "--hk-bg": "#050a06",
    "--hk-fg": "#b8ffb0",
    "--hk-accent": "#9dff3c",
    "--hk-severity-calm": "#6bff9a",
    "--hk-severity-uneasy": "#d8ff4a",
    "--hk-severity-restless": "#ffd23f",
    "--hk-severity-angry": "#ff8a3d",
    "--hk-severity-wrathful": "#ff5fd2",
    "--hk-font-family": "'Lucida Console', 'Courier New', ui-monospace, monospace",
    "--hk-space-1": "0.25rem",
    "--hk-space-2": "0.5rem",
    "--hk-space-3": "1rem",
    "--hk-space-4": "1.5rem",
    "--hk-space-5": "2.5rem",
  },
  effects: { fog: true, flicker: true, scanlines: true },
};
