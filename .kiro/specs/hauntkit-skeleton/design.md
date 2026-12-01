# Design Document

## Overview

GraveKit is a monorepo-style skeleton that lets a developer ship a new haunted open-data dashboard by writing exactly three files: an **Adapter**, a **Theme**, and a **Narration_Pack** (JSON). The Skeleton (`/skeleton`) owns everything else: the Adapter contract, a reusable Theme package with CSS variables and three CSS-driven effects (Fog, Flicker, Scanlines), a Narrator that deterministically picks lines from a Narration_Pack, a Dashboard shell with List_View and Map_View, loading/error/empty/offline-cached state handling with a `localStorage` Cache, English/Arabic (RTL) strings, and accessibility/reduced-motion support throughout.

Two reference apps prove the contract: **GhostGrid** (`/apps/ghostgrid`, Open-Meteo air quality for a configurable city list including Cairo and Mansoura) and **Tremor Wraiths** (`/apps/tremor-wraiths`, USGS earthquakes). Both are static Vite builds deployable to Vercel or Netlify, with no secrets and no paid/keyed APIs.

Key decisions carried into this design:

- **Map provider**: Leaflet + OpenStreetMap raster tiles. Both are free and keyless, satisfying the "no paid runtime APIs" constraint. OpenStreetMap's tile usage policy requires visible attribution, which the Map_View renders as part of Leaflet's attribution control (mirrored for RTL).
- **Map loading**: The Map_View's code (Leaflet, `react-leaflet` or a thin wrapper, and Leaflet's CSS) is loaded via dynamic `import()` only when the user first switches to Map_View. If that import rejects, or tiles cannot be reached while offline, the Dashboard falls back to List_View with a Ghost_Guide notice, and the List_View/Map_View switch control remains usable so the user can retry.
- **Documentation**: The canonical README lives at `/skeleton/README.md` (Requirement 10). The root `/README.md` gets a short pointer link to it so a visitor landing on the repo root finds the real instructions in one click.

### Research notes

- **Leaflet + OSM tiles**: Leaflet is a long-standing, dependency-light mapping library; the standard OSM raster tile endpoint (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) is keyless but requires attribution text/link per the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) — reasonable for a low-traffic demo/skeleton project, and Leaflet's `L.tileLayer(...).addTo(map)` with an `attribution` option handles this directly.
- **Dynamic import + fallback pattern**: `React.lazy` combined with an `ErrorBoundary` is the standard way to catch a failed dynamic `import()` in React; a plain `import()` inside an async effect with a `try/catch` is simpler to unit-test and avoids pulling in Suspense semantics for a single optional view, so the design uses the latter (see Components and Interfaces).
- **fast-check**: a mature property-based testing library for TypeScript/JavaScript that integrates directly with Vitest's `test`/`it`, supporting custom arbitraries for structured data (readings, payloads) and a configurable `numRuns` — used to satisfy the ≥100-iteration requirement (Requirement 8.7).

## Architecture

```mermaid
graph TD
    subgraph App["App (e.g. /apps/ghostgrid)"]
        AdapterImpl[Adapter instance]
        ThemeImpl[Theme instance]
        PackImpl[Narration_Pack JSON]
        AppRoot[App entry: renders Dashboard]
    end

    subgraph Skeleton["/skeleton"]
        DashboardShell[Dashboard shell]
        Narrator[Narrator]
        CacheMod[Cache module]
        StringsCatalog[Strings_Catalog en/ar]
        ThemePkg[Theme package: CSS vars + effects]
        MapModule["Map_View (lazy-loaded)"]
        ListModule[List_View]
        AdapterIface[Adapter_Interface types]
    end

    AdapterImpl -- implements --> AdapterIface
    AppRoot --> DashboardShell
    DashboardShell -- fetch/normalize --> AdapterImpl
    DashboardShell --> Narrator
    Narrator --> PackImpl
    DashboardShell --> CacheMod
    DashboardShell --> StringsCatalog
    DashboardShell --> ThemeImpl
    ThemeImpl -. extends .-> ThemePkg
    DashboardShell --> ListModule
    DashboardShell -. dynamic import .-> MapModule
    MapModule -. on failure .-> ListModule
```

**Data flow for a refresh cycle:**

