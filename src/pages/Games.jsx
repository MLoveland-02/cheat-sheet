import { Screen, Legal, Avatar, InfoButton, BenchTag } from '../components/ui'
import { DATA, STAT_KEYS, STATS, bestLine, tierOf, pct, displayName, updatedLabel } from '../lib/stats'

function strongest(p) {
  let best = null
  for (const s of STAT_KEYS) {
    const l = bestLine(p, s, 0.6)
    if (l && (!best || l.l10.r > best.l10.r || (l.l10.r === best.l10.r && l.run > best.run))) best = l
  }
  return best
}

export default function Games() {
  return (
    <Screen back={{ href: '#/tonight', label: 'Tonight' }} right={`NBA · ${updatedLabel()}`}>
      <h1 className="page-title disp" style={{ margin: 0 }}>GAMES</h1>
      {DATA.games.map((g) => {
        const ps = DATA.players.filter((p) => p.gameId === g.id)
        return (
          <section key={g.id} className="game">
            <div className="game-head">
              <div className="t cond">
                {g.away} @ {g.home}
              </div>
              <div className="small muted">{g.time}</div>
            </div>
            {ps.map((p) => {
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
                      {b ? `${b.line}+ ${STATS[b.stat].label} · ${b.l10.h}/${b.l10.n}` : 'Nothing at 60%+'}
                      {p.injury ? ` · ${p.injury}` : ''}
                      {p.restDays === 0 ? ' · Back-to-back' : ''}
                    </div>
                  </div>
                  <div className="v disp num">{b ? pct(b.l10.r) : '–'}</div>
                </div>
              )
            })}
          </section>
        )
      })}
      <Legal />
    </Screen>
  )
}
