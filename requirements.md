# QuakeScope requirements

## Product
- Premium dark scientific monitoring product named QUAKESCOPE.
- Tagline: The Earth Never Stands Still. Stay Informed.
- Primary experience is a live global monitor powered by real USGS GeoJSON data.
- User can browse overview, live monitor, analytics, India monitor, history, and learn content without signing in.

## Data integrity
- Do not fabricate earthquake records or hardcode live statistics.
- Use magnitude thresholds: low < 3.0 (blue), medium 3.0–<5.0 (yellow), high >= 5.0 (red).
- Distinguish earthquake occurrence time from provider update time.
- Show source attribution and official USGS event links.
- Refresh default feed every 60 seconds without overlapping requests.
- Surface loading, empty, stale, and error states.

## Core interactions
- Filter live records by period, magnitude band, search phrase, and sorting mode.
- Select an event to open a detailed inspector.
- View records on a globe-inspired geographic visualization using actual latitude/longitude.
- View analytics generated from the currently fetched record set.
- Navigate between views using stable URL routes.
- Keep controls keyboard-accessible and respect reduced-motion preferences.

## Visual direction
- Midnight palette: #080B14, #0D1421, #111B2B, #172337, #26364C.
- Primary text #F4F6FA; secondary #9AA8B9; muted #68788D.
- Scientific, premium, precise, restrained, with layered depth rather than excessive neon or glass.
- 3D hero language: orbital rings, latitude/longitude grid, depth shadows, parallax pointer response, and subtle pulses.

## Honest integrations
- USGS feed is public and requires no key.
- India monitor uses the same verified USGS records for the India bounding region and links to NCS as the official Indian reference.
- AI assistant is a non-fabricating shell; without a secure server/OpenRouter configuration it explains that it is unavailable rather than pretending to answer.
- Authentication, notifications, NCS machine-readable API, and secure OpenRouter proxy remain optional follow-up integrations.
