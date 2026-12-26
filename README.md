# QuakeScope

QuakeScope is a dark, map-first earthquake intelligence dashboard powered by live data from the official United States Geological Survey (USGS) GeoJSON feed.

## Links

- **Live website:** [quake-scope-vert.vercel.app](https://quake-scope-vert.vercel.app)
- **Source repository:** [aryabhardwaj280-bit/QuakeScope](https://github.com/aryabhardwaj280-bit/QuakeScope)

## Visual preview

These screenshots show the actual QuakeScope website interface and its main monitoring views.

<p align="center">
  <img src="public/readme/quakescope-overview.png" alt="QuakeScope Overview website screen" width="900" />
</p>

<p align="center">
  <img src="public/readme/quakescope-monitor.png" alt="QuakeScope Live Monitor website screen" width="900" />
</p>

<p align="center">
  <img src="public/readme/quakescope-analytics.png" alt="QuakeScope Analytics website screen" width="900" />
</p>

<p align="center">
  <img src="public/readme/quakescope-india.png" alt="QuakeScope India Monitor website screen" width="900" />
</p>

## Features

- Live earthquake records from the USGS `all_day.geojson` feed.
- Automatic refresh with loading, retry, stale-data, and error states.
- USGS event IDs used to deduplicate records.
- Magnitude, date, and regional filtering.
- Flat world map with normal magnitude-colored earthquake markers.
- Mouse-wheel and button zoom from 1× to 3×.
- Drag-to-pan while zoomed, plus a reset-view control.
- Detailed HD map mode and the original QuakeScope map toggle.
- India/subcontinent regional monitoring view.
- Event selection with magnitude, location, depth, time, coordinates, and official USGS links.
- Factual earthquake briefs that do not invent street-level, casualty, damage, or government-response information unavailable from USGS.
- Analytics and educational explanations for magnitude, depth, and detection.
- Black interface with orange action controls and USGS attribution.

## Technology

- React
- TypeScript
- Vite
- Recharts
- Lucide React
- Official USGS Earthquake GeoJSON API

The application is a static frontend. It does not require a backend, database, API key, or private environment variable for its current functionality.

## Project structure

```text
src/
├── App.tsx                         Main application and dashboard views
├── styles.css                      Global styling and map interactions
├── main.tsx                        React entrypoint
├── lib/usgs.ts                     Compatibility exports
└── services/earthquakeApi.ts       USGS fetching, validation, normalization, and refresh logic

public/assets/                      Map textures and icon assets
architecture.md                     Design and architecture notes
requirements.md                     Product and data-integrity requirements
```

## Local setup

Requirements: Node.js and pnpm.

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Vite. The main views include `/`, `/monitor`, `/analytics`, `/india`, `/history`, and `/learn`.

## Production build

```bash
pnpm build
pnpm preview
```

The production files are generated in `dist/`.

## Deployment

QuakeScope can be deployed to Vercel or another static hosting provider.

Recommended Vercel settings:

```text
Framework: Vite
Install command: pnpm install
Build command: pnpm build
Output directory: dist
```

If the host does not automatically fall back to `index.html` for client-side paths, configure a single-page-app rewrite from all paths to `/index.html`.

## Data source and limitations

Earthquake records are fetched from the official USGS Earthquake Hazards Program feed:

<https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson>

QuakeScope displays the fields supplied by USGS and links back to official event records. The USGS feed does not necessarily include street-level addresses, casualties, public-property damage, or government response information. When those details are unavailable, the interface labels them as unavailable rather than inferring or fabricating facts.

## License

This repository contains the QuakeScope application source and assets. USGS data remains subject to the applicable USGS data terms and attribution requirements.
