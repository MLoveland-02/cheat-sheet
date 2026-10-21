import sample from '../data/sample.json'

// scripts/fetch-nba.mjs writes src/data/live.json. If it exists, the app uses it.
const liveFiles = import.meta.glob('../data/live.json', { eager: true })
const live = Object.values(liveFiles)[0]?.default
export const DATA = live && live.players && live.players.length ? live : sample
// scripts/fetch-career.mjs writes src/data/career.json: career regular-season totals per opponent.
const careerFiles = import.meta.glob('../data/career.json', { eager: true })
export const CAREER = Object.values(careerFiles)[0]?.default || null

export const TIERS = [0.6, 0.7, 0.8, 0.9, 1]
export const STATS = {
  pts: { label: 'PTS', lines: [5, 8, 10, 15, 20, 25, 30, 35] },
  reb: { label: 'REB', lines: [3, 4, 6, 8, 10, 12, 14] },
  ast: { label: 'AST', lines: [3, 4, 5, 6, 8, 10, 12] },
  tpm: { label: '3PM', lines: [2, 3, 4, 5, 6] },
  pra: { label: 'PRA', lines: [10, 15, 20, 25, 30, 35, 40, 45, 50] },
}
export const STAT_KEYS = Object.keys(STATS)

export const value = (g, stat) => (stat === 'pra' ? g.pts + g.reb + g.ast : g[stat])

const frac = (h, n) => ({ h, n, r: n ? h / n : 0 })
const count = (vals, line) => frac(vals.filter((v) => v >= line).length, vals.length)

// Everything the app shows about one player, one stat and one line,
// worked out from the raw game logs (oldest game first, newest last).
// span = number of recent games for the headline hit rate; 0 means every game on record.
export const SPANS = [5, 10, 20, 0]
export const spanLabel = (s) => (s === 0 ? 'Season' : `L${s}`)
const spanKey = (s) => (s === 0 ? 'season' : `l${s}`)
export function ladder(p, stat, line, span = 10) {
  const vals = p.log.map((g) => value(g, stat))
  const l10 = vals.slice(-10)
  const win = span ? vals.slice(-span) : vals
  let run = 0
  for (let i = vals.length - 1; i >= 0 && vals[i] >= line; i--) run++
  const lastMissIdx = run < vals.length ? vals.length - 1 - run : -1
  return {
    stat,
    line,
    run,
    avg: Math.round((vals.slice(-20).reduce((a, b) => a + b, 0) / Math.max(1, vals.slice(-20).length)) * 10) / 10,
    lastMiss: lastMissIdx >= 0 ? vals[lastMissIdx] : null,
    w: count(win, line),
    hitsW: win.slice(-20).map((v) => v >= line),
    l5: count(vals.slice(-5), line),
    l10: count(l10, line),
    l20: count(vals.slice(-20), line),
    season: count(vals, line),
    home: count(p.log.filter((g) => g.home).map((g) => value(g, stat)), line),
    away: count(p.log.filter((g) => !g.home).map((g) => value(g, stat)), line),
    hits10: l10.map((v) => v >= line),
    vals,
  }
}

// Average of the last 20 games for one stat.
export function avgOf(p, stat) {
  const v = p.log.slice(-20).map((g) => value(g, stat))
  return v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)
}

// Lines worth listing for a player: not drastically below their average (books don't
// price those, and a long streak at a trivial line says little) and cleared at least
// once in the last 20 games.
export const FLOOR = 0.85
export const RELS = ['all', 'above', 'below']
export const relLabel = { all: 'All', above: 'Above avg', below: 'Below avg' }
const relOk = (line, avg, rel) => rel === 'above' ? line > avg : rel === 'below' ? line <= avg : true
export function relevantLines(p, stat, rel = 'all') {
  const vals = p.log.slice(-20).map((g) => value(g, stat))
  const avg = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length)
  return STATS[stat].lines.filter((line) => line >= FLOOR * avg && vals.some((v) => v >= line) && relOk(line, avg, rel))
}

// The highest line this player cleared at least `threshold` of the last 10 games.
export function bestLine(p, stat, threshold, span = 10, rel = 'all') {
  const lines = [...relevantLines(p, stat, rel)].reverse()
  for (const line of lines) {
    const l = ladder(p, stat, line, span)
    const need = span || Math.min(20, l.vals.length)
    if (l.w.n >= need && l.w.r >= threshold) return l
  }
  return null
}

