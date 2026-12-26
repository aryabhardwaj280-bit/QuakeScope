export type FeedPeriod = 'hour' | 'day' | 'week' | 'month'

export type MagnitudeBand = 'all' | 'low' | 'medium' | 'high'

export interface EarthquakeGeoJsonProperties {
  mag?: unknown
  place?: unknown
  time?: unknown
  updated?: unknown
  url?: unknown
  detail?: unknown
  status?: unknown
  title?: unknown
}

export interface EarthquakeGeoJsonGeometry {
  type?: unknown
  coordinates?: unknown
}

export interface EarthquakeGeoJsonFeature {
  id?: unknown
  properties?: EarthquakeGeoJsonProperties
  geometry?: EarthquakeGeoJsonGeometry
}

export interface EarthquakeGeoJsonResponse {
  type?: unknown
  metadata?: Record<string, unknown>
  features?: EarthquakeGeoJsonFeature[]
}

export interface EarthquakeEvent {
  id: string
  magnitude: number | null
  place: string
  time: number | null
  updated: number | null
  depth: number | null
  lat: number
  lng: number
  url: string
  detailUrl: string | null
  status: string | null
  source: 'USGS'
  title: string
}

const FEEDS: Record<FeedPeriod, string> = {
  hour: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson',
  day: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
  week: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_week.geojson',
  month: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_month.geojson',
}

const REQUEST_TIMEOUT_MS = 12000
const MAX_ATTEMPTS = 3

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

function normalizeFeature(feature: EarthquakeGeoJsonFeature): EarthquakeEvent | null {
  const id = asString(feature.id)
  const properties = feature.properties ?? {}
  const coordinates = Array.isArray(feature.geometry?.coordinates) ? feature.geometry.coordinates : []
  const lng = asNumber(coordinates[0])
  const lat = asNumber(coordinates[1])

  if (!id || lng === null || lat === null) return null

  return {
    id,
    magnitude: asNumber(properties.mag),
    place: asString(properties.place) ?? 'Location not supplied',
    time: asNumber(properties.time),
    updated: asNumber(properties.updated),
    depth: asNumber(coordinates[2]),
    lat,
    lng,
    url: asString(properties.url) ?? 'https://earthquake.usgs.gov/earthquakes/map/',
    detailUrl: asString(properties.detail),
    status: asString(properties.status),
    source: 'USGS',
    title: asString(properties.title) ?? 'Earthquake event',
  }
}

async function fetchWithRetry(url: string, signal: AbortSignal): Promise<Response> {
  let lastError: unknown

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const requestUrl = new URL(url)
      requestUrl.searchParams.set('_qs_refresh', `${Date.now()}-${attempt}`)
      const response = await fetch(requestUrl, {
        signal,
        cache: 'no-store',
        headers: { Accept: 'application/geo+json, application/json' },
      })
      if (!response.ok) throw new Error(`USGS responded with ${response.status}`)
      return response
    } catch (error) {
      lastError = error
      if (signal.aborted) throw error
      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 450 * (attempt + 1)))
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('USGS request failed')
}

export async function fetchEarthquakes(period: FeedPeriod = 'day', externalSignal?: AbortSignal): Promise<EarthquakeEvent[]> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  const onAbort = () => controller.abort()
  externalSignal?.addEventListener('abort', onAbort)

  try {
    const response = await fetchWithRetry(FEEDS[period], controller.signal)
    const json = (await response.json()) as EarthquakeGeoJsonResponse
    const uniqueIds = new Set<string>()

    return (json.features ?? [])
      .map(normalizeFeature)
      .filter((event): event is EarthquakeEvent => {
        if (!event || uniqueIds.has(event.id)) return false
        uniqueIds.add(event.id)
        return true
      })
  } catch (error) {
    if (controller.signal.aborted && !externalSignal?.aborted) {
      throw new Error('The USGS request timed out. Please try again.')
    }
    throw error instanceof Error ? error : new Error('Unable to reach the USGS earthquake feed.')
  } finally {
    window.clearTimeout(timeout)
    externalSignal?.removeEventListener('abort', onAbort)
  }
}

export function getMagnitudeBand(magnitude: number | null): Exclude<MagnitudeBand, 'all'> {
  if (magnitude === null || magnitude < 3) return 'low'
  if (magnitude < 5) return 'medium'
  return 'high'
}

export function getBandLabel(band: MagnitudeBand): string {
  return band === 'all' ? 'All magnitudes' : `${band[0].toUpperCase()}${band.slice(1)} magnitude`
}
