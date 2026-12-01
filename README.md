# GraveKit

A haunted-dashboard skeleton for open-data dashboards (Kiroween 2026). React + Vite + TypeScript, English and Arabic (RTL), keyless open data only.

Every app is built from three things: one data adapter, one theme, one narration pack (JSON).

## Layout

- [`skeleton/`](skeleton/README.md): shared GraveKit code and how to build a new app.
- `apps/ghostgrid`: **GhostGrid**, air quality from Open-Meteo (Cairo, Mansoura and more).
- `apps/tremor-wraiths`: **Tremor Wraiths**, earthquakes from USGS.
- [`docs/`](docs/architecture.md): documentation.
- `.kiro/`: Kiro configuration.
  - `specs/`: requirements, design and tasks for the skeleton.
  - `steering/`: product, tech and design rules.
  - `hooks/`: automation, such as running skeleton tests on save and scaffolding a new app.
  - `settings/mcp.json`: MCP servers (context7 for library docs).

## Quick start

```
cd skeleton && npm install && npm test
cd ../apps/ghostgrid && npm install && npm run dev
```

Each app builds to static files with `npm run build`, ready for Vercel or Netlify.
