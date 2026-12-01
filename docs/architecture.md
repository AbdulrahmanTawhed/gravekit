# Architecture

```
skeleton/            shared code (Dashboard, Narrator, Theme, Cache, i18n, Map and List views)
apps/ghostgrid/      Adapter + Theme + Narration_Pack for Open-Meteo air quality
apps/tremor-wraiths/ Adapter + Theme + Narration_Pack for USGS earthquakes
docs/                documentation
.kiro/               specs, steering, hooks, MCP settings
```

Each app imports the skeleton by relative path and renders `Dashboard` with its three files.

Data flow: `Adapter.fetch` then `Adapter.normalize` gives `Reading`s. `hauntRules` maps each value to a Severity. The Narrator picks a line from the Narration_Pack. The Dashboard shows a list or a lazy-loaded map, caches the last good result, and falls back to it when offline.

Each app is independent and has its own `package.json`. See [`skeleton/README.md`](../skeleton/README.md) for how to create one.
