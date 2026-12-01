# Requirements Document

## Introduction

GraveKit is a React + Vite + TypeScript (strict) skeleton, located in `/skeleton`, for haunted open-data dashboards. Every app built on it consists of exactly three parts: one Adapter, one Theme and one Narration_Pack (JSON). The Skeleton provides the Adapter interface, a Theme package (CSS variables and three effects), a Narration_Pack picker, a Dashboard shell, loading/error/offline-cached states, English and Arabic (RTL) UI strings, and a README that explains how to build a new app in three files. The first target apps are GhostGrid (Open-Meteo air quality, including Cairo and Mansoura) and Tremor Wraiths (USGS earthquakes), located in `/apps/ghostgrid` and `/apps/tremor-wraiths`. Documentation lives in `/docs`. The Skeleton uses keyless open data only, calls no paid runtime APIs, and contains no secrets.

## Glossary

- **Skeleton**: The shared GraveKit code in `/skeleton`.
- **App**: A deployable dashboard built from one Adapter, one Theme and one Narration_Pack, located under `/apps`.
- **Adapter**: A module implementing the Adapter interface (`fetch`, `normalize`, `hauntRules`) for one open-data source.
- **Adapter_Interface**: The TypeScript interface that every Adapter implements.
- **Reading**: A normalized record produced by an Adapter, with an id, a label, a numeric value, a unit, a timestamp, and an optional geographic coordinate.
- **Value_Range**: The inclusive minimum and maximum numeric values that an Adapter declares for its Readings.
- **Severity**: One of the ordered ghost levels `calm`, `uneasy`, `restless`, `angry`, `wrathful`, in ascending order of intensity.
- **Haunt_Rules**: The function of an Adapter that maps a numeric Reading value to a Severity.
- **Theme**: A package of CSS variables and three visual effects (Fog, Flicker, Scanlines).
- **Fog_Effect**: A Theme effect that renders a drifting fog overlay.
- **Flicker_Effect**: A Theme effect that renders a brightness flicker.
- **Scanlines_Effect**: A Theme effect that renders CRT scanlines.
- **Narration_Pack**: A JSON file that maps each Severity, plus the empty and error states, to lists of Ghost_Guide lines in English and Arabic.
- **Narrator**: The Skeleton module that selects a line from a Narration_Pack.
- **Ghost_Guide**: The friendly ghost character whose lines the Dashboard displays.
- **Dashboard**: The Skeleton shell component that takes an Adapter, a Theme and a Narration_Pack and renders Readings.
- **List_View**: The Dashboard view that shows Readings as a list.
- **Map_View**: The Dashboard view that shows Readings with coordinates as markers on a Leaflet map with OpenStreetMap tiles.
- **Map_Module**: The lazily loaded code unit (Leaflet and its CSS) that renders the Map_View.
- **Ghost_Marker**: The ghost graphic that represents one Reading, styled by its Severity.
- **Cache**: The browser local storage used by the Skeleton to keep the last successful Readings.
- **Locale**: The UI language, either `en` (English, left-to-right) or `ar` (Arabic, right-to-left).
- **Strings_Catalog**: The set of UI strings for each Locale.
- **Reduced_Motion_Preference**: The user's `prefers-reduced-motion: reduce` setting.
- **README**: The file `/skeleton/README.md` that explains how to create a new App.
- **Test_Suite**: The Vitest tests, including fast-check property-based tests, for the Skeleton.

## Requirements

### Requirement 1: Adapter Interface

**User Story:** As an app developer, I want a single adapter interface with fetch, normalize and haunt rules, so that I can connect a new open-data source without changing the Skeleton.

#### Acceptance Criteria

