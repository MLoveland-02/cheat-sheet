// Generates src/data/sample.json: fictional players with 40 game logs each.
// The real data pipeline will write a file with exactly this shape,
// so the app never needs to change when real data arrives.
import { writeFileSync } from 'node:fs'

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const N = 40
const rng = mulberry32(20261020)
const gauss = () => {
  const u = Math.max(rng(), 1e-9), v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
const draw = (mean, sd) => Math.max(0, Math.round(mean + sd * gauss()))

const games = [
  { id: 'g1', away: 'MIA', home: 'BOS', time: '19:00 ET' },
  { id: 'g2', away: 'UTA', home: 'MIN', time: '19:30 ET' },
  { id: 'g3', away: 'NYK', home: 'DEN', time: '21:00 ET' },
  { id: 'g4', away: 'LAC', home: 'PHX', time: '21:30 ET' },
  { id: 'g5', away: 'DAL', home: 'SAS', time: '22:00 ET' },
]

// m = mean, s = standard deviation. Optional home/away mean for pts.
const defs = [
  { id: 't-vance', name: 'T. Vance', team: 'BOS', pos: 'Center', gameId: 'g1', home: true, opp: 'MIA',
    min: 31.5, rest: 1, injury: null,
    pts: [14, 4], reb: [10.8, 1.7], ast: [2.2, 1.2], tpm: [0.1, 0.3] },
  { id: 'k-lindqvist', name: 'K. Lindqvist', team: 'MIN', pos: 'Guard', gameId: 'g2', home: true, opp: 'UTA',
    min: 33.8, rest: 2, injury: null,
    pts: [16.5, 5], reb: [3.8, 1.6], ast: [8.2, 1.9], tpm: [1.9, 1.1] },
  { id: 'd-reyes', name: 'D. Reyes', team: 'NYK', pos: 'Guard', gameId: 'g3', home: false, opp: 'DEN',
    min: 34.2, rest: 2, injury: null,
    pts: [24, 4.2], ptsHome: 21, ptsAway: 27, reb: [4.2, 1.5], ast: [5.6, 2], tpm: [2.4, 1.2] },
  { id: 'r-castellano', name: 'R. Castellano', team: 'PHX', pos: 'Forward', gameId: 'g4', home: true, opp: 'LAC',
    min: 35.1, rest: 1, injury: null,
    pts: [21, 4.5], reb: [8.2, 2], ast: [6.1, 2], tpm: [1.4, 1] },
  { id: 'a-brandt', name: 'A. Brandt', team: 'DAL', pos: 'Guard', gameId: 'g5', home: false, opp: 'SAS',
    min: 30.2, rest: 2, injury: null,
    pts: [18.5, 5], reb: [3, 1.4], ast: [3.2, 1.6], tpm: [3.9, 1.3] },
  { id: 'm-adeyemi', name: 'M. Adeyemi', team: 'DEN', pos: 'Center', gameId: 'g3', home: true, opp: 'NYK',
    min: 29.5, rest: 2, injury: 'Questionable (ankle)',
    pts: [19, 5], reb: [12.4, 2.5], ast: [2, 1.2], tpm: [0.3, 0.5] },
  { id: 'j-halvorsen', name: 'J. Halvorsen', team: 'LAC', pos: 'Forward', gameId: 'g4', home: false, opp: 'PHX',
    min: 32, rest: 0, injury: null,
    pts: [17.5, 5.5], reb: [6.5, 2], ast: [2.8, 1.5], tpm: [1.7, 1.1] },
  { id: 's-duran', name: 'S. Duran', team: 'SAS', pos: 'Guard', gameId: 'g5', home: true, opp: 'DAL',
    min: 33, rest: 2, injury: null,
    pts: [15, 5], reb: [4, 1.6], ast: [7.4, 2], tpm: [1.5, 1.1] },
]

const oppPool = ['ATL', 'CHI', 'CLE', 'HOU', 'IND', 'MEM', 'NOP', 'ORL', 'POR', 'SAC', 'TOR', 'WAS', 'DET', 'OKC', 'CHA', 'BKN', 'GSW', 'LAL', 'PHI', 'MIL']

// Planted stories so the sample slate has interesting cases.
// set = exact value at index, atLeast = lift values from index to the end.
const planted = {
  // Vance has an old run of 28, longer than any fixed window would show.
  't-vance': [{ stat: 'reb', from: 12, atLeast: 8 }],
  'k-lindqvist': [{ stat: 'ast', from: 33, atLeast: 6 }, { stat: 'ast', set: { 32: 4 } }, { stat: 'ast', from: 30, atLeast: 6, skip: [32] }],
  'd-reyes': [{ stat: 'pts', from: 34, atLeast: 20 }, { stat: 'pts', set: { 33: 18 } }, { stat: 'pts', from: 30, atLeast: 20, skip: [33] }],
  'r-castellano': [{ stat: 'pra', from: 30, atLeast: 35, skip: [31, 34] }, { stat: 'pra', set: { 31: 32, 34: 33 } }, { stat: 'ast', from: 14, atLeast: 6 }],
  'a-brandt': [{ stat: 'tpm', from: 30, atLeast: 3, skip: [31, 35] }, { stat: 'tpm', set: { 31: 2, 35: 1 } }],
  // Strong over the last 10, weak over the last 20: the window matters.
  's-duran': [{ stat: 'ast', from: 30, atLeast: 6 }, { stat: 'ast', set: { 22: 3, 24: 4, 26: 3, 27: 4, 28: 2 } }],
}

function applyPlanted(def, log) {
  const rules = planted[def.id] || []
  for (const r of rules) {
    if (r.atLeast != null) {
      for (let i = r.from; i < N; i++) {
        if (r.skip && r.skip.includes(i)) continue
        const bump = Math.floor(rng() * 3)
        if (r.stat === 'pra') {
          const g = log[i]
          const need = r.atLeast + bump - (g.pts + g.reb + g.ast)
          if (need > 0) g.pts += need
        } else if (log[i][r.stat] < r.atLeast) {
          log[i][r.stat] = r.atLeast + bump
        }
      }
    }
  }
  for (const r of rules) {
    if (!r.set) continue
    for (const [k, v] of Object.entries(r.set)) {
      const g = log[Number(k)]
      if (r.stat === 'pra') {
        const diff = v - (g.pts + g.reb + g.ast)
        g.pts = Math.max(0, g.pts + diff)
      } else g[r.stat] = v
    }
  }
}

const players = defs.map((d) => {
  const log = []
  for (let i = 0; i < N; i++) {
    const home = i % 2 === 0
    const ptsMean = d.ptsHome != null ? (home ? d.ptsHome : d.ptsAway) : d.pts[0]
    log.push({
      home,
      opp: oppPool[(i * 7 + d.id.length) % oppPool.length],
      min: Math.max(12, Math.round(d.min + 2.5 * gauss())),
      pts: draw(ptsMean, d.pts[1]),
      reb: draw(d.reb[0], d.reb[1]),
      ast: draw(d.ast[0], d.ast[1]),
      tpm: draw(d.tpm[0], d.tpm[1]),
    })
  }
  applyPlanted(d, log)
  const { pts, reb, ast, tpm, ptsHome, ptsAway, ...meta } = d
  return { ...meta, minutes: d.min, restDays: d.rest, log }
})

const notes = [
  { id: 'n1', playerId: 'd-reyes', user: 'courtside_kev', trusted: true, ago: '2h ago',
    body: 'Faces his former team tonight. Has scored 22 or more in three of his last four against them.',
    tags: ['Revenge game', 'Away'], check: '20+ PTS in 3 of 4 games tagged "revenge". Small sample.', votes: 18 },
  { id: 'n2', playerId: 'd-reyes', user: 'boxscore_bea', trusted: true, ago: '5h ago',
    body: 'New coach has been sitting starters earlier in blowouts, so check the spread before reading the line.',
    tags: ['Coach change', 'Blowout risk'], check: '20+ PTS in 4 of 6 games won by 10 or more. Small sample.', votes: 11 },
  { id: 'n3', playerId: 't-vance', user: 'glasswork', trusted: true, ago: '3h ago',
    body: 'MIA often goes small, and that tends to push his rebound chances up.',
    tags: ['Matchup'], check: '8+ REB in 3 of 3 games tagged "small lineup". Tiny sample.', votes: 9 },
  { id: 'n4', playerId: 'a-brandt', user: 'pacewatch', trusted: true, ago: '1h ago',
    body: 'SAS plays fast, and more possessions usually means more threes for him.',
    tags: ['Pace'], check: '3+ 3PM in 5 of the last 6 games against top-10 pace teams. Small sample.', votes: 7 },
  { id: 'n5', playerId: 'm-adeyemi', user: 'courtside_kev', trusted: true, ago: '40m ago',
    body: 'Listed as questionable. Check the injury report before trusting the rebound numbers.',
    tags: ['Injury'], check: 'No stats check available for injury notes.', votes: 14 },
]

const out = {
  isSample: true,
  label: 'Sample data',
  generatedAt: '2026-10-20T00:00:00Z',
  games,
  players,
  notes,
}
writeFileSync(new URL('../src/data/sample.json', import.meta.url), JSON.stringify(out))
console.log('players', players.length, 'notes', notes.length)
