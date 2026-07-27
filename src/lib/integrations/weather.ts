import { cache } from 'react'

/**
 * WEATHER — LIVE INTEGRATION (Open-Meteo)
 * ---------------------------------------------------------------------------
 * WHAT THIS DOES NOW: real HTTP calls to Open-Meteo for the current temperature
 * in the company's city. Server-side only, no API key, no account, free for
 * non-commercial use at this volume.
 *
 *   Geocoding  GET https://geocoding-api.open-meteo.com/v1/search
 *   Current    GET https://api.open-meteo.com/v1/forecast?current=temperature_2m
 *
 * CACHING: results are held in module memory for WEATHER_CACHE_MINUTES (default
 * 15). Next's fetch cache is deliberately not used — the dashboard runs with
 * `dynamic = 'force-dynamic'`, which turns fetch caching off, so the TTL is kept
 * here where it can't be overridden. Worst case on a fresh serverless instance
 * is one extra call; Open-Meteo's free tier is 10k/day.
 *
 * FAILURE: never throws and never blocks a page. A 4-second timeout, then the
 * last good reading if we have one, then WEATHER_FALLBACK_TEMP_F. The UI is told
 * which of those it got via `isLive`.
 *
 * ENV VARS: WEATHER_ENABLED, WEATHER_CITY, WEATHER_STATE, WEATHER_LATITUDE,
 * WEATHER_LONGITUDE, WEATHER_CACHE_MINUTES, WEATHER_FALLBACK_TEMP_F,
 * HEAT_ADVISORY_THRESHOLD_F, DEMO_FORCE_HEAT_ADVISORY, DEMO_FORCE_TEMPERATURE_F.
 * All optional — every one has a working default.
 * ---------------------------------------------------------------------------
 */

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const REQUEST_TIMEOUT_MS = 4000

function envNumber(key: string, fallback: number): number {
  const raw = process.env[key]
  if (!raw) return fallback
  const n = Number(raw)
  return Number.isFinite(n) ? n : fallback
}

function envFlag(key: string): boolean {
  const raw = process.env[key]?.trim().toLowerCase()
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on'
}

export interface WeatherNow {
  /** Whole degrees Fahrenheit, ready to print. */
  temperatureF: number
  city: string
  state: string | null
  /** "Phoenix, AZ" — what the banner labels the reading. */
  place: string
  /** True when this came back from Open-Meteo just now (or within the TTL). */
  isLive: boolean
  /** When the reading was taken; null when we're on the fallback value. */
  observedAt: string | null
  /** Above the advisory threshold, or forced on for a demo. */
  heatAdvisory: boolean
  /** True when DEMO_FORCE_HEAT_ADVISORY is turning the advisory on. */
  advisoryForced: boolean
  thresholdF: number
}

interface CacheEntry {
  value: { temperatureF: number; observedAt: string }
  fetchedAt: number
}

// Keyed by "city|state" so a multi-tenant deployment can't cross wires.
const readings = new Map<string, CacheEntry>()
const coordinates = new Map<string, { latitude: number; longitude: number } | null>()

async function getJson(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      // The TTL above is what limits how often we call out; Next must not layer
      // its own caching on top or the reading silently freezes.
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { accept: 'application/json' },
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    // Offline, DNS failure, timeout, malformed JSON — all the same to a caller
    // that just wants a number for a badge.
    return null
  }
}

