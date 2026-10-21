// Finds box-score lines that are wildly out of character for the player.
// "up":   a low-usage player has a monster game (a 2-assist guy gets 15).
// "down": a high-usage player has a stinker (a 27-point scorer gets 6).
// Everything is judged against the player's previous 20 games.

const STATS = ['pts', 'reb', 'ast', 'tpm']
const UP_FLOOR = { pts: 15, reb: 9, ast: 7, tpm: 4 } // the line must be a real number in absolute terms
const DOWN_AVG = { pts: 15, reb: 7, ast: 5, tpm: 3 } // only stars of that stat can have a "rough night"
const MIN_PRIOR = 5

export function baseline(prior, stat) {
  const v = prior.slice(-20).map((g) => g[stat])
  const n = v.length
  const avg = v.reduce((a, b) => a + b, 0) / n
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - avg) ** 2, 0) / n)
  return { n, avg, sd, best: Math.max(...v) }
}

// row: one box-score line. prior: this player's earlier games, oldest first.
// Returns the single most extreme flag for the game, or null.
export function flagGame(row, prior) {
  if (!prior || prior.length < MIN_PRIOR) return null
  let top = null
  for (const stat of STATS) {
    const b = baseline(prior, stat)
    const actual = row[stat]
    const z = (actual - b.avg) / Math.max(b.sd, 1)
    let dir = null
    if (actual >= UP_FLOOR[stat] && actual >= 2 * b.avg && z >= 2.5) dir = 'up'
    else if (row.min >= 20 && b.avg >= DOWN_AVG[stat] && (stat === 'tpm' ? actual === 0 : actual <= 0.35 * b.avg) && z <= -2) dir = 'down'
    if (!dir) continue
    const score = Math.abs(z)
    if (!top || score > top.score) {
      top = { stat, dir, actual, avg: Math.round(b.avg * 10) / 10, best: b.best, score: Math.round(score * 10) / 10 }
    }
  }
  return top
}

// Cheap test used before spending a request on a player we have no log for.
export const worthChecking = (row) => row.pts >= 12 || row.reb >= 8 || row.ast >= 6 || row.tpm >= 4
