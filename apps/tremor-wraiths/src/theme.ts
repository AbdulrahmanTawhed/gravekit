import type { Theme } from "../../../skeleton/src/theme";

/** Crypt: near-black stone, bone-white text, violet glow and blood-red escalation. */
export const cryptTheme: Theme = {
  name: "crypt",
  cssVariables: {
    "--hk-bg": "#0a0610",
    "--hk-fg": "#eadff5",
    "--hk-accent": "#b36bff",
    "--hk-severity-calm": "#7fd8c4",
    "--hk-severity-uneasy": "#c9e86b",
    "--hk-severity-restless": "#ffc857",
    "--hk-severity-angry": "#ff7a45",
    "--hk-severity-wrathful": "#ff3b5c",
    "--hk-font-family": "Georgia, 'Times New Roman', serif",
    "--hk-space-1": "0.25rem",
    "--hk-space-2": "0.5rem",
    "--hk-space-3": "1rem",
    "--hk-space-4": "1.5rem",
    "--hk-space-5": "2.5rem",
  },
  effects: { fog: true, flicker: true, scanlines: true },
};