1. THE Skeleton SHALL export an Adapter_Interface that declares a `fetch` function, a `normalize` function, a `hauntRules` function, a Value_Range, and a source name.
2. WHEN the Dashboard requests data, THE Dashboard SHALL call the Adapter `fetch` function and pass the raw result to the Adapter `normalize` function.
3. WHEN the Adapter `normalize` function receives a raw payload, THE Adapter SHALL return a list of Readings.
4. THE Adapter `normalize` function SHALL return Readings whose values lie within the Value_Range of the Adapter.
5. IF the Adapter `normalize` function receives a record with a missing or non-finite numeric value, THEN THE Adapter SHALL omit that record from the returned list.
6. WHEN the Adapter `hauntRules` function receives a numeric value, THE Adapter SHALL return exactly one Severity.
7. FOR ALL pairs of numeric values `a` and `b` within the Value_Range where `a` is less than or equal to `b`, THE Adapter `hauntRules` function SHALL return a Severity for `a` that is less than or equal to the Severity for `b` (monotonic mapping).
8. THE Adapter `fetch` function SHALL request data only from keyless open-data endpoints and SHALL send no API key or credential.

### Requirement 2: Theme Package

**User Story:** As an app developer, I want a theme package with CSS variables and three effects, so that I can give an app its look without writing new components.

#### Acceptance Criteria

1. THE Theme SHALL define CSS variables for background color, foreground color, accent color, one color per Severity, font family, and spacing scale.
2. THE Theme SHALL provide a Fog_Effect, a Flicker_Effect and a Scanlines_Effect that an App enables or disables independently.
3. THE Theme SHALL use a dark background and text and Severity colors that reach a contrast ratio of at least 4.5:1 against the background.
4. THE Theme SHALL use CSS logical properties (such as `margin-inline-start` and `padding-block`) for all directional spacing, alignment and positioning.
5. WHILE the Reduced_Motion_Preference is active, THE Theme SHALL disable the animation of the Fog_Effect and the Flicker_Effect and render them as static styles.
6. WHILE the Reduced_Motion_Preference is active, THE Theme SHALL render the Scanlines_Effect without animation.
7. THE Theme SHALL be selectable by passing a single Theme object to the Dashboard.

### Requirement 3: Narration Pack

**User Story:** As an app developer, I want a JSON narration pack that picks lines by severity, so that the ghost guide can comment on data without any external AI.

#### Acceptance Criteria

1. THE Narration_Pack SHALL be a JSON file that contains, for each Locale, at least one line for each Severity, at least one line for the empty state, and at least one line for the error state.
2. WHEN the Narrator receives a Severity and a Locale, THE Narrator SHALL return one line from the Narration_Pack list for that Severity and Locale.
3. WHEN the Narrator receives the same Severity, Locale and seed value, THE Narrator SHALL return the same line.
4. THE Narrator SHALL select lines using only local code and the Narration_Pack, with no network request and no external AI service.
5. WHEN the Narrator parses a Narration_Pack, THE Narrator SHALL validate that every required list exists and contains at least one non-empty string.
6. IF the Narrator receives a Narration_Pack that fails validation, THEN THE Narrator SHALL return an error that names the missing or invalid list.
7. THE Narration_Pack printer SHALL serialize a Narration_Pack object to JSON text.
8. FOR ALL valid Narration_Pack objects, parsing the printed JSON text SHALL produce an object equivalent to the original (round-trip property).

### Requirement 4: Dashboard Shell

**User Story:** As an everyday user, I want a live list and map that show data as ghosts, so that I can understand environmental readings at a glance.

#### Acceptance Criteria

