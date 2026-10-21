// Builds src/data/live.json from NBA's public feeds.
//
//   npm run data              fetch fresh data
//   npm run data -- --cached  reuse the last downloaded files (no network)
//
// Run this from a normal home or office connection. NBA's feeds often refuse
// cloud servers, so it is not meant to run in the cloud.
//
// What it does:
//   1. Reads the league schedule and picks the next slate with unfinished games.
//   2. Downloads every player's game log for last season and this season
//      (one request per season).
//   3. Keeps rotation players on teams playing that day and writes the same
//      shape as src/data/sample.json, so the app needs no changes.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'

const useCache = process.argv.includes('--cached')
const CACHE = new URL('../.cache/', import.meta.url)
const OUT = new URL('../src/data/live.json', import.meta.url)
mkdirSync(CACHE, { recursive: true })

const MIN_GAMES = 10 // need at least this many games on record
const MIN_MINUTES = 18 // average over the last 10 games; below this, props are rare
const MAX_LOG = 120 // most recent games kept per player

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://www.nba.com/',
  Origin: 'https://www.nba.com',
  'x-nba-stats-origin': 'stats',
  'x-nba-stats-token': 'true',
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function getJson(name, url, tries = 3) {
  const file = new URL(name, CACHE)
  if (useCache && existsSync(file)) {
    console.log(`  ${name}: using cached copy`)
    return JSON.parse(readFileSync(file, 'utf8'))
  }
  let last
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(60000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      writeFileSync(file, JSON.stringify(json))
      console.log(`  ${name}: downloaded`)
      return json
    } catch (e) {
      last = e
      console.warn(`  ${name}: attempt ${i} of ${tries} failed (${e.message})`)
      if (i < tries) await sleep(3000 * i)
    }
  }
  throw new Error(`Could not download ${url}\n  Last error: ${last.message}\n  If this says 403 or Access Denied, NBA is blocking this network. Try from home Wi-Fi, without a VPN.`)
}

