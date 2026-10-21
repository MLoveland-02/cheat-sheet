// Runtime data lives in public/data/*.json and is fetched, not bundled.
// live.json (players, games) is needed to draw anything, so it loads before the app starts.
// career, freaks and results are only fetched when a screen asks for them.
const BASE = import.meta.env.BASE_URL
const url = (name) => `${BASE}data/${name}.json`

// Returns null when the file is missing (the SPA fallback answers with HTML) or the fetch fails.
async function optional(name) {
  try {
    const r = await fetch(url(name))
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  }
}

const once = (fn) => {
  let p
  return () => (p ||= fn())
}

const [live, bench] = await Promise.all([optional('live'), optional('bench')])
export const DATA = live && live.players && live.players.length ? live : (await import('../data/sample.json')).default
export const BENCH = bench?.players || []

export const loadCareer = once(() => optional('career'))
export const loadFreaks = once(async () => (await optional('freaks'))?.items || [])
export const loadResults = once(async () => (await optional('results')) || { games: {}, days: {} })
