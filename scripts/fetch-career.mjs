// Builds public/data/career.json: every player's career totals against each opponent
// (regular season, all seasons up to last season). Slow (a few thousand requests), so it
// is run by hand now and then, not every day. This season's games come from live.json.
//
//   npm run career
import { writeFileSync, readFileSync } from 'node:fs'
import { parseRoster, parseGamelog, parseSeasons, parseTeams, etDate } from './lib/espn.mjs'
import { SITE, WEB, fetchJson, pool } from './lib/http.mjs'

const OUT = new URL('../public/data/career.json', import.meta.url)
const todayET = etDate(new Date())
const [yy, mm] = todayET.split('-').map(Number)
const PREV = (mm >= 9 ? yy : yy - 1) // last completed season, ESPN-style (2026 = 2025-26)

console.log('Teams and rosters')
const teams = parseTeams(await fetchJson(`${SITE}/teams`))
const rosters = await pool(teams, (t) => fetchJson(`${SITE}/teams/${t.id}/roster`).then(parseRoster))
// Keep what an earlier run already found; only fetch players still missing.
let prior = {}
try {
  prior = JSON.parse(readFileSync(OUT, 'utf8')).players || {}
} catch {
  /* first run */
}
const allAthletes = rosters.flat().filter((a) => a.years !== 0)
const athletes = allAthletes.filter((a) => !prior[a.id])
console.log(`  ${athletes.length} players`)

console.log('Career game logs (several minutes)')
let failed = 0
let done = 0
const result = await pool(
  athletes,
  async (a) => {
    try {
      // The first request also tells us which seasons this player has played.
      const first = await fetchJson(`${WEB}/athletes/${a.id}/gamelog?season=${PREV}`)
      const seasons = parseSeasons(first).filter((s) => s <= PREV)
      let rows = parseGamelog(first)
      for (const s of seasons) {
        if (s === PREV) continue
        try {
          rows = rows.concat(parseGamelog(await fetchJson(`${WEB}/athletes/${a.id}/gamelog?season=${s}`)))
        } catch (e) {
          console.warn(`  ${a.name} season ${s} skipped: ${e.message}`)
        }
      }
      const byOpp = {}
      for (const r of rows) {
        const o = (byOpp[r.opp] ||= [0, 0, 0, 0, 0])
        o[0] += 1
        o[1] += r.pts
        o[2] += r.reb
        o[3] += r.ast
        o[4] += r.tpm
      }
      if (++done % 50 === 0) console.log(`  ${done} of ${athletes.length}`)
      return [a.id, byOpp]
    } catch (e) {
      failed++
      console.warn(`  skipped ${a.name}: ${e.message}`)
      return null
    }
  },
  8,
)
if (failed > athletes.length * 0.1) throw new Error(`${failed} of ${athletes.length} players failed. ESPN may be blocking this network.`)

const players = { ...prior, ...Object.fromEntries(result.filter(Boolean).filter(([, o]) => Object.keys(o).length)) }
const out = { builtAt: new Date().toISOString(), through: PREV, fields: ['games', 'pts', 'reb', 'ast', 'tpm'], players }
writeFileSync(OUT, JSON.stringify(out))
console.log(`\nWrote public/data/career.json: ${Object.keys(players).length} players, ${Math.round(JSON.stringify(out).length / 1024)} KB.`)
