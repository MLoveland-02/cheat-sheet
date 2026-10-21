// Builds src/data/live.json from ESPN's public NBA feeds.
//
//   npm run data              fetch fresh data
//   npm run data -- --cached  reuse the last download (no network)
//
// Steps:
//   1. Find the next game day with games that have not started.
//   2. Load the roster of every team playing (position, photo, injury status).
//   3. Download each rotation player's regular-season game log for last season and this season.
//   4. Write the same shape as src/data/sample.json, so the app needs no changes.
//
// Note: NBA's own feeds block cloud servers; ESPN's do not, so this also runs on GitHub Actions.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { parseScoreboard, parseRoster, parseGamelog, parseBoxscore, shortName, etDate, etTime } from './lib/espn.mjs'
import { SITE, WEB, fetchJson, pool as runPool } from './lib/http.mjs'

const useCache = process.argv.includes('--cached')
const CACHE = new URL('../.cache/', import.meta.url)
const OUT = new URL('../src/data/live.json', import.meta.url)
mkdirSync(CACHE, { recursive: true })

const MIN_GAMES = 10 // need at least this many games on record
const MIN_MINUTES = 18 // average over the last 10 games; below this, props are rare
const MAX_LOG = 120 // most recent games kept per player
const CONCURRENCY = 6
const RESULTS = new URL('../src/data/results.json', import.meta.url)

