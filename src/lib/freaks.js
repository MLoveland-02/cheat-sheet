import { STATS, DATA, displayName } from './stats'

// scripts/fetch-nba.mjs writes src/data/freaks.json: box-score lines far out of character for the player.
const files = import.meta.glob('../data/freaks.json', { eager: true })
export const FREAKS = Object.values(files)[0]?.default?.items || []

const WORD = { pts: ['point', 'points'], reb: ['rebound', 'rebounds'], ast: ['assist', 'assists'], tpm: ['three', 'threes'] }
export const unit = (stat, n) => WORD[stat][n === 1 ? 0 : 1]
export const statName = (stat) => STATS[stat]?.label || stat.toUpperCase()

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

// A dry one-liner. The same line always comes back for the same game (no flicker between renders).
export function oneLiner(f) {
  const n = `${f.actual} ${unit(f.stat, f.actual)}`
  const a = f.avg
  const UP = [
    `${f.name} put up ${n}. Usually it's about ${a}.`,
    `${n} from ${f.name}. Nobody had that on their bingo card.`,
    `${f.name} against ${f.opp}: ${n}. The average is ${a}. Make of that what you will.`,
    `Somewhere, ${f.name} is still wondering where ${n} came from. Usually ${a}.`,
    `${f.name} decided that was the night: ${n}, against a usual ${a}.`,
    `${n} for ${f.name}. The ${f.opp} did not see that coming. Nor did anyone else.`,
  ]
  const DOWN = [
    `${f.name} finished with ${n}. The usual is ${a}. It happens.`,
    `${n} from ${f.name}, who normally gets ${a}. Everyone gets a night off.`,
    `${f.name} met ${f.opp} and managed ${n}. Typically ${a}.`,
    `Rough one for ${f.name}: ${n} against an average of ${a}.`,
    `${f.name} left ${n} on the sheet. Averages ${a}. We move on.`,
  ]
  const list = f.dir === 'up' ? UP : DOWN
  return list[hash(`${f.gameId}${f.id}`) % list.length]
}

export function detail(f) {
  const bits = [`${f.team} ${f.home === false ? '@' : 'vs'} ${f.opp}`, `${f.min} min`, `usually ${f.avg} ${unit(f.stat, f.avg)}`]
  if (f.dir === 'up') bits.push(f.actual > f.best ? 'best of their last 20' : `previous best ${f.best}`)
  return bits.join(' · ')
}

// ---- Regulars: players who often spike far above their own average --------------------------------
// A "spike" is a game at least double the player's average and at least 2 above it, judged over the last 40 games.
const SPIKE_STATS = ['pts', 'reb', 'ast', 'tpm']
const WINDOW = 40
const MIN_GAMES = 20
const MIN_SPIKES = 6
const MIN_AVG = 0.8 // below this an average says nothing

let cache = null
export function regulars() {
  if (cache) return cache
  const out = []
  for (const p of DATA.players) {
    let best = null
    for (const stat of SPIKE_STATS) {
      const v = p.log.slice(-WINDOW).map((g) => g[stat])
      if (v.length < MIN_GAMES) continue
      const avg = v.reduce((a, b) => a + b, 0) / v.length
      if (avg < MIN_AVG) continue
      const line = Math.ceil(Math.max(2 * avg, avg + 2))
      const hits = v.filter((x) => x >= line)
      if (hits.length < MIN_SPIKES) continue
      const cand = { p, stat, avg: Math.round(avg * 10) / 10, line, k: hits.length, n: v.length, last: hits.slice(-4), peak: Math.max(...hits) }
      if (!best || cand.k > best.k || (cand.k === best.k && cand.avg < best.avg)) best = cand
    }
    if (best) out.push(best)
  }
  cache = out.sort((a, b) => b.k - a.k || a.avg - b.avg || a.p.name.localeCompare(b.p.name))
  return cache
}

export function regularLine(r) {
  const w = unit(r.stat, 2)
  const name = displayName(r.p)
  const ratio = Math.round(r.n / r.k)
  const T = [
    `${name} averages ${r.avg} ${w}, but has put up ${r.line}+ in ${r.k} of the last ${r.n} games.`,
    `Quiet on paper (${r.avg} ${w}), ${name} still reaches ${r.line}+ about one game in ${ratio}.`,
    `${r.k} games out of ${r.n}: ${name} with ${r.line}+ ${w}. The average says ${r.avg}.`,
    `Don't be fooled by the ${r.avg} ${w} average. ${name} gets ${r.line}+ one game in ${ratio}.`,
  ]
  return T[hash(`${r.p.id}${r.stat}`) % T.length]
}

export function regularDetail(r) {
  const p = r.p
  return [`${p.team} ${p.home ? 'vs' : '@'} ${p.opp} tonight`, `latest spikes ${r.last.join(', ')}`, `peak ${r.peak}`].join(' · ')
}
