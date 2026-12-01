# Implementation Plan: GraveKit Skeleton

## Overview

The implementation language is TypeScript (strict mode) on React + Vite, tested with Vitest and fast-check, as set in the design. Shared code goes in `/skeleton`, the apps in `/apps/ghostgrid` and `/apps/tremor-wraiths`, and documentation in `/docs`.

The plan builds a thin vertical slice first. Task 2 produces a runnable Dashboard with a fixture Adapter, a Theme, a Narration_Pack and a Narrator. Tasks 4 to 7 then deepen it with cache and states, Arabic RTL, the List_View and the lazy Map_View. Tasks 8 and 9 add the two real apps and the documentation.

Each top-level task can be run and tested on its own. Property-based tests (fast-check, at least 100 runs each) are required sub-tasks and carry no `*`. Only unit and example tests are optional.

## Tasks

- [x] 1. Scaffold `/skeleton` and the Adapter contract
  - [x] 1.1 Create the Vite + React + TypeScript project in `/skeleton`
    - Enable `strict` in `tsconfig.json`.
    - Add Vitest (jsdom environment), fast-check and Testing Library.
    - Add the `test` script as a single run (`vitest --run`) that exits with a pass/fail code.
    - Add `.gitignore` entries and an `.env.example` with no secrets. Create empty `/apps` and `/docs` folders with placeholder files.
    - _Requirements: 10.1, 10.5, 10.6, 8.1, 9.7_

  - [x] 1.2 Implement the Adapter types and shared helpers
    - Create `src/adapter/types.ts` with `Severity`, `ValueRange`, `Reading` and `Adapter`.
    - Add `severityRank` and `buildOrderedThresholds(breakpoints)`.
    - Create `src/testing/adapterContract.ts` with `runAdapterContractProperties(adapter, arbRaw)`. It registers the range property and the monotonic property with `numRuns >= 100`.
    - Create a fixture Adapter in `src/sample/sampleAdapter.ts`. It uses a local static payload, needs no network, and omits records whose value is missing or not finite.
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 8.8_

  - [x] 1.3 Write property tests for the Adapter contract against the fixture Adapter
    - **Property 1: Normalized readings stay within range**
    - **Property 2: Invalid numeric records are omitted**
    - **Property 3: Haunt rules always return a valid Severity**
    - **Property 4: Haunt rules are monotonic**
    - Use `runAdapterContractProperties` for Properties 1 and 4, and add dedicated tests for Properties 2 and 3.
    - **Validates: Requirements 1.4, 1.5, 1.6, 1.7, 8.2, 8.3, 8.7**

- [x] 2. Build the vertical slice: Narrator, Theme and a minimal Dashboard
  - [x] 2.1 Implement the Narrator
    - Create `src/narration/narrator.ts` with `validateNarrationPack`, `pickLine`, `printNarrationPack` and `parseNarrationPack`. `NarrationPackError` names the offending locale and list.
    - `pickLine` is deterministic (`seed mod length`).
    - Add the sample pack `src/sample/samplePack.json` with `en` and `ar` lines for all five Severities plus `empty` and `error`, with some humor in the empty and error lines.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [x] 2.2 Write property tests for the Narrator
    - **Property 5: Narration pack validation is precise**
    - **Property 6: Picked lines belong to the requested list**
    - **Property 7: Line selection is deterministic**
    - **Property 8: Narration pack print/parse round trip**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.5, 3.6, 3.8, 8.4, 8.5, 8.7**

  - [x] 2.3 Implement the Theme package
    - Create `src/theme/` with the `Theme` type, `themeToCssVars`, `useReducedMotion`, and `FogEffect`, `FlickerEffect` and `ScanlinesEffect`.
    - The effects are CSS-driven, can be toggled independently, and render static when reduced motion is active.
    - Add a dark `sampleTheme` with these CSS variables: background, foreground, accent, five Severity colors, font family and spacing scale.
    - Use CSS logical properties only for directional styling.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 7.3, 7.4_

  - [x] 2.4 Implement a minimal Dashboard and a runnable sample entry
    - Create `src/dashboard/Dashboard.tsx`. It takes `adapter`, `theme`, `narrationPack` and `locale`, and calls `fetch` then `normalize`.
    - It shows a loading state with `aria-busy` and a Ghost_Guide line, then a basic list of Readings with Severity text and a Ghost_Guide line.
    - Add `src/main.tsx` and `index.html` that render the Dashboard with the sample Adapter, Theme and pack, so `npm run dev` works.
    - _Requirements: 1.2, 4.1, 4.2, 5.1, 2.7_

  - [ ]* 2.5 Write unit tests for the slice
    - Check that `fetch` is called before `normalize`, that the loading state shows `aria-busy`, and that the Theme exposes the declared CSS variable keys and effect toggles.
    - Check that the Theme's color pairs reach a contrast ratio of at least 4.5:1.
    - Check that reduced motion renders the static effect classes.
    - _Requirements: 1.2, 2.1, 2.2, 2.3, 2.5, 2.6, 5.1_