1. Dashboard calls `adapter.fetch()`.
2. On success, Dashboard calls `adapter.normalize(raw)` to get `Reading[]`, stores `{ readings, retrievedAt }` in the Cache under a per-adapter key, and renders.
3. On failure, Dashboard reads the Cache for that adapter key. If present, it renders cached Readings plus an offline notice with the cache timestamp. If absent, it renders the error state with a retry control.
4. Each Reading's Severity is computed on render via `adapter.hauntRules(reading.value)`, driving Ghost_Marker styling and the Narrator line lookup.

## Components and Interfaces

### Adapter_Interface (`/skeleton/src/adapter/types.ts`)

```ts
export type Severity = "calm" | "uneasy" | "restless" | "angry" | "wrathful";

export interface ValueRange {
  min: number;
  max: number;
}

export interface Reading {
  id: string;
  label: string;
  value: number;
  unit: string;
  timestamp: string; // ISO 8601
  coordinate?: { lat: number; lon: number };
}

export interface Adapter<TRaw = unknown> {
  sourceName: string;
  valueRange: ValueRange;
  fetch(): Promise<TRaw>;
  normalize(raw: TRaw): Reading[];
  hauntRules(value: number): Severity;
}
```

- `normalize` is a pure function: given raw payload, it filters out records with a missing or non-finite numeric value (Req 1.5) and clamps/validates the rest to lie within `valueRange` (Req 1.4) — an Adapter author is expected to derive `Reading.value` such that it already falls in range; the Skeleton's test helper (Requirement 8.8) flags violations rather than silently clamping, so bugs surface instead of being hidden.
- `hauntRules` is pure and total over the declared `valueRange`; the Skeleton ships a shared `buildOrderedThresholds(breakpoints: number[]): (value: number) => Severity` helper so Adapter authors get monotonicity "for free" by supplying four ascending breakpoints, but Adapters may also implement `hauntRules` directly.
- `fetch` performs a plain `fetch()` call to a keyless endpoint; the Skeleton never injects headers containing secrets, and the Adapter contract has no field for an API key.

### Narrator (`/skeleton/src/narration/narrator.ts`)

```ts
export interface NarrationPack {
  locales: {
    en: NarrationLocale;
    ar: NarrationLocale;
  };
}
export interface NarrationLocale {
  calm: string[];
  uneasy: string[];
  restless: string[];
  angry: string[];
  wrathful: string[];
  empty: string[];
  error: string[];
}

export type NarrationKey = Severity | "empty" | "error";

export function validateNarrationPack(pack: unknown): NarrationPack; // throws NarrationPackError naming the missing/invalid list
export function pickLine(pack: NarrationPack, locale: Locale, key: NarrationKey, seed: number): string;
export function printNarrationPack(pack: NarrationPack): string; // JSON.stringify
export function parseNarrationPack(text: string): NarrationPack; // JSON.parse + validateNarrationPack
```

- `pickLine` is deterministic: `lines[seed mod lines.length]` after validating the list is non-empty, so the same `(pack, locale, key, seed)` always returns the same line (Req 3.3) and the returned line always belongs to the requested list (Req 3.2, testable property).
- `validateNarrationPack` checks, for each locale, that all five Severity lists plus `empty` and `error` exist as arrays of at least one non-empty string; on failure it throws an error whose message names the offending locale + list (Req 3.6).
- `printNarrationPack`/`parseNarrationPack` form the round-trip pair for Req 3.8.

### Cache module (`/skeleton/src/cache/cache.ts`)

```ts
export interface CacheEntry {
  readings: Reading[];
  retrievedAt: string; // ISO 8601
}

export function cacheKey(sourceName: string): string; // e.g. `hauntkit:cache:${sourceName}`
export function saveToCache(sourceName: string, entry: CacheEntry): void;
export function loadFromCache(sourceName: string): CacheEntry | null; // null if absent or unparsable; discards bad entries
```

- `loadFromCache` wraps `JSON.parse` in a `try/catch`; on parse failure it calls `localStorage.removeItem` for that key and returns `null`, satisfying Req 5.9 ("discard and continue as if empty").
- `saveToCache`/`loadFromCache` round-trip `Reading[]` exactly (Req 5.8), since Readings are plain JSON-serializable objects (no `Date`/`Map`/etc.).