// When another window tells a very different story, say so (e.g. 80% over 10 but 50% over 20).
export function spanNote(l, span) {
  let best = null
  for (const s of SPANS) {
    if (s === span || (s === 0 && l.vals.length <= 20)) continue
    const f = l[spanKey(s)]
    const d = Math.abs(f.r - l.w.r)
    if (d >= 0.2 && (!best || d > best.d)) best = { d, label: spanLabel(s), r: f.r }
  }
  return best
}

function sortProps(list) {
  return list.sort((a, b) => b.l.w.r - a.l.w.r || b.l.run - a.l.run || a.p.name.localeCompare(b.p.name))
}

const propsCache = new Map()
export function allProps(threshold, statFilter = 'all', span = 10, rel = 'all', role = 'all') {
  const ck = `${threshold}|${statFilter}|${span}|${rel}|${role}`
  if (!propsCache.has(ck)) propsCache.set(ck, computeProps(threshold, statFilter, span, rel, role))
  return propsCache.get(ck)
}
function computeProps(threshold, statFilter, span, rel, role) {
  const keys = statFilter === 'all' ? STAT_KEYS : [statFilter]
  const out = []
  for (const p of DATA.players) {
    if (!onSlate(p) || p.injury === 'Out') continue // Tonight is for players with a game tonight
    if (role === 'bench' && !isBench(p)) continue
    for (const s of keys) {
      const l = bestLine(p, s, threshold, span, rel)
      if (l) out.push({ p, l })
    }
  }
  return sortProps(out)
}

// Props on a live run of at least `minRun` games, at the highest line that holds.
export function streakProps(minRun = 5, statFilter = 'all', rel = 'all', role = 'all') {
  const keys = statFilter === 'all' ? STAT_KEYS : [statFilter]
  const out = []
  for (const p of DATA.players) {
    if (p.injury === 'Out') continue
    if (role === 'bench' && !isBench(p)) continue
    for (const s of keys) {
      const lines = [...relevantLines(p, s, rel)].reverse()
      for (const line of lines) {
        const l = ladder(p, s, line)
        if (l.run >= minRun) { out.push({ p, l }); break }
      }
    }
  }
  return out.sort((a, b) => b.l.run - a.l.run || b.l.l10.r - a.l.l10.r)
}

// "Usual bench player": started fewer than half of their last 10 games (or, without box scores, plays under
// 24 minutes). This is the usual role, not tonight's lineup (starters are not published until close to tip-off).
export const BENCH_MINUTES = 24
// Role comes from starts in the last 10 games when we have enough box scores, else from minutes.
export const isBench = (p) => {
  if (!p) return false
  if (p.of >= 5) return p.started / p.of < 0.5
  return p.minutes != null && p.minutes < BENCH_MINUTES
}
export const ROLES = ['all', 'bench']
export const roleLabel = { all: 'Everyone', bench: 'Usual bench' }

// Colour family for a hit rate. Gold is reserved for a perfect last 10 or better.
export function tierOf(r, n) {
  if (n >= 10 && r === 1) return 'gold'
  if (r >= 0.9) return 'g90'
  if (r >= 0.8) return 'g80'
  if (r >= 0.7) return 'g70'
  if (r >= 0.6) return 'g60'
  return 'low'
}

export const pct = (r) => Math.round(r * 100)
// A run as long as the data we hold may be longer in reality, so mark it with a plus.
export const runLabel = (l) => (l.run >= l.vals.length ? `${l.run}+` : String(l.run))
// Does the player's next game fall on the slate shown on Tonight? (Sample data has no schedule: everyone plays.)
export const onSlate = (p) => (p.next ? p.next.date === DATA.slateDate : true)
export const weekday = (d) => new Date(`${d}T12:00:00`).toLocaleDateString([], { weekday: 'short' })
export const matchup = (p) => {
  if (!p.opp) return p.team
  const base = p.home ? `${p.team} vs ${p.opp}` : `${p.team} @ ${p.opp}`
  return p.next && p.next.date !== DATA.slateDate ? `${base} · ${weekday(p.next.date)}` : base
}
// Full name when we have it; two players sharing the same short name (J. Smith) are shown in full everywhere.
const shortCount = new Map()
for (const p of DATA.players) shortCount.set(p.name, (shortCount.get(p.name) || 0) + 1)
export const fullName = (p) => p.full || p.name
export const displayName = (p) => ((shortCount.get(p.name) || 0) > 1 && p.full ? p.full : p.name)
export const lastName = (p) => p.name.split(' ').slice(1).join(' ')
export const playerNotes = (id) => DATA.notes.filter((n) => n.playerId === id)

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty']
const article = (v) => (/^(8|11|18)/.test(String(v)) ? 'an' : 'a')
function missPhrase(stat, v) {
  if (stat === 'pts') return `${article(v)} ${v}-point game`
  if (stat === 'reb') return `${article(v)} ${v}-rebound game`
  if (stat === 'ast') return `${article(v)} ${v}-assist game`
  if (stat === 'tpm') return `a game with ${v} ${v === 1 ? 'three' : 'threes'}`
  return `${article(v)} ${v} PRA game`
}

