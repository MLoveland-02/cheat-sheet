import { useState } from 'react'
import { Screen, Legal, Avatar, InfoButton, BenchTag } from '../components/ui'
import { DATA, STAT_KEYS, STATS, bestLine, tierOf, pct, matchup, displayName, updatedLabel } from '../lib/stats'

// A player's single strongest prop across all stats, for the list.
function strongest(p) {
  let best = null
  for (const s of STAT_KEYS) {
    const l = bestLine(p, s, 0.6)
    if (l && (!best || l.l10.r > best.l10.r || (l.l10.r === best.l10.r && l.run > best.run))) best = l
  }
  return best
}

export default function Players() {
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const list = [...DATA.players]
    .filter((p) => !needle || `${p.name} ${p.full || ''} ${p.team}`.toLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name))
  return (
    <Screen right={`NBA · ${updatedLabel()}`}>
      <h1 className="page-title disp" style={{ margin: 0 }}>PLAYERS</h1>
      <input
        className="search"
        type="search"
        inputMode="search"
        placeholder="Search players or teams"
        aria-label="Search players or teams"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {list.length === 0 && <p className="empty">No players match "{q}".</p>}
      <div className="rows" style={{ borderTop: '1px solid var(--rule)' }}>
        {list.map((p) => {
          const b = strongest(p)
          const tier = b ? tierOf(b.l10.r, b.l10.n) : 'low'
          return (
            <div key={p.id} className={`mini c-${tier}`}>
              <Avatar p={p} size={40} />
              <div>
                <div className="a">
                  <a className="stretch" href={`#/player/${p.id}?stat=${b ? b.stat : 'pts'}`}>{displayName(p)}</a>
                  <BenchTag p={p} />
                  <InfoButton p={p} />
                </div>
                <div className="b">
                  {[matchup(p), p.pos, p.injury && p.injury !== 'Active' ? p.injury : null].filter(Boolean).join(' · ')}
                  {p.log.length === 0 ? ' · no NBA games yet' : b ? ` · best ${b.line}+ ${STATS[b.stat].label}` : ' · nothing at 60%+'}
                </div>
              </div>
              <div className="v disp num">{b ? pct(b.l10.r) : '–'}</div>
            </div>
          )
        })}
      </div>
      <Legal />
    </Screen>
  )
}
