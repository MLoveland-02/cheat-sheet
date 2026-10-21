import { STATS } from './stats'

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