- [x] 3. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Add the Cache and the loading, error, empty and offline states
  - [x] 4.1 Implement the Cache module
    - Create `src/cache/cache.ts` with `cacheKey`, `saveToCache` and `loadFromCache`.
    - `loadFromCache` returns `null` and removes the entry when the stored data is corrupt JSON or the wrong shape.
    - `saveToCache` swallows quota errors.
    - _Requirements: 5.2, 5.8, 5.9_

  - [x] 4.2 Write property tests for the Cache
    - **Property 15: Cache save/load round trip**
    - **Property 16: Corrupt cache entries are discarded, never thrown**
    - Generate Readings with and without a coordinate, unicode labels and extreme finite numbers.
    - **Validates: Requirements 5.8, 5.9, 8.6, 8.7**

  - [x] 4.3 Extend the Dashboard into the full data state machine
    - Add the Loading, Ready, Empty, Offline and Error states from the design.
    - On success, save the Readings to the Cache. On failure, or when `normalize` throws, show cached Readings with an offline notice and the cache timestamp, or show the error state with a humorous line and a retry control.
    - Show a humorous empty state.
    - Add the refresh control, the retry control, the `refreshIntervalMs` timer (default 5 minutes), the `offline` and `online` event handling, and an `aria-live` announcement region.
    - _Requirements: 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.10_

  - [x] 4.4 Write property tests for the Dashboard cache behavior
    - **Property 13: Successful fetch is retrievable from the cache**
    - **Property 14: Cached readings and timestamp surface on fetch failure**
    - **Validates: Requirements 5.2, 5.3, 5.7, 8.7**

  - [ ]* 4.5 Write unit tests for the Dashboard states
    - Cover the error state with retry, the empty state, the `aria-live` announcements and the refresh interval with fake timers.
    - _Requirements: 4.5, 4.6, 5.4, 5.5, 5.6, 5.10_

- [x] 5. Add English and Arabic (RTL) strings
  - [x] 5.1 Implement the Strings_Catalog and `t()`
    - Create `src/i18n/` with the `en` and `ar` catalogs, the `Locale` and `StringKey` types, and `t(locale, key)` with fallback to `en`.
    - Cover every UI string the Dashboard uses: refresh, retry, offline notice, view switch, locale switch, loading, map unavailable and Severity names.
    - _Requirements: 6.1, 6.6_

  - [x] 5.2 Write the property test for the English fallback
    - **Property 17: Missing locale keys fall back to English**
    - **Validates: Requirements 6.6, 8.7**

  - [x] 5.3 Wire locale handling into the Dashboard
    - Set `dir` and `lang` on the root (`rtl` and `ar` for Arabic, `ltr` and `en` for English).
    - Add the Locale switch control, which changes the Locale without a page reload.
    - Persist the choice to `localStorage` and read it on the next load.
    - Replace hard-coded Dashboard text with `t()` calls.
    - Mirror the controls through logical CSS properties.
    - _Requirements: 6.2, 6.3, 6.4, 6.5, 6.8_

  - [x] 5.4 Write the catalog key-parity test
    - Assert that the `en` and `ar` key sets are identical, and that no value in either catalog is empty.
    - _Requirements: 6.1, 6.7_

  - [ ]* 5.5 Write unit tests for locale switching
    - Check the `dir` and `lang` values for both locales, that the switch needs no reload, and that the chosen Locale is stored and restored.
    - _Requirements: 6.2, 6.3, 6.4, 6.5_

