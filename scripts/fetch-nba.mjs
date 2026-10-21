// Builds public/data/live.json from ESPN's public NBA feeds.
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
import { parseScoreboard, parseTeams, parseRoster, parseGamelog, parseBoxscore, parseStarters, shortName, etDate, etTime } from './lib/espn.mjs'
import { SITE, WEB, fetchJson, pool as runPool } from './lib/http.mjs'
import { flagGame, worthChecking } from './lib/freaks.mjs'

const useCache = process.argv.includes('--cached')
const CACHE = new URL('../.cache/', import.meta.url)
const OUT = new URL('../public/data/live.json', import.meta.url)
mkdirSync(CACHE, { recursive: true })

const SHORT_LOG_MINUTES = 12 // players below this (average of last 10 games) keep a shorter log, to keep live.json small
const MAX_LOG = 120 // most recent games kept per player
const SHORT_LOG = 60
const CONCURRENCY = 6
const RESULTS = new URL('../public/data/results.json', import.meta.url)
const FREAKS = new URL('../public/data/freaks.json', import.meta.url)
const BENCH = new URL('../public/data/bench.json', import.meta.url)
const STARTERS = new URL('./state/starters.json', import.meta.url)

// Who started which game, from box scores: { gameId: [player ids] }. Grows by about 11 games a day.
let starters = {}
if (existsSync(STARTERS)) {
  try {
    starters = JSON.parse(readFileSync(STARTERS, 'utf8')).games || {}
  } catch {
    /* start fresh */
  }
}
async function ensureStarters(gids) {
  const need = [...new Set(gids)].filter((g) => g && !starters[g]?.length).slice(0, 600)
  let failed = 0
  await runPool(need, async (g) => {
    try {
      starters[g] = parseStarters(await fetchJson(`${SITE}/summary?event=${g}`))
    } catch {
      failed++
    }
  }, 4)
  if (need.length) writeFileSync(STARTERS, JSON.stringify({ updatedAt: new Date().toISOString(), games: starters }))
  console.log(`  starters: ${need.length} box scores fetched, ${failed} failed, ${Object.keys(starters).length} on file`)
}
// Starts in the last 10 games we have box scores for: { started, of }.
function startInfo(id, log) {
  const last = log.slice(-10).filter((r) => r.gid && starters[r.gid]?.length)
  return { started: last.filter((r) => starters[r.gid].includes(id)).length, of: last.length }
}
const noGid = (log) => log.map(({ gid, ...r }) => r)
const LIVE_PREV = OUT // the previous run's live.json: its player logs give us baselines for free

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
const [yy, mm] = todayET.split('-').map(Number)
const startYear = mm >= 9 ? yy : yy - 1 // season 2026-27 starts in autumn 2026
const PREV = startYear // ESPN names a season by the year it ends: 2026 = 2025-26
const CURR = startYear + 1

