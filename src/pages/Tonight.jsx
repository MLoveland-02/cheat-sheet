import { useState } from 'react'
import { Screen, Legal, StatTabs, PropRow, TierKey, Arrow } from '../components/ui'
import { DATA, TIERS, allProps } from '../lib/stats'

const SHOW = 5

export default function Tonight() {
  const [tier, setTier] = useState(0.8)
  const [stat, setStat] = useState('all')
  const [open, setOpen] = useState(false)

  const counts = Object.fromEntries(TIERS.map((t) => [t, allProps(t, stat).length]))
  const list = allProps(tier, stat)
  const shown = open ? list : list.slice(0, SHOW)
  const rest = list.length - shown.length

  return (
    <Screen right="NBA · Sample data">
      <div className="hero">
        <div className="hero-num disp">{list.length}</div>
        <div>
          <div className="hero-title">props landing {Math.round(tier * 100)}% or better</div>
          <div className="hero-sub">Last 10 games. {DATA.games.length} games in the sample slate.</div>
        </div>
      </div>

      <div className="tiers" role="group" aria-label="Minimum hit rate">
        {TIERS.map((t) => (
          <button key={t} className="tier" aria-pressed={t === tier} onClick={() => { setTier(t); setOpen(false) }}>
            <span className="p">{Math.round(t * 100)}%</span>
            <span className="n">{counts[t]}</span>
          </button>
        ))}
      </div>

      <StatTabs value={stat} onChange={(s) => { setStat(s); setOpen(false) }} />

      {list.length === 0 ? (
        <p className="empty">Nothing is landing at {Math.round(tier * 100)}% in this stat. Try a lower level.</p>
      ) : (
        <div className="rows">
          {shown.map(({ p, l }) => (
            <PropRow key={`${p.id}-${l.stat}`} p={p} l={l} />
          ))}
        </div>
      )}

      {rest > 0 && (
        <button className="more" onClick={() => setOpen(true)}>
          Show {rest} more
          <Arrow />
        </button>
      )}
      {open && list.length > SHOW && (
        <button className="more" onClick={() => setOpen(false)}>
          Show fewer
        </button>
      )}

      <TierKey />
      <a className="link-bar" style={{ marginTop: 16 }} href="#/games">
        Browse tonight by game
        <Arrow />
      </a>
      <Legal />
    </Screen>
  )
}