1. THE Dashboard SHALL accept exactly one Adapter, one Theme and one Narration_Pack as its configuration.
2. WHEN the Dashboard receives Readings, THE Dashboard SHALL render each Reading in the List_View as a Ghost_Marker showing the label, value, unit, Severity name and a Ghost_Guide line for that Severity.
3. WHERE a Reading has a geographic coordinate, THE Dashboard SHALL render a Ghost_Marker for that Reading in the Map_View.
4. THE Dashboard SHALL provide a control that switches between the List_View and the Map_View.
5. WHILE the Dashboard is mounted, THE Dashboard SHALL refresh the Readings at an interval that the App configures, with a default of 5 minutes.
6. WHEN the user activates the refresh control, THE Dashboard SHALL request new Readings from the Adapter.
7. THE Dashboard SHALL convey Severity through text and shape in addition to color.
8. THE Dashboard SHALL render the List_View in a single column on viewports narrower than 600 CSS pixels and use more columns on wider viewports.
9. THE Dashboard SHALL expose all controls and Ghost_Markers through keyboard focus in an order that follows the visual reading order.
10. THE Dashboard SHALL display a visible focus indicator with a contrast ratio of at least 3:1 on every focusable element.
11. THE Dashboard SHALL render the Map_View using Leaflet with OpenStreetMap tiles, which need no API key, and SHALL display the OpenStreetMap attribution.
12. THE Dashboard SHALL load the Map_Module only when the user first switches to the Map_View, using a dynamic import.
13. IF the Map_Module fails to load, or the map tiles are unavailable because the browser is offline, THEN THE Dashboard SHALL show the List_View, SHALL show a Ghost_Guide notice that the map is unavailable, and SHALL keep the switch control usable.
14. WHERE the browser has no map support or the Map_View is unavailable, THE Dashboard SHALL keep the List_View as the default view and as a full substitute for the Map_View.

### Requirement 5: Loading, Error and Offline-Cached States

**User Story:** As an everyday user, I want clear feedback when data is loading, fails or is unavailable, so that I know what I am looking at.

#### Acceptance Criteria

1. WHILE the Adapter `fetch` request is pending and no Readings are available, THE Dashboard SHALL display a loading state with a Ghost_Guide line and an `aria-busy` status.
2. WHEN the Adapter `fetch` request succeeds, THE Dashboard SHALL store the Readings and the retrieval timestamp in the Cache under a key unique to the Adapter.
3. IF the Adapter `fetch` request fails and the Cache holds Readings for the Adapter, THEN THE Dashboard SHALL display the cached Readings with an offline notice that shows the cache timestamp.
4. IF the Adapter `fetch` request fails and the Cache holds no Readings for the Adapter, THEN THE Dashboard SHALL display an error state with a humorous Ghost_Guide error line and a retry control.
5. WHEN the adapter returns an empty list of Readings, THE Dashboard SHALL display an empty state with a humorous Ghost_Guide empty line.
6. WHEN the user activates the retry control, THE Dashboard SHALL request new Readings from the Adapter.
7. WHEN the browser reports that network connectivity is lost, THE Dashboard SHALL display the offline notice with cached Readings if the Cache holds Readings.
8. WHEN the Dashboard serializes Readings to the Cache and reads them back, THE Dashboard SHALL produce Readings equivalent to the originals (round-trip property).
9. IF the Cache holds data that cannot be parsed, THEN THE Dashboard SHALL discard that Cache entry and continue as if the Cache held no Readings.
10. THE Dashboard SHALL announce state changes among loading, error, offline and empty states through an `aria-live` region.

### Requirement 6: English and Arabic UI Strings

**User Story:** As an Arabic-speaking user, I want the interface in Arabic with right-to-left layout, so that I can read it naturally.

#### Acceptance Criteria

1. THE Skeleton SHALL provide a Strings_Catalog for the `en` Locale and the `ar` Locale that contains the same set of keys.
2. WHEN the Locale is `ar`, THE Dashboard SHALL set `dir="rtl"` and `lang="ar"` on the root element.
3. WHEN the Locale is `en`, THE Dashboard SHALL set `dir="ltr"` and `lang="en"` on the root element.
4. THE Dashboard SHALL provide a Locale switch control that changes the Locale without reloading the page.
5. WHEN the user selects a Locale, THE Dashboard SHALL store the Locale in local storage and use the stored Locale on the next load.
6. IF the Strings_Catalog lacks a key for the active Locale, THEN THE Dashboard SHALL display the `en` string for that key.
7. THE Test_Suite SHALL verify that the `en` and `ar` Strings_Catalog key sets are identical.
8. WHERE the Locale is `ar`, THE Dashboard SHALL mirror the layout of the controls and the Map_View attribution through logical CSS properties.

