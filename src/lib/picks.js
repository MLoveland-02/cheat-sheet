import { STATS, DATA, nextGame } from './stats'

// scripts/fetch-nba.mjs keeps final box scores in src/data/results.json (last 3 weeks).
const resultFiles = import.meta.glob('../data/results.json', { eager: true })
export const RESULTS = Object.values(resultFiles)[0]?.default || { games: {}, days: {} }

// Box score row: [min, pts, reb, ast, 3pm]
export function statOf(row, stat) {
  const [, pts, reb, ast, tpm] = row
  return stat === 'pra' ? pts + reb + ast : stat === 'pts' ? pts : stat === 'reb' ? reb : stat === 'ast' ? ast : tpm
}

export const pickId = (p) => `${p.slateDate}:${p.playerId}:${p.stat}`
export const pickLabel = (k) => `${k.line}+ ${STATS[k.stat].label}`
export const isLocked = (k, now = Date.now()) => now >= Date.parse(k.start)

// status: open (can still change) | live (game on or awaiting the box score) | hit | miss | void
export function gradePick(k, results = RESULTS, now = Date.now()) {
  const row = results.days?.[k.slateDate]?.[k.playerId]
  if (row && row[0] > 0) {
    const actual = statOf(row, k.stat)
    return { status: actual >= k.line ? 'hit' : 'miss', actual }
  }
  if (row || results.games?.[k.gameId]) return { status: 'void', actual: null } // game final, player did not play
  return { status: isLocked(k, now) ? 'live' : 'open', actual: null }
}

export function makePick(p, stat, line) {
  const n = nextGame(p) // works for tonight's players and for bench players with a later game
  return {
    playerId: p.id, name: p.name, photo: p.photo || null, team: p.team, opp: n?.opp ?? p.opp, home: n?.home ?? p.home,
    stat, line, slateDate: n?.date || DATA.slateDate, gameId: n?.id || p.gameId || null,
    start: n?.start || `${n?.date || DATA.slateDate}T23:00Z`,
  }
}