// ---- 0. Final box scores, so picks can be graded --------------------------
// Keeps the last 3 weeks of finished games in public/data/results.json:
//   games: { gameId: 'YYYY-MM-DD' }  days: { 'YYYY-MM-DD': { playerId: [min, pts, reb, ast, 3pm] } }
async function updateResults() {
  let res = { updatedAt: null, games: {}, days: {}, scanned: {} }
  if (existsSync(RESULTS)) {
    try {
      res = { scanned: {}, ...JSON.parse(readFileSync(RESULTS, 'utf8')) }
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
        if (ev.status?.type?.state === 'post' && (!res.games[ev.id] || !res.scanned[ev.id])) finals.push({ id: String(ev.id), date: etDate(ev.date) })
      }
    } catch (e) {
      console.warn(`  scoreboard ${d}: ${e.message}`)
    }
  }

  // Baselines: players already in the last live.json come with their logs; others are fetched on demand.
  const known = new Map()
  if (existsSync(LIVE_PREV)) {
    try {
      for (const p of JSON.parse(readFileSync(LIVE_PREV, 'utf8')).players || []) known.set(p.id, p.log)
    } catch {
      /* no baseline file */
    }
  }
  const debug = { games: finals.length, lines: 0, checked: 0, fetched: 0, failed: 0, flagged: 0, errors: [] }
  const items = []
  const priorFor = async (id, date) => {
    let log = known.get(id)
    if (!log) {
      debug.fetched++
      const curr = await fetchJson(`${WEB}/athletes/${id}/gamelog?season=${CURR}`).then(parseGamelog)
      let rows = curr.filter((r) => r.date < date)
      if (rows.length < 20) {
        const prev = await fetchJson(`${WEB}/athletes/${id}/gamelog?season=${PREV}`).then(parseGamelog)
        rows = [...prev, ...rows]
      }
      log = rows
    }
    return log.filter((r) => r.date < date).sort((a, b) => a.date.localeCompare(b.date))
  }

  await runPool(finals, async (f) => {
    let box
    try {
      box = parseBoxscore(await fetchJson(`${SITE}/summary?event=${f.id}`))
    } catch (e) {
      console.warn(`  box score ${f.id}: ${e.message}`)
      return
    }
    const day = (res.days[f.date] ||= {})
    for (const b of box) day[b.id] = [b.min, b.pts, b.reb, b.ast, b.tpm]
    res.games[f.id] = f.date
    debug.lines += box.length
    for (const b of box) {
      if (!known.has(b.id) && !worthChecking(b)) continue
      debug.checked++
      try {
        const flag = flagGame(b, await priorFor(b.id, f.date))
        if (flag) {
          debug.flagged++
          items.push({ date: f.date, gameId: f.id, id: b.id, name: b.name, full: b.full, team: b.team, opp: b.opp, home: b.home, min: b.min, ...flag })
        }
      } catch (e) {
        debug.failed++
        if (debug.errors.length < 5) debug.errors.push(`${b.name}: ${e.message}`)
      }
    }
    if (debug.failed <= debug.checked * 0.3) res.scanned[f.id] = f.date // retry next run if too many lookups failed
  }, 3)

  const cutoff = new Date(Date.parse(`${todayET}T12:00:00Z`) - 21 * 86400000).toISOString().slice(0, 10)
  for (const d of Object.keys(res.days)) if (d < cutoff) delete res.days[d]
  for (const m of [res.games, res.scanned]) for (const [g, d] of Object.entries(m)) if (d < cutoff) delete m[g]
  res.updatedAt = new Date().toISOString()
  writeFileSync(RESULTS, JSON.stringify(res))

  // Merge with what earlier runs found.
  let old = []
  if (existsSync(FREAKS)) {
    try {
      old = JSON.parse(readFileSync(FREAKS, 'utf8')).items || []
    } catch {
      /* start fresh */
    }
  }
  const key = (i) => `${i.gameId}:${i.id}`
  const merged = new Map(old.filter((i) => i.date >= cutoff).map((i) => [key(i), i]))
  for (const i of items) merged.set(key(i), i)
  const all = [...merged.values()].sort((a, b) => b.date.localeCompare(a.date) || b.score - a.score)
  writeFileSync(FREAKS, JSON.stringify({ updatedAt: res.updatedAt, items: all, debug }))
  console.log(`  ${finals.length} games read; ${Object.keys(res.games).length} on file; ${debug.flagged} odd lines flagged (${debug.checked} checked, ${debug.fetched} logs fetched, ${debug.failed} failed)`)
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

// Every team's next game in the coming week, so the info panel can answer for players not on tonight's slate.
const upcoming = {}
for (let add = 0; add <= 8; add++) {
  const d = new Date(Date.parse(`${todayET}T12:00:00Z`) + add * 86400000).toISOString().slice(0, 10)
  let day = []
  try {
    day = await cached(`scoreboard-${d}.json`, async () => parseScoreboard(await fetchJson(`${SITE}/scoreboard?dates=${d.replace(/-/g, '')}`)))
  } catch (e) {
    console.warn(`  schedule ${d}: ${e.message}`)
  }
  for (const g of day) {
    const time = `${etTime(g.date)} ET`
    upcoming[g.home.tri] ||= { id: g.id, date: d, opp: g.away.tri, home: true, time, start: g.date }
    upcoming[g.away.tri] ||= { id: g.id, date: d, opp: g.home.tri, home: false, time, start: g.date }
  }
}
console.log(`  next game known for ${Object.keys(upcoming).length} teams`)

const games = slate.map((g) => ({ id: g.id, away: g.away.tri, home: g.home.tri, time: `${etTime(g.date)} ET`, start: g.date }))

// A team's next game: tonight's slate first, then the lookahead.
function nextGameFor(tri) {
  const g = slate.find((x) => x.home.tri === tri || x.away.tri === tri)
  if (g) {
    const home = g.home.tri === tri
    return { id: g.id, date: slateDate, opp: home ? g.away.tri : g.home.tri, home, time: `${etTime(g.date)} ET`, start: g.date }
  }
  return upcoming[tri] || null
}

// ---- 2. Rosters: every team, every player -----------------------------------------
console.log('Rosters')
const teams = parseTeams(await cached('teams.json', async () => fetchJson(`${SITE}/teams`)))
const rosters = await pool(teams, (t) => cached(`roster-${t.id}.json`, async () => parseRoster(await fetchJson(`${SITE}/teams/${t.id}/roster`))))
const candidates = []
teams.forEach((t, i) => {
  for (const a of rosters[i]) candidates.push({ ...a, tri: t.tri })
})
console.log(`  ${candidates.length} players on ${teams.length} teams`)