- [x] 6. Build the List_View, Ghost_Markers and accessibility
  - [x] 6.1 Implement `GhostMarker` and `ListView`
    - Create `GhostMarker` with a distinct text label and shape glyph per Severity (for example `●`, `◐`, `◑`, `▲`, `✴`) and a text alternative.
    - Create `ListView`, which shows the label, value, unit, Severity name and Ghost_Guide line for each Reading.
    - Replace the Dashboard's basic list with `ListView`.
    - _Requirements: 4.2, 4.7, 7.2_

  - [x] 6.2 Write property tests for the List_View and Ghost_Marker
    - **Property 9: List_View shows every Reading's fields**
    - **Property 11: Severity is always distinguishable by text and shape**
    - **Validates: Requirements 4.2, 4.7, 8.7**

  - [x] 6.3 Add responsive layout, focus styles and keyboard order
    - Mobile-first CSS: a single column below 600px and more columns above it.
    - Add a visible focus indicator with a contrast ratio of at least 3:1, a DOM order that matches the visual reading order, and no animated transitions when reduced motion is active.
    - Make every action keyboard operable.
    - _Requirements: 4.8, 4.9, 4.10, 7.1, 7.3, 7.4_

  - [ ]* 6.4 Write unit tests for accessibility
    - Check the focus indicator contrast ratio, the tab order of the controls, and that the reduced-motion preference is applied without a reload.
    - _Requirements: 4.9, 4.10, 7.1, 7.4_

- [x] 7. Add the lazy-loaded Map_View with fallback
  - [x] 7.1 Implement `MapView`
    - Create `src/dashboard/MapView.tsx` using Leaflet with the OSM tile URL and the "© OpenStreetMap contributors" attribution.
    - Plot one marker per Reading that has a coordinate, using Ghost_Marker `divIcon`s.
    - Report `tileerror` failures to the parent through a callback.
    - Mirror the attribution position for RTL.
    - Import the Leaflet CSS only inside this module.
    - _Requirements: 4.3, 4.11, 6.8_

  - [x] 7.2 Wire the view switch and the failure fallback into the Dashboard
    - Add the List_View/Map_View switch control, with List_View as the default.
    - Run `import("./MapView")` only on the first switch to Map_View, inside a `try/catch`.
    - On an import failure or a tile failure, show the List_View, show a Ghost_Guide "map unavailable" notice, and keep the switch usable so the user can retry.
    - _Requirements: 4.4, 4.12, 4.13, 4.14_

  - [x] 7.3 Write property tests for the Map_View
    - **Property 10: Map markers match coordinate-bearing readings**
    - **Property 12: Map failure always falls back to a usable List_View**
    - Mock Leaflet's DOM-heavy parts where needed.
    - **Validates: Requirements 4.3, 4.13, 4.14, 8.7**

  - [ ]* 7.4 Write unit tests for map loading
    - Check that the tile layer uses the OSM URL and attribution, and that the dynamic import is not called before the first switch.
    - _Requirements: 4.11, 4.12_