### Dashboard shell (`/skeleton/src/dashboard/Dashboard.tsx`)

```ts
export interface DashboardProps {
  adapter: Adapter;
  theme: Theme;
  narrationPack: NarrationPack;
  locale: Locale; // "en" | "ar"
  refreshIntervalMs?: number; // default 5 * 60 * 1000
}
```

Internal state machine (one state at a time, driving the `aria-live` announcement text — Req 5.10):

```mermaid
stateDiagram-v2
    [*] --> Loading
    Loading --> Ready: fetch + normalize succeed, readings.length > 0
    Loading --> Empty: fetch + normalize succeed, readings.length == 0
    Loading --> Offline: fetch fails, cache has data
    Loading --> Error: fetch fails, cache empty
    Ready --> Loading: refresh/retry triggered
    Empty --> Loading: refresh/retry triggered
    Offline --> Loading: refresh/retry triggered
    Error --> Loading: refresh/retry triggered
```

- View switch (List_View / Map_View) is independent UI state, not part of this data state machine; it defaults to List_View (Req 9.14 placeholder — see updated Req 4.11–4.14).
- Switching to Map_View for the first time triggers `const mod = await import("./MapView")` inside a `try/catch`; success renders `mod.MapView`, failure sets a `mapUnavailable` flag that (a) renders List_View, (b) shows a Ghost_Guide "map is haunted and unreachable" notice via the Narrator, and (c) keeps the switch control enabled so a later retry can attempt the import again.
- Browser `offline`/`online` events and a failed `fetch` both route through the same Offline state so the offline notice logic in Req 5.3 and 5.7 is unified.
- Severity-driven styling always pairs a text label and a shape (Req 4.7), e.g. a Ghost_Marker renders `●/◐/◑/▲/✴` glyphs per Severity plus the Severity name as text, independent of the Theme's color variables.

### Theme package (`/skeleton/src/theme/`)

```ts
export interface Theme {
  name: string;
  cssVariables: Record<string, string>; // --hk-bg, --hk-fg, --hk-accent, --hk-severity-calm, ...
  effects: {
    fog: boolean;
    flicker: boolean;
    scanlines: boolean;
  };
}
```

- CSS variables are injected as inline styles on the Dashboard root (`style={themeToCssVars(theme)}`); effect components (`<FogEffect/>`, `<FlickerEffect/>`, `<ScanlinesEffect/>`) read a `prefers-reduced-motion` media query via a shared `useReducedMotion()` hook and switch from animated CSS classes to static ones (Req 2.5, 2.6).
- All layout CSS in the Skeleton uses logical properties (`margin-inline-start`, `padding-block`, etc.) so Arabic/RTL mirrors automatically (Req 2.4, 6.8).

### Strings_Catalog (`/skeleton/src/i18n/`)

```ts
export const strings: Record<Locale, Record<StringKey, string>>;
export function t(locale: Locale, key: StringKey): string; // falls back to `en` if missing (Req 6.6)
```

A Vitest test asserts `Object.keys(strings.en)` and `Object.keys(strings.ar)` are set-equal (Req 6.7).

### Map_View (`/skeleton/src/dashboard/MapView.tsx`, lazy module)

```ts
export interface MapViewProps {
  readings: Reading[]; // only those with a coordinate are plotted
  getSeverity: (value: number) => Severity;
  locale: Locale;
}
```

- Built on Leaflet directly (`L.map`, `L.tileLayer` with the OSM tile URL template and `attribution: "© OpenStreetMap contributors"`, `L.marker`/`L.divIcon` per Ghost_Marker).
- The module's top-level side effects (Leaflet CSS import, `L.map(...)` construction) only run once this file is actually imported, keeping it out of the main bundle until needed (Req 4.12).
- Attribution control position mirrors for RTL locales via a logical-property wrapper rather than Leaflet's own `position: 'bottomright'` (which is physical, not logical).

## Data Models

