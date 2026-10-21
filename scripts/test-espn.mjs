// Checks the parsers against saved real ESPN responses in fixtures/.
import { readFileSync } from 'node:fs'
import { parseScoreboard, parseRoster, parseGamelog, parseBoxscore, parseSeasons, parseTeams, etTime } from './lib/espn.mjs'
const f = (n) => JSON.parse(readFileSync(new URL(`../fixtures/${n}.json`, import.meta.url), 'utf8'))
const games = parseScoreboard(f('scoreboard-1021'))
console.log('games', games.length, games.slice(0, 3).map((g) => `${g.away.tri}@${g.home.tri} ${etTime(g.date)}`))
const roster = parseRoster(f('roster-bos'))
console.log('roster', roster.length, roster.slice(0, 3))
const rows = parseGamelog(f('gamelog-2026'))
console.log('rows', rows.length, rows[0], rows[rows.length - 1])
const avg = (k) => (rows.reduce((s, r) => s + r[k], 0) / rows.length).toFixed(1)
console.log('averages  min', avg('min'), 'pts', avg('pts'), 'reb', avg('reb'), 'ast', avg('ast'), '3pm', avg('tpm'))
console.log('current season rows (preseason only, expect 0):', parseGamelog(f('gamelog-2027')).length)

const box = parseBoxscore(f('summary-401869397'))
console.log('box score players', box.length, box.find((b) => b.id === '3202'))
console.log('seasons for 3202', parseSeasons(f('gamelog-2026')).length, parseSeasons(f('gamelog-2026')).slice(0, 3))
console.log('teams', parseTeams(f('teams')).length)
console.log('2012 rows', parseGamelog(f('gamelog-2012')).length, 'opponents', [...new Set(parseGamelog(f('gamelog-2012')).map((r) => r.opp))].sort().join(' '))
