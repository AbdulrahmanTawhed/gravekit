# HauntKit skeleton

Shared React + Vite + TypeScript code for haunted open-data dashboards.
An app is exactly three files: an **Adapter**, a **Theme** and a **Narration_Pack** (JSON).
Use keyless open data only, and never put secrets in code.

## Create a new app

Make `apps/my-app/` with its own `package.json`, `vite.config.ts` and `tsconfig.json` (copy them from `apps/ghostgrid`). Then add:

**`src/adapter.ts`**

```ts
import { buildOrderedThresholds, type Adapter, type Reading } from "../../../skeleton/src/adapter/types";

interface Raw { items: { id: string; name: string; v: unknown }[] }

export const adapter: Adapter<Raw> = {
  sourceName: "My open data",
  valueRange: { min: 0, max: 100 },
  async fetch() {
    const res = await fetch("https://example.org/data.json"); // no API key
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  },
  normalize(raw): Reading[] {
    return raw.items
      .filter((i) => typeof i.v === "number" && Number.isFinite(i.v)) // omit invalid records
      .map((i) => ({
        id: i.id,
        label: i.name,
        value: Math.min(100, Math.max(0, i.v as number)), // clamp to valueRange
        unit: "pts",
        timestamp: new Date().toISOString(),
      }));
  },
  hauntRules: buildOrderedThresholds([20, 40, 60, 80]),
};
```

**`src/theme.ts`**

```ts
import type { Theme } from "../../../skeleton/src/theme";

export const myTheme: Theme = {
  name: "my-theme",
  cssVariables: {
    "--hk-bg": "#0a0a0f", "--hk-fg": "#e8e8f0", "--hk-accent": "#b48cff",
    "--hk-severity-calm": "#6bff9a", "--hk-severity-uneasy": "#d8ff4a",
    "--hk-severity-restless": "#ffd23f", "--hk-severity-angry": "#ff8a3d",
    "--hk-severity-wrathful": "#ff5fd2",
    "--hk-font-family": "ui-monospace, monospace",
    "--hk-space-1": "0.25rem", "--hk-space-2": "0.5rem", "--hk-space-3": "1rem",
    "--hk-space-4": "1.5rem", "--hk-space-5": "2.5rem",
  },
  effects: { fog: true, flicker: true, scanlines: true },
};
```

**`src/narration.json`**: copy `src/sample/samplePack.json` and rewrite the lines. Each locale (`en`, `ar`) needs a non-empty list for `calm`, `uneasy`, `restless`, `angry`, `wrathful`, `empty` and `error`.

**`src/App.tsx`**

```tsx
import { Dashboard } from "../../../skeleton/src/dashboard/Dashboard";
import { validateNarrationPack } from "../../../skeleton/src/narration/narrator";
import { adapter } from "./adapter";
import narrationJson from "./narration.json";
import { myTheme } from "./theme";

export const App = () => (
  <Dashboard adapter={adapter} theme={myTheme} narrationPack={validateNarrationPack(narrationJson)} locale="en" />
);
```

## Commands

Run these in `/skeleton` (or in an app folder):

```
npm install
npm run dev      # dev server
npm test         # single run, exits with a pass/fail code
npm run build    # type-check, then static build into dist/
```

## Rules every app must satisfy

- **Value_Range**: `normalize` returns values inside `valueRange`, and omits records whose value is missing or not finite.
- **Haunt_Rules monotonicity**: `hauntRules` always returns a valid Severity, and a larger value never gives a lower Severity. `buildOrderedThresholds` guarantees this.
- **Narration_Pack validation**: `validateNarrationPack` must accept the pack. It names the locale and list that are wrong.
- Check the first two with `runAdapterContractProperties(adapter, arbRaw)` from `src/testing/adapterContract.ts`.
