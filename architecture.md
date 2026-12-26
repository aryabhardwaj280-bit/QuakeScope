# QuakeScope architecture and design

## Design movement
Selected direction: **Orbital Instrumentation** — a restrained fusion of aerospace telemetry, seismic cartography, and premium dark SaaS.

## Core principles
1. Data is the hero: every accent, animation, and label is attached to a meaningful event or system state.
2. Depth comes from layering: nested surfaces, orbital rings, perspective transforms, and subtle parallax replace noisy decoration.
3. Scientific confidence is visible: source, freshness, thresholds, and limitations are always legible.
4. Dense information earns generous negative space and a disciplined type scale.

## Color philosophy
Midnight navy establishes trust and preserves focus. Blue/yellow/red are reserved for the magnitude taxonomy so users can read severity at a glance without relying on color alone. A cool violet-blue signature accent marks product identity and system state.

## Layout paradigm
A fixed command rail supports a wide, asymmetrical content canvas. The live monitor opens with a large visual instrument on the left and a stack of event intelligence on the right. Secondary views reuse the same shell while changing the data composition, so the product feels like one instrument rather than disconnected pages.

## Signature elements
- A layered orbital globe with animated grid rings and real event markers.
- A slim telemetry rail showing data freshness, provider, and scope.
- Monospaced micro-labels and bracketed section headings for instrumentation cues.

## Interaction philosophy
Controls feel like mission-console switches: explicit labels, visible active state, immediate feedback, and no hidden magic. Hover adds depth and illumination. Selected earthquakes persist across view changes when possible. Motion is subtle, reversible, and disabled under reduced-motion.

## Animation
The globe slowly rotates its longitude grid; event markers pulse only when data is current. Panels rise in with short, staggered fades. Pointer movement shifts the orbital instrument by a few pixels. No animation conveys new events unless a real refresh returns new records.

## Typography system
Use IBM Plex Sans for primary UI and IBM Plex Mono for telemetry, event metadata, timestamps, and labels. Headings use tight tracking and sentence case; all-caps is reserved for navigation labels and small scientific markers.

## Brand essence
QuakeScope is a live seismic intelligence instrument for people who want to understand global movement without losing scientific context. Personality: precise, watchful, composed.

## Brand voice
Headlines are declarative and calm. CTAs are verbs with an explicit outcome. Example lines: “Read the movement, not the noise.” “The last 24 hours, mapped to the minute.”

## Wordmark & logo
The mark is a compact orbital target: a central seismic notch enclosed by a broken ring, paired with the QUAKESCOPE wordmark. In-product, the mark uses an offset blue ring that suggests a live scan.

## Signature brand color
Signal blue-violet: #7C8CFF. It is reserved for brand navigation, selected states, and intelligence surfaces; it never replaces the red/yellow/blue magnitude semantics.

## Technical architecture
- Vite + React + TypeScript.
- UI state lives in App.tsx with focused presentational components.
- USGS service module normalizes GeoJSON records and handles timeout/retry.
- CSS globe visualization projects latitude/longitude into a curved instrument surface with real marker positions.
- Recharts renders analytics directly from the fetched record set.
- Static frontend mode; no secrets or private keys are shipped.
- Stable views: `/`, `/monitor`, `/analytics`, `/india`, `/history`, `/learn`.
- `public/manus-routes.json` enumerates the stable views for the managed preview.