```mermaid
classDiagram
    class Reading {
      +string id
      +string label
      +number value
      +string unit
      +string timestamp
      +Coordinate? coordinate
    }
    class Coordinate {
      +number lat
      +number lon
    }
    class ValueRange {
      +number min
      +number max
    }
    class CacheEntry {
      +Reading[] readings
      +string retrievedAt
    }
    class NarrationPack {
      +NarrationLocale en
      +NarrationLocale ar
    }
    class NarrationLocale {
      +string[] calm
      +string[] uneasy
      +string[] restless
      +string[] angry
      +string[] wrathful
      +string[] empty
      +string[] error
    }
    Reading --> Coordinate
    CacheEntry --> Reading
    NarrationPack --> NarrationLocale
```

- `Severity` is modeled as an ordered enum `["calm","uneasy","restless","angry","wrathful"]`; ordering comparisons for monotonicity (Req 1.7) use the index in this array, exposed as `severityRank(s: Severity): number`.
- `Reading.value` is always a finite number within the owning Adapter's `ValueRange`; this invariant is enforced by `normalize` and checked by the shared property-test helper (Req 8.8), not by a runtime type (keeps the hot render path allocation-free).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Reflection on redundancy:** Requirements 1.3 and 1.6 are subsumed by the more precise properties for 1.4/1.5 and 1.7 respectively (any output satisfying "all values in range" and "monotonic over the range" is necessarily a well-formed list of Readings with valid Severities). Requirements 3.1, 3.5 and 3.6 all describe the same validation contract (pass for well-formed packs, fail naming the bad list otherwise) and are combined into a single Validation property. Requirement 5.7 is folded into the Property for 5.3 because the design routes both the browser offline event and a failed fetch through the same Offline state. Requirement 4.14 is folded into the Property for 4.13 because "List_View is the standing default" is the same invariant as "fallback always lands on List_View." The properties below reflect this consolidation.

### Property 1: Normalized readings stay within range

*For any* raw payload an Adapter's `fetch` could plausibly return, every `Reading` in the list returned by that Adapter's `normalize` function SHALL have a `value` within the Adapter's declared `ValueRange` (inclusive).

**Validates: Requirements 1.4**

### Property 2: Invalid numeric records are omitted

*For any* raw payload containing a mix of records with valid finite numeric values and records with a missing or non-finite numeric value, `normalize` SHALL return a list that excludes every record from the invalid group and includes a Reading for every record from the valid group.

**Validates: Requirements 1.5**

### Property 3: Haunt rules always return a valid Severity

*For any* numeric value within an Adapter's declared `ValueRange`, `hauntRules` SHALL return exactly one of the five defined Severity values.

**Validates: Requirements 1.6**

### Property 4: Haunt rules are monotonic

*For any* two numeric values `a` and `b` within an Adapter's declared `ValueRange` where `a <= b`, the Severity rank returned by `hauntRules(a)` SHALL be less than or equal to the Severity rank returned by `hauntRules(b)`.

**Validates: Requirements 1.7, 9.4, 9.5**

### Property 5: Narration pack validation is precise

*For any* Narration_Pack object, `validateNarrationPack` SHALL succeed only if every locale has all five Severity lists plus `empty` and `error`, each containing at least one non-empty string; *for any* way such a pack is made invalid (a list removed, emptied, or reduced to only blank strings), validation SHALL fail with an error that names the specific locale and list that is missing or invalid.

**Validates: Requirements 3.1, 3.5, 3.6**

### Property 6: Picked lines belong to the requested list

*For any* valid Narration_Pack, Severity-or-state key, Locale, and seed, `pickLine` SHALL return a string that is a member of that pack's list for that key and locale.

**Validates: Requirements 3.2**

### Property 7: Line selection is deterministic

*For any* valid Narration_Pack, key, Locale, and seed, calling `pickLine` twice with identical arguments SHALL return identical results.

**Validates: Requirements 3.3**

### Property 8: Narration pack print/parse round trip

*For any* valid Narration_Pack object, parsing the text produced by `printNarrationPack` SHALL produce an object deeply equal to the original.

**Validates: Requirements 3.8**

### Property 9: List_View shows every Reading's fields

*For any* non-empty list of Readings and a valid Narration_Pack, rendering the List_View SHALL, for each Reading, display its label, value, unit, Severity name, and a Ghost_Guide line for that Reading's Severity.

**Validates: Requirements 4.2**

### Property 10: Map markers match coordinate-bearing readings

*For any* list of Readings, after the Map_View has successfully loaded, it SHALL render exactly one marker for each Reading that has a coordinate and no marker for any Reading without one.