// Plain-English notes that fall straight out of the numbers.
export function insight(p, stat, l) {
  if (!l) return 'No line is landing at 60% or better in the last 10 games for this stat.'
  const parts = []
  const label = `${l.line}+ ${STATS[stat].label}`
  if (l.run >= l.vals.length) {
    parts.push(`Cleared ${label} in all ${l.vals.length} games on record.`)
  } else if (l.run >= 3) {
    const since = l.lastMiss != null ? `, since ${missPhrase(stat, l.lastMiss)}` : ''
    parts.push(`${WORDS[l.run] || l.run} straight at ${label}${since}.`)
  } else if (l.run > 0) {
    parts.push(`Cleared ${label} in the last ${l.run === 1 ? 'game' : l.run + ' games'}.`)
  }
  const { home, away } = l
  if (home.n >= 5 && away.n >= 5 && Math.abs(home.r - away.r) >= 0.2) {
    const awayBetter = away.r > home.r
    const hi = awayBetter ? away : home
    const lo = awayBetter ? home : away
    parts.push(`${lastName(p)} is ${hi.h} from ${hi.n} ${awayBetter ? 'away' : 'at home'} at ${label}, against ${lo.h} from ${lo.n} ${awayBetter ? 'at home' : 'away'}. Tonight is ${p.home ? 'at home' : 'away'}.`)
  }
  if (p.injury) parts.push(`Injury report: ${p.injury}.`)
  if (p.restDays === 0) parts.push('Back-to-back tonight.')
  return parts.join(' ') || `${l.l10.h} from ${l.l10.n} over the last 10 games at ${label}.`
}

// Career record against tonight's opponent: career file (through last season) plus this season's games.
export function vsOpponent(p) {
  const tot = [0, 0, 0, 0, 0] // games, pts, reb, ast, tpm
  const old = CAREER?.players?.[p.id]?.[p.opp]
  if (old) old.forEach((v, i) => (tot[i] += v))
  const since = CAREER ? `${CAREER.through}-08-01` : null
  if (since) {
    for (const g of p.log) {
      if (g.opp === p.opp && g.date >= since) {
        tot[0] += 1; tot[1] += g.pts; tot[2] += g.reb; tot[3] += g.ast; tot[4] += g.tpm
      }
    }
  }
  if (!tot[0]) return null
  const a = (v) => Math.round((v / tot[0]) * 10) / 10
  return { games: tot[0], pts: a(tot[1]), reb: a(tot[2]), ast: a(tot[3]), tpm: a(tot[4]), pra: a(tot[1] + tot[2] + tot[3]) }
}

// Live runs of 3+ games, best line per stat.
export function streaksFor(p, minRun = 3) {
  const out = []
  for (const s of STAT_KEYS) {
    for (const line of [...relevantLines(p, s)].reverse()) {
      const l = ladder(p, s, line)
      if (l.run >= minRun) { out.push(l); break }
    }
  }
  return out.sort((a, b) => b.run - a.run)
}

// Bench players are not in live.json; the daily job saves recent logs for anyone flagged on Oddities.
const benchFiles = import.meta.glob('../data/bench.json', { eager: true })
const BENCH = Object.values(benchFiles)[0]?.default?.players || []

// Player for the info panel: tonight's list first, then the Oddities players.
export function infoPlayer(id) {
  const live = DATA.players.find((p) => p.id === id)
  if (live) return live
  const b = BENCH.find((p) => p.id === id)
  if (!b || !b.log?.length) return null
  const next = DATA.upcoming?.[b.team] || null
  const last = b.log.slice(-10)
  const minutes = Math.round((last.reduce((a, g) => a + g.min, 0) / last.length) * 10) / 10
  return { ...b, bench: true, opp: next?.opp || null, home: next?.home, gameId: next?.id || null, minutes, restDays: null, next }
}

// { date, opp, home, time } for the player's next game, or null if none is known.
export function nextGame(p) {
  if (p.next) return p.next
  const g = DATA.games.find((x) => x.id === p.gameId)
  return g ? { id: g.id, date: DATA.slateDate, opp: p.opp, home: p.home, time: g.time, start: g.start } : null
}