- [ ] 8. Build the GhostGrid and Tremor Wraiths apps
  - [ ] 8.1 Build GhostGrid in `/apps/ghostgrid`
    - Create `src/adapter.ts`, `src/theme.ts` and `src/narration.json`, with an `App` entry that renders the Dashboard.
    - The Adapter reads Open-Meteo air quality for a configurable city list that includes Cairo and Mansoura. It maps the European AQI to Severity using `buildOrderedThresholds`, and sends no key or credential.
    - Add the Vite config, the `build` script producing static output, and `.env.example` for non-secret config only.
    - _Requirements: 9.1, 9.2, 9.5, 9.6, 9.7, 1.8_

  - [ ] 8.2 Build Tremor Wraiths in `/apps/tremor-wraiths`
    - Create the Adapter, Theme and Narration_Pack files, with an `App` entry.
    - The Adapter reads the USGS earthquake GeoJSON feed and maps magnitude to Severity. Readings carry coordinates for the map.
    - Add the Vite config, the `build` script producing static output, and `.env.example`.
    - _Requirements: 9.3, 9.4, 9.6, 9.7, 1.8_

  - [ ] 8.3 Write property and contract tests for both apps
    - **Property 1: Normalized readings stay within range** and **Property 4: Haunt rules are monotonic**, run against each app Adapter through `runAdapterContractProperties` with an Open-Meteo or USGS payload arbitrary.
    - Add tests that each Adapter's `fetch` uses a URL with no API-key query parameter and no `Authorization` header.
    - Validate each app's Narration_Pack with `validateNarrationPack`.
    - **Validates: Requirements 1.4, 1.7, 1.8, 3.5, 9.4, 9.5, 9.7, 8.8**

- [ ] 9. Documentation and repository wiring
  - [ ] 9.1 Write `/skeleton/README.md`
    - Explain how to create a new App from exactly three files (Adapter, Theme, Narration_Pack JSON), with a complete example.
    - Include the install, run, test and build commands.
    - List the rules a new App must satisfy: Value_Range, Haunt_Rules monotonicity and Narration_Pack validation.
    - _Requirements: 10.2, 10.3, 10.4, 10.7_

  - [ ] 9.2 Link the Skeleton README from the root `/README.md`
    - Add a short pointer section to `/skeleton/README.md` and list the two apps and `/docs`.
    - Add `/docs/architecture.md` as a short overview of the folder layout.
    - _Requirements: 10.5, 10.7_

  - [ ] 9.3 Add build smoke tests
    - Check that each app builds to static files and that no secret or `.env` value appears in the bundle.
    - Check that the `/skeleton` test command runs once and exits.
    - _Requirements: 9.6, 9.7, 10.6_

- [ ] 10. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional unit tests and can be skipped for a faster MVP.
- Property tests are required. Each one runs at least 100 cases and carries a comment naming its design property.
- Each task cites the requirements it covers for traceability.
- The Dashboard file is edited in tasks 2.4, 4.3, 5.3, 6.1 and 7.2, so those tasks run in separate waves.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3", "2.1", "2.3"] },
    { "id": 3, "tasks": ["2.2", "2.4"] },
    { "id": 4, "tasks": ["2.5"] },
    { "id": 5, "tasks": ["3"] },
    { "id": 6, "tasks": ["4.1", "5.1"] },
    { "id": 7, "tasks": ["4.2", "4.3", "5.2", "5.4"] },
    { "id": 8, "tasks": ["5.3"] },
    { "id": 9, "tasks": ["6.1"] },
    { "id": 10, "tasks": ["4.4", "4.5", "5.5", "6.2", "6.3"] },
    { "id": 11, "tasks": ["6.4", "7.1"] },
    { "id": 12, "tasks": ["7.2"] },
    { "id": 13, "tasks": ["7.3", "7.4"] },
    { "id": 14, "tasks": ["8.1", "8.2"] },
    { "id": 15, "tasks": ["8.3"] },
    { "id": 16, "tasks": ["9.1", "9.2", "9.3"] },
    { "id": 17, "tasks": ["10"] }
  ]
}
```