// Fetch with a small on-disk cache of the *parsed* result.
async function cached(name, load) {
  const file = new URL(name, CACHE)
  if (useCache && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
  const value = await load()
  writeFileSync(file, JSON.stringify(value))
  return value
}

const pool = (items, worker) => runPool(items, worker, CONCURRENCY)

const todayET = etDate(new Date())

// ---- 0. Final box scores, so picks can be graded --------------------------
// Keeps the last 3 weeks of finished games in src/data/results.json:
//   games: { gameId: 'YYYY-MM-DD' }  days: { 'YYYY-MM-DD': { playerId: [min, pts, reb, ast, 3pm] } }
async function updateResults() {
  let res = { updatedAt: null, games: {}, days: {} }
  if (existsSync(RESULTS)) {
    try {
      res = JSON.parse(readFileSync(RESULTS, 'utf8'))
    } catch {
      /* start fresh */
    }
  }
  const finals = []
  for (let back = 0; back <= 3; back++) {
    const d = new Date(Date.parse(`${todayET}T12:00:00Z`) - back * 86400000).toISOString().slice(0, 10)
    try {
      const sb = await fetchJson(`${SITE}/scoreboard?dates=${d.replace(/-/g, '')}`)
      for (const ev of sb.events || []) {
        if (ev.status?.type?.state === 'post' && !res.games[ev.id]) finals.push({ id: String(ev.id), date: etDate(ev.date) })
      }
    } catch (e) {
      console.warn(`  scoreboard ${d}: ${e.message}`)
    }
  }
  await runPool(finals, async (f) => {
    try {
      const box = parseBoxscore(await fetchJson(`${SITE}/summary?event=${f.id}`))
      const day = (res.days[f.date] ||= {})
      for (const b of box) day[b.id] = [b.min, b.pts, b.reb, b.ast, b.tpm]
      res.games[f.id] = f.date
    } catch (e) {
      console.warn(`  box score ${f.id}: ${e.message}`)
    }
  }, 4)
  const cutoff = new Date(Date.parse(`${todayET}T12:00:00Z`) - 21 * 86400000).toISOString().slice(0, 10)
  for (const d of Object.keys(res.days)) if (d < cutoff) delete res.days[d]
  for (const [g, d] of Object.entries(res.games)) if (d < cutoff) delete res.games[g]
  res.updatedAt = new Date().toISOString()
  writeFileSync(RESULTS, JSON.stringify(res))
  console.log(`  ${finals.length} new final games; ${Object.keys(res.games).length} on file`)
}
if (!useCache) {
  console.log('Results')
  try {
    await updateResults()
  } catch (e) {
    console.warn(`  results step skipped: ${e.message}`)
  }
}

// ---- 1. The slate ----------------------------------------------------------
const [yy, mm] = todayET.split('-').map(Number)
const startYear = mm >= 9 ? yy : yy - 1 // season 2026-27 starts in autumn 2026
const PREV = startYear // ESPN names a season by the year it ends: 2026 = 2025-26
const CURR = startYear + 1

console.log('Slate')
let slateDate = null
let slate = []
for (let add = 0; add <= 10 && !slate.length; add++) {
  const d = new Date(Date.parse(`${todayET}T12:00:00Z`) + add * 86400000).toISOString().slice(0, 10)
  const games = await cached(`scoreboard-${d}.json`, async () => parseScoreboard(await fetchJson(`${SITE}/scoreboard?dates=${d.replace(/-/g, '')}`)))
  if (games.length) {
    slate = games
    slateDate = d
  }
}
if (!slate.length) throw new Error('No upcoming games found in the next 10 days.')
console.log(`  ${slateDate}: ${slate.length} games`)

const teamInfo = new Map() // team id -> { tri, gameId, home, opp }
const games = slate.map((g) => {
  teamInfo.set(g.home.id, { tri: g.home.tri, gameId: g.id, home: true, opp: g.away.tri })
  teamInfo.set(g.away.id, { tri: g.away.tri, gameId: g.id, home: false, opp: g.home.tri })
  return { id: g.id, away: g.away.tri, home: g.home.tri, time: `${etTime(g.date)} ET`, start: g.date }
})

// ---- 2. Rosters -------------------------------------------------------------
console.log('Rosters')
const teamIds = [...teamInfo.keys()]
const rosters = await pool(teamIds, (tid) => cached(`roster-${tid}.json`, async () => parseRoster(await fetchJson(`${SITE}/teams/${tid}/roster`))))
const candidates = []
teamIds.forEach((tid, i) => {
  for (const a of rosters[i]) {
    if (a.years === 0) continue // rookies have no NBA history yet
    if (a.injury === 'Out') continue // not playing tonight
    candidates.push({ ...a, teamId: tid })
  }
})
console.log(`  ${candidates.length} candidates on ${teamIds.length} teams`)

// ---- 3. Game logs -----------------------------------------------------------
console.log('Game logs (this takes a minute or two)')
let failed = 0
const logs = await pool(candidates, async (a) => {
  try {
    const prev = await cached(`log-${a.id}-${PREV}.json`, async () => parseGamelog(await fetchJson(`${WEB}/athletes/${a.id}/gamelog?season=${PREV}`)))
    const recent = prev.slice(-10)
    const prevAvg = recent.length ? recent.reduce((s, r) => s + r.min, 0) / recent.length : 0
    if (prevAvg < MIN_MINUTES - 6) return prev // clearly a bench player, skip the second request
    const curr = await cached(`log-${a.id}-${CURR}.json`, async () => parseGamelog(await fetchJson(`${WEB}/athletes/${a.id}/gamelog?season=${CURR}`)))
    return [...prev, ...curr]
  } catch (e) {
    failed++
    console.warn(`  skipped ${a.name}: ${e.message}`)
    return []
  }
})
if (failed > candidates.length * 0.2) throw new Error(`${failed} of ${candidates.length} game logs failed. ESPN may be blocking this network.`)

// ---- 4. Build the file --------------------------------------------------------
const dayMs = 86400000
const players = []
candidates.forEach((a, i) => {
  const rows = logs[i].sort((x, y) => x.date.localeCompare(y.date))
  if (rows.length < MIN_GAMES) return
  const last10 = rows.slice(-10)
  const avgMin = last10.reduce((s, r) => s + r.min, 0) / last10.length
  if (avgMin < MIN_MINUTES) return
  const t = teamInfo.get(a.teamId)
  const gap = Math.round((Date.parse(slateDate) - Date.parse(rows[rows.length - 1].date)) / dayMs)
  players.push({
    id: a.id,
    name: shortName(a.name),
    team: t.tri,
    pos: a.pos,
    photo: a.photo,
    gameId: t.gameId,
    home: t.home,
    opp: t.opp,
    minutes: Math.round(avgMin * 10) / 10,
    restDays: gap > 7 ? null : Math.max(0, gap - 1), // null early in the season, when the last game was months ago
    injury: a.injury,
    log: rows.slice(-MAX_LOG),
  })
})
players.sort((a, b) => a.name.localeCompare(b.name))
if (!players.length) throw new Error('No players matched.')

const out = {
  isSample: false,
  label: 'Live data',
  generatedAt: new Date().toISOString(),
  slateDate,
  source: 'ESPN',
  games,
  players,
  notes: [],
}
writeFileSync(OUT, JSON.stringify(out))
console.log(`\nWrote src/data/live.json: ${players.length} players across ${games.length} games (${slateDate}).`)
console.log('Players per game:', games.map((g) => `${g.away}@${g.home} ${players.filter((p) => p.gameId === g.id).length}`).join(', '))