// Today's date in US Eastern time, as YYYY-MM-DD.
const todayET = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())
const [yy, mm] = todayET.split('-').map(Number)
const startYear = mm >= 9 ? yy : yy - 1 // new season starts around October
const seasonName = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`
const SEASONS = [seasonName(startYear - 1), seasonName(startYear)]

// ---- 1. Schedule: which games are next ----------------------------------
console.log('Schedule')
const sched = await getJson('schedule.json', 'https://cdn.nba.com/static/json/staticData/scheduleLeagueV2.json')
const dates = sched?.leagueSchedule?.gameDates
if (!Array.isArray(dates)) {
  throw new Error(`Schedule file is not in the expected format. Top-level keys: ${Object.keys(sched || {}).join(', ')}`)
}
const allGames = dates.flatMap((d) => d.games || [])
const etDate = (g) => String(g.gameDateTimeEst || '').slice(0, 10)
const upcoming = allGames.filter((g) => g.gameStatus !== 3 && etDate(g) >= todayET).sort((a, b) => String(a.gameDateTimeEst).localeCompare(String(b.gameDateTimeEst)))
if (!upcoming.length) throw new Error('No upcoming games found in the schedule.')
const slateDate = etDate(upcoming[0])
const slate = allGames.filter((g) => etDate(g) === slateDate && g.gameStatus !== 3)
console.log(`  slate ${slateDate}: ${slate.length} games`)

const teamInfo = new Map() // tricode -> { gameId, home, opp }
const games = slate.map((g) => {
  const home = g.homeTeam.teamTricode
  const away = g.awayTeam.teamTricode
  teamInfo.set(home, { gameId: g.gameId, home: true, opp: away })
  teamInfo.set(away, { gameId: g.gameId, home: false, opp: home })
  return { id: g.gameId, away, home, time: `${String(g.gameDateTimeEst).slice(11, 16)} ET` }
})

// ---- 2. Player game logs ------------------------------------------------
const byPlayer = new Map() // personId -> { name, rows: [] }
for (const season of SEASONS) {
  console.log(`Game logs ${season}`)
  const url =
    'https://stats.nba.com/stats/leaguegamelog?Counter=0&DateFrom=&DateTo=&Direction=ASC&LeagueID=00' +
    `&PlayerOrTeam=P&Season=${season}&SeasonType=Regular%20Season&Sorter=DATE`
  const json = await getJson(`gamelog-${season}.json`, url)
  const rs = Array.isArray(json.resultSets) ? json.resultSets[0] : json.resultSet
  if (!rs || !Array.isArray(rs.headers) || !Array.isArray(rs.rowSet)) {
    throw new Error(`Game log for ${season} is not in the expected format. Top-level keys: ${Object.keys(json || {}).join(', ')}`)
  }
  const col = (n) => {
    const i = rs.headers.indexOf(n)
    if (i < 0) throw new Error(`Column ${n} missing. Columns present: ${rs.headers.join(', ')}`)
    return i
  }
  const C = { id: col('PLAYER_ID'), name: col('PLAYER_NAME'), team: col('TEAM_ABBREVIATION'), date: col('GAME_DATE'), matchup: col('MATCHUP'), min: col('MIN'), pts: col('PTS'), reb: col('REB'), ast: col('AST'), tpm: col('FG3M') }
  let kept = 0
  for (const r of rs.rowSet) {
    const min = Number(r[C.min])
    if (!(min > 0)) continue // did not play
    const matchup = String(r[C.matchup])
    const row = {
      date: String(r[C.date]).slice(0, 10),
      team: r[C.team],
      home: matchup.includes('vs.'),
      opp: matchup.trim().split(' ').pop(),
      min: Math.round(min),
      pts: Number(r[C.pts]) || 0,
      reb: Number(r[C.reb]) || 0,
      ast: Number(r[C.ast]) || 0,
      tpm: Number(r[C.tpm]) || 0,
    }
    const id = r[C.id]
    if (!byPlayer.has(id)) byPlayer.set(id, { name: r[C.name], rows: [] })
    byPlayer.get(id).rows.push(row)
    kept++
  }
  console.log(`  ${kept} player games`)
}

// ---- 3. Build the file ---------------------------------------------------
const shortName = (full) => {
  const parts = String(full).trim().split(/\s+/)
  return parts.length < 2 ? full : `${parts[0][0]}. ${parts.slice(1).join(' ')}`
}
const dayMs = 86400000
const players = []
for (const [personId, { name, rows }] of byPlayer) {
  rows.sort((a, b) => a.date.localeCompare(b.date))
  const latest = rows[rows.length - 1]
  const tonight = teamInfo.get(latest.team)
  if (!tonight || rows.length < MIN_GAMES) continue
  const last10 = rows.slice(-10)
  const avgMin = last10.reduce((s, r) => s + r.min, 0) / last10.length
  if (avgMin < MIN_MINUTES) continue
  const gap = Math.round((Date.parse(slateDate) - Date.parse(latest.date)) / dayMs)
  players.push({
    id: String(personId),
    personId,
    name: shortName(name),
    team: latest.team,
    pos: null,
    gameId: tonight.gameId,
    home: tonight.home,
    opp: tonight.opp,
    minutes: Math.round(avgMin * 10) / 10,
    restDays: Math.max(0, gap - 1),
    injury: null,
    log: rows.slice(-MAX_LOG).map(({ date, home, opp, min, pts, reb, ast, tpm }) => ({ date, home, opp, min, pts, reb, ast, tpm })),
  })
}
players.sort((a, b) => a.name.localeCompare(b.name))
if (!players.length) throw new Error('No players matched. Is the season data empty?')

const out = {
  isSample: false,
  label: 'Live data',
  generatedAt: new Date().toISOString(),
  slateDate,
  seasons: SEASONS,
  games,
  players,
  notes: [],
}
writeFileSync(OUT, JSON.stringify(out))
const perGame = Object.fromEntries(games.map((g) => [g.id, players.filter((p) => p.gameId === g.id).length]))
console.log(`\nWrote src/data/live.json: ${players.length} players across ${games.length} games (${slateDate}).`)
console.log('Players per game:', JSON.stringify(perGame))