/** City → lat/lon. Cached for the life of the process; cities don't move. */
async function resolveCoordinates(city: string, state: string | null) {
  const explicitLat = process.env.WEATHER_LATITUDE
  const explicitLon = process.env.WEATHER_LONGITUDE
  if (explicitLat && explicitLon) {
    const latitude = Number(explicitLat)
    const longitude = Number(explicitLon)
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) return { latitude, longitude }
  }

  const key = `${city}|${state ?? ''}`
  if (coordinates.has(key)) return coordinates.get(key)!

  const url = `${GEOCODE_URL}?name=${encodeURIComponent(city)}&count=5&language=en&format=json`
  const data = (await getJson(url)) as
    | { results?: { latitude: number; longitude: number; admin1?: string; country_code?: string }[] }
    | null

  const results = data?.results ?? []
  // Prefer a match in the right state, then the US, then whatever came first.
  // The state check is a prefix match against the full name ("AZ" → "Arizona"),
  // which is ambiguous for a few pairs (MA/Maryland). Pin WEATHER_LATITUDE and
  // WEATHER_LONGITUDE for a city where that matters.
  const match =
    (state ? results.find(r => r.admin1?.toLowerCase().startsWith(state.toLowerCase())) : undefined) ??
    results.find(r => r.country_code === 'US') ??
    results[0]

  const coords = match ? { latitude: match.latitude, longitude: match.longitude } : null
  coordinates.set(key, coords)
  return coords
}

async function readTemperature(city: string, state: string | null) {
  const coords = await resolveCoordinates(city, state)
  if (!coords) return null

  const url =
    `${FORECAST_URL}?latitude=${coords.latitude}&longitude=${coords.longitude}` +
    `&current=temperature_2m&temperature_unit=fahrenheit&timezone=auto`

  const data = (await getJson(url)) as
    | { current?: { temperature_2m?: number; time?: string } }
    | null

  const temp = data?.current?.temperature_2m
  if (typeof temp !== 'number' || !Number.isFinite(temp)) return null

  return { temperatureF: Math.round(temp), observedAt: data?.current?.time ?? new Date().toISOString() }
}

/**
 * Current conditions for the company's city.
 *
 * `cache()` dedupes this within a single render (the layout and the Overview
 * page both ask for it); the TTL above dedupes across requests.
 */
export const getCurrentWeather = cache(
  async (cityInput?: string | null, stateInput?: string | null): Promise<WeatherNow> => {
    const city = process.env.WEATHER_CITY || cityInput || process.env.COMPANY_CITY || 'Phoenix'
    const state = process.env.WEATHER_STATE || stateInput || process.env.COMPANY_STATE || null
    const place = state ? `${city}, ${state}` : city

    const thresholdF = envNumber('HEAT_ADVISORY_THRESHOLD_F', 95)
    const fallbackF = envNumber('WEATHER_FALLBACK_TEMP_F', 108)
    const ttlMs = envNumber('WEATHER_CACHE_MINUTES', 15) * 60_000
    const advisoryForced = envFlag('DEMO_FORCE_HEAT_ADVISORY')
    const forcedTempRaw = process.env.DEMO_FORCE_TEMPERATURE_F
    const enabled = process.env.WEATHER_ENABLED === undefined || envFlag('WEATHER_ENABLED')

    const key = `${city}|${state ?? ''}`
    const cached = readings.get(key)
    const fresh = cached && Date.now() - cached.fetchedAt < ttlMs

    let reading = fresh ? cached!.value : null
    if (!reading && enabled) {
      const live = await readTemperature(city, state)
      if (live) {
        readings.set(key, { value: live, fetchedAt: Date.now() })
        reading = live
      } else if (cached) {
        // Open-Meteo is unreachable — a slightly stale real reading still beats
        // a made-up one, so keep showing the last good number.
        reading = cached.value
      }
    }

    // A forced temperature is for demos on a mild day; it overrides display but
    // is deliberately not written into the cache.
    const forcedTemp = forcedTempRaw !== undefined ? Number(forcedTempRaw) : NaN
    const usingForcedTemp = Number.isFinite(forcedTemp)

    const temperatureF = usingForcedTemp ? Math.round(forcedTemp) : reading?.temperatureF ?? fallbackF

    return {
      temperatureF,
      city,
      state,
      place,
      isLive: !usingForcedTemp && reading !== null,
      observedAt: usingForcedTemp ? null : reading?.observedAt ?? null,
      heatAdvisory: advisoryForced || temperatureF >= thresholdF,
      advisoryForced,
      thresholdF,
    }
  },
)