**Validates: Requirements 4.3**

### Property 11: Severity is always distinguishable by text and shape

*For any* of the five Severity values, the rendered Ghost_Marker SHALL include a Severity-specific text label and a Severity-specific shape glyph, and no two Severity values SHALL share the same label-and-glyph pair.

**Validates: Requirements 4.7**

### Property 12: Map failure always falls back to a usable List_View

*For any* reason the Map_Module fails to become visible (the dynamic import rejects, or tiles are unreachable while offline), the Dashboard SHALL end up showing the List_View, displaying a Ghost_Guide notice that the map is unavailable, and keeping the List/Map switch control enabled.

**Validates: Requirements 4.13, 4.14**

### Property 13: Successful fetch is retrievable from the cache

*For any* source name and list of Readings produced by a successful fetch+normalize cycle, loading the Cache entry for that source name immediately afterward SHALL return those Readings and a retrieval timestamp.

**Validates: Requirements 5.2**

### Property 14: Cached readings and timestamp surface on fetch failure

*For any* Cache entry (Readings plus a retrieval timestamp) already stored for an Adapter's source name, if that Adapter's `fetch` subsequently fails or the browser reports it is offline, the Dashboard SHALL render exactly those cached Readings together with an offline notice that shows that entry's timestamp.

**Validates: Requirements 5.3, 5.7**

### Property 15: Cache save/load round trip

*For any* list of Readings (including Readings with and without a coordinate, unicode labels, and extreme-but-finite numeric values) and a retrieval timestamp, saving them to the Cache for a given source name and then loading that Cache entry SHALL return Readings and a timestamp deeply equal to the originals.

**Validates: Requirements 5.8**

### Property 16: Corrupt cache entries are discarded, never thrown

*For any* string stored under a Cache key that is not valid JSON or does not match the expected `CacheEntry` shape, `loadFromCache` SHALL return `null` without throwing, and SHALL remove that entry so later reads also return `null`.

**Validates: Requirements 5.9**

### Property 17: Missing locale keys fall back to English

*For any* string key present in the `en` Strings_Catalog but absent from the `ar` Strings_Catalog, `t("ar", key)` SHALL return the `en` value for that key.

**Validates: Requirements 6.6**

## Error Handling

| Failure | Where caught | Resulting state / behavior |
|---|---|---|
| `adapter.fetch()` rejects or throws | Dashboard refresh cycle | If Cache has an entry for this adapter → Offline state with cached Readings + timestamp notice (Property 14). Otherwise → Error state with a humorous Ghost_Guide error line and a retry control (Req 5.4). |
| `adapter.normalize(raw)` throws (malformed raw payload) | Dashboard refresh cycle | Treated the same as a `fetch` failure: routes to Offline (if cached) or Error. The raw error is logged to the console for developer diagnosis but never shown to the end user. |
| Browser fires `offline` event | `window` event listener in Dashboard | Routes to the same Offline-state rendering as a failed fetch (Req 5.7, Property 14); an `online` event triggers an automatic retry. |
| `localStorage` entry is missing, corrupt JSON, or wrong shape | `loadFromCache` | Returns `null`, removes the bad entry, Dashboard behaves as if no cache existed (Property 16). `localStorage.setItem` quota errors in `saveToCache` are caught and swallowed (caching is a best-effort optimization, not a hard requirement). |
| Narration_Pack fails validation (missing/empty list) | `validateNarrationPack`, called when an App wires up the Dashboard | Throws a descriptive `NarrationPackError` naming the locale and list; this is a developer-time configuration error (surfaced at app startup / in tests), not an end-user-facing runtime state. |
| Map_Module dynamic `import()` rejects (network blocked, bundler error) | `try/catch` around `import("./MapView")` in the view-switch handler | Falls back to List_View, shows a Ghost_Guide "map is unreachable" notice via the Narrator's error line, keeps the switch control enabled for retry (Property 12). |
| Map tiles unreachable while offline (import succeeded, tiles 404/time out) | Leaflet `tileerror` event handler inside `MapView` | Same fallback as import failure: Dashboard reports the failure upward and reverts to List_View with the same notice (Property 12). |
| `hauntRules`/`normalize` supplied by a third-party Adapter violates its own contract (e.g. non-monotonic, out-of-range) | Shared test helper (Req 8.8), not runtime | Caught at test time via the reusable property-test helper; the Skeleton does not attempt to runtime-guard against a misbehaving Adapter beyond logging in development builds. |