### Requirement 7: Accessibility and Motion

**User Story:** As a user with accessibility needs, I want keyboard access and reduced motion, so that I can use the dashboard comfortably.

#### Acceptance Criteria

1. THE Dashboard SHALL allow every user action to be completed by keyboard alone.
2. THE Dashboard SHALL provide a text alternative for every Ghost_Marker and every effect that carries meaning.
3. WHILE the Reduced_Motion_Preference is active, THE Dashboard SHALL render without animated transitions.
4. WHEN the user changes the Reduced_Motion_Preference, THE Dashboard SHALL apply the change without a page reload.

### Requirement 8: Property-Based and Unit Testing

**User Story:** As an app developer, I want property-based tests for the core contracts, so that new adapters are checked against the same guarantees.

#### Acceptance Criteria

1. THE Test_Suite SHALL use Vitest as the test runner and fast-check for property-based tests.
2. THE Test_Suite SHALL include a fast-check property that, FOR ALL generated raw payloads, every Reading returned by the Adapter `normalize` function lies within the Value_Range of the Adapter.
3. THE Test_Suite SHALL include a fast-check property that, FOR ALL generated pairs of numeric values `a` less than or equal to `b`, the Severity for `a` is less than or equal to the Severity for `b`.
4. THE Test_Suite SHALL include a fast-check property that the Narrator returns a line that belongs to the list for the requested Severity and Locale.
5. THE Test_Suite SHALL include a fast-check round-trip property for the Narration_Pack printer and parser.
6. THE Test_Suite SHALL include a fast-check round-trip property for Cache serialization and deserialization.
7. THE Test_Suite SHALL run each fast-check property with at least 100 generated cases.
8. THE Test_Suite SHALL provide a reusable function that runs the normalize range property and the monotonic severity property against any Adapter.

### Requirement 9: Target App Adapters

**User Story:** As a maintainer, I want GhostGrid and Tremor Wraiths built from the Skeleton, so that the Skeleton is proven by two real apps.

#### Acceptance Criteria

1. THE GhostGrid App SHALL consist of one Open-Meteo air quality Adapter, one Theme and one Narration_Pack, located in `/apps/ghostgrid`.
2. THE GhostGrid Adapter SHALL provide Readings for a configurable list of cities that includes Cairo and Mansoura.
3. THE Tremor Wraiths App SHALL consist of one USGS earthquake Adapter, one Theme and one Narration_Pack, located in `/apps/tremor-wraiths`.
4. THE Tremor Wraiths Adapter SHALL map earthquake magnitude to Severity through its Haunt_Rules.
5. THE GhostGrid Adapter SHALL map the European air quality index value to Severity through its Haunt_Rules.
6. WHEN an App is built, THE App SHALL produce static files deployable to Vercel or Netlify.
7. THE Skeleton, THE GhostGrid App and THE Tremor Wraiths App SHALL contain no secrets, and any configuration value SHALL be read from environment variables.

### Requirement 10: Project Structure and Documentation

**User Story:** As a new contributor, I want a README that explains how to make a new app in three files, so that I can add an App quickly.

#### Acceptance Criteria

1. THE Skeleton SHALL be a React, Vite and TypeScript project with TypeScript strict mode enabled, located in `/skeleton`.
2. THE README SHALL explain how to create a new App from exactly three files: one Adapter file, one Theme file and one Narration_Pack JSON file.
3. THE README SHALL include a complete example of the three files with the commands to install, run, test and build.
4. THE README SHALL list the Value_Range, Haunt_Rules monotonicity and Narration_Pack validation rules that a new App has to satisfy.
5. THE repository SHALL keep shared code in `/skeleton`, Apps in `/apps/ghostgrid` and `/apps/tremor-wraiths`, and documentation in `/docs`.
6. WHEN a developer runs the test command in `/skeleton`, THE Test_Suite SHALL run once and exit with a status code that reports pass or fail.
7. THE README SHALL be located at `/skeleton/README.md`, and THE root `/README.md` SHALL link to it.