// ---- 3. Game logs -----------------------------------------------------------
console.log('Game logs (this takes a few minutes)')
let bothFailed = 0
const logs = await pool(candidates, async (a) => {
  const one = async (season) => {
    try {
      return await cached(`log-${a.id}-${season}.json`, async () => parseGamelog(await fetchJson(`${WEB}/athletes/${a.id}/gamelog?season=${season}`)))
    } catch {
      return null // a missing season is normal (rookies, injuries)
    }
  }
  const prev = await one(PREV)
  const curr = await one(CURR)
  if (prev === null && curr === null) {
    bothFailed++
    console.warn(`  no log for ${a.name}`)
  }
  return [...(prev || []), ...(curr || [])]
})
if (bothFailed > candidates.length * 0.2) throw new Error(`${bothFailed} of ${candidates.length} game logs failed. ESPN may be blocking this network.`)

// ---- 4. Build the file --------------------------------------------------------
const dayMs = 86400000
const players = []
candidates.forEach((a, i) => {
  const rows = logs[i].sort((x, y) => x.date.localeCompare(y.date))
  const last10 = rows.slice(-10)
  const avgMin = last10.length ? last10.reduce((sum, r) => sum + r.min, 0) / last10.length : null
  const next = nextGameFor(a.tri)
  const gap = rows.length ? Math.round((Date.parse(next?.date || slateDate) - Date.parse(rows[rows.length - 1].date)) / dayMs) : null
  players.push({
    id: a.id,
    name: shortName(a.name),
    full: a.name,
    team: a.tri,
    pos: a.pos,
    photo: a.photo,
    years: a.years,
    gameId: next?.id || null,
    home: next ? next.home : null,
    opp: next?.opp || null,
    next,
    minutes: avgMin == null ? null : Math.round(avgMin * 10) / 10,
    restDays: gap == null || gap > 7 ? null : Math.max(0, gap - 1), // null early in the season, when the last game was months ago
    injury: a.injury,
    log: rows.slice(-(avgMin != null && avgMin < SHORT_LOG_MINUTES ? SHORT_LOG : MAX_LOG)),
  })
})
players.sort((a, b) => a.name.localeCompare(b.name))
if (!players.length) throw new Error('No players matched.')

console.log('Starters')
await ensureStarters(players.flatMap((p) => p.log.slice(-10).map((r) => r.gid)))
for (const p of players) {
  Object.assign(p, startInfo(p.id, p.log))
  p.log = noGid(p.log)
}

const out = {
  isSample: false,
  label: 'Live data',
  generatedAt: new Date().toISOString(),
  slateDate,
  source: 'ESPN',
  upcoming,
  games,
  players,
  notes: [],
}
writeFileSync(OUT, JSON.stringify(out))

// ---- 5. Recent game logs for players flagged on the Oddities tab ------------------
// Bench players are not in live.json, so the info panel reads their logs from here.
console.log('Oddities players')
try {
  const cut = new Date(Date.parse(`${todayET}T12:00:00Z`) - 7 * dayMs).toISOString().slice(0, 10)
  const inLive = new Set(players.map((p) => p.id))
  const recent = new Map()
  if (existsSync(FREAKS)) {
    for (const i of JSON.parse(readFileSync(FREAKS, 'utf8')).items || []) {
      if (i.date >= cut && !inLive.has(i.id) && !recent.has(i.id)) recent.set(i.id, i)
    }
  }
  let oldBench = {}
  if (existsSync(BENCH)) {
    try {
      oldBench = Object.fromEntries((JSON.parse(readFileSync(BENCH, 'utf8')).players || []).map((p) => [p.id, p]))
    } catch {
      /* start fresh */
    }
  }
  let benchFailed = 0
  const fresh = await pool([...recent.values()], async (i) => {
    try {
      let rows = await fetchJson(`${WEB}/athletes/${i.id}/gamelog?season=${CURR}`).then(parseGamelog)
      if (rows.length < 20) rows = [...(await fetchJson(`${WEB}/athletes/${i.id}/gamelog?season=${PREV}`).then(parseGamelog)), ...rows]
      return { id: i.id, name: i.name, full: i.full || null, team: i.team, log: rows.sort((a, b) => a.date.localeCompare(b.date)).slice(-40) }
    } catch (e) {
      benchFailed++
      console.warn(`  ${i.name}: ${e.message}`)
      return oldBench[i.id] || null
    }
  })
  const got = fresh.filter(Boolean)
  await ensureStarters(got.flatMap((p) => (p.log || []).slice(-10).map((r) => r.gid)))
  for (const p of got) {
    if (p.log.some((r) => r.gid)) Object.assign(p, startInfo(p.id, p.log))
    p.log = noGid(p.log)
  }
  writeFileSync(BENCH, JSON.stringify({ updatedAt: new Date().toISOString(), players: got }))
  console.log(`  ${recent.size} players, ${benchFailed} failed`)
} catch (e) {
  console.warn(`  skipped: ${e.message}`)
}
console.log(`\nWrote public/data/live.json: ${players.length} players across ${games.length} games (${slateDate}).`)
console.log('Players per game:', games.map((g) => `${g.away}@${g.home} ${players.filter((p) => p.gameId === g.id).length}`).join(', '))