## Testing Strategy

**Tooling**: Vitest as the runner; fast-check for all property-based tests (Req 8.1), invoked via fast-check's `test.prop`/`fc.assert(fc.property(...))` integration with Vitest's `test`. Every property test runs with `numRuns: 100` or greater (Req 8.7) and carries a comment tagging the design property it implements, e.g.:

```ts
// Feature: hauntkit-skeleton, Property 4: For any two numeric values a and b within
// an Adapter's declared ValueRange where a <= b, the Severity rank returned by
// hauntRules(a) SHALL be less than or equal to the Severity rank returned by hauntRules(b).
test.prop([arbValueInRange(adapter.valueRange), arbValueInRange(adapter.valueRange)])(
  "severity is monotonic",
  (a, b) => { /* ... */ }
);
```

**Shared property-test helper (Req 8.8)**: `/skeleton/src/testing/adapterContract.ts` exports `runAdapterContractProperties(adapter: Adapter, arbRaw: fc.Arbitrary<unknown>)`, which registers the Property 1 (range) and Property 4 (monotonicity) tests generically. Both the Skeleton's own fixture adapter and the GhostGrid/Tremor Wraiths adapters call this helper with an adapter-specific raw-payload arbitrary, so Req 9.4/9.5 (per-app monotonicity) ride on the same property instead of being re-derived per app.

**Property tests** (one fast-check test per property above, Properties 1–17), covering:
- Adapter contract: range-safety and monotonicity (Properties 1–4), run generically against every shipped Adapter via the shared helper.
- Narration: validation correctness, line-membership, determinism, and the print/parse round trip (Properties 5–8).
- Dashboard rendering: List_View field coverage, Map_View marker correspondence, Severity text+shape distinctness, and the map-failure fallback (Properties 9–12).
- Cache: round-trip integrity, post-failure cache surfacing, and corrupt-entry discarding (Properties 13–16).
- i18n: English fallback for a missing Arabic key (Property 17).

**Unit/example tests**, focused on integration points, fixed-shape states, and configuration rather than input variation:
- Dashboard wiring: `fetch` → `normalize` call order (Req 1.2), refresh-interval scheduling with fake timers and default of 5 minutes (Req 4.5), refresh/retry controls triggering a new fetch (Req 4.6, 5.6).
- Fixed-shape states: loading (`aria-busy` + Ghost_Guide line), error (humorous line + retry), empty (humorous empty line), and each `aria-live` announcement transition (Req 5.1, 5.4, 5.5, 5.10).
- Theme: declared CSS variable keys and effect toggles are present (Req 2.1, 2.2, 2.7); contrast ratio of the shipped dark background against shipped foreground/severity colors computed and asserted ≥ 4.5:1 (Req 2.3), and of the focus indicator ≥ 3:1 (Req 4.10); reduced-motion renders static classes for Fog/Flicker/Scanlines (Req 2.5, 2.6, 7.4).
- i18n: `en`/`ar` Strings_Catalog key sets are set-equal (Req 6.1, 6.7); locale switch sets `dir`/`lang` correctly for both locales and persists the choice to `localStorage` (Req 6.2–6.5).
- Map integration: tile layer is constructed with the OSM URL template and attribution string (Req 4.11); `MapView`'s dynamic import is not invoked until the user first switches views (Req 4.12).
- Adapter `fetch` implementations (GhostGrid, Tremor Wraiths, and any fixture adapter) are asserted to call `fetch` with a URL containing no API-key-style query parameter and no `Authorization` header (Req 1.8, 9.7).
- Build/deploy smoke checks: each app's Vite build produces static output with no `.env`-sourced secret baked into the bundle (Req 9.6, 9.7); `/skeleton` test command runs once and exits with a pass/fail status code (Req 10.6).

**Out of scope for PBT**: visual/responsive layout breakpoints (Req 4.8), full keyboard-reachability audits (Req 4.9), and "readability"/aesthetic goals — these are better served by manual review, CSS authoring conventions (logical properties, verified by lint/code review), and standard accessibility audit tooling rather than generated-input tests.
