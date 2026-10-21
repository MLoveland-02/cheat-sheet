import { useState } from 'react'
import { Screen, Legal, StatTabs, PropRow, TierKey } from '../components/ui'
import { streakProps } from '../lib/stats'

export default function Streaks() {
  const [stat, setStat] = useState('all')
  const list = streakProps(5, stat)
  return (
    <Screen back={{ href: '#/', label: 'Menu' }} right="NBA · Sample data">
      <div className="hero">
        <div className="hero-num disp">{list.length}</div>
        <div>
          <div className="hero-title">props on a run of 5 or more</div>
          <div className="hero-sub">Counted back through all 20 games, not capped at 5 or 10.</div>
        </div>
      </div>
      <StatTabs value={stat} onChange={setStat} />
      {list.length === 0 ? (
        <p className="empty">No runs of 5 or more in this stat.</p>
      ) : (
        <div className="rows">
          {list.map(({ p, l }) => (
            <PropRow key={`${p.id}-${l.stat}`} p={p} l={l} mode="run" />
          ))}
        </div>
      )}
      <TierKey />
      <Legal />
    </Screen>
  )
}
