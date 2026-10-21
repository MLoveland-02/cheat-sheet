import { useState } from 'react'
import { Screen, Legal, StatTabs, RelTabs, PropRow, TierKey } from '../components/ui'
import { DATA, streakProps } from '../lib/stats'

export default function Streaks() {
  const [stat, setStat] = useState('all')
  const [rel, setRel] = useState('all')
  const list = streakProps(5, stat, rel)
  return (
    <Screen right={`NBA · ${DATA.label}`}>
      <div className="hero">
        <div className="hero-num disp">{list.length}</div>
        <div>
          <div className="hero-title">props on a run of 5 or more</div>
          <div className="hero-sub">Counted back through every game on record, not capped at a fixed window.</div>
        </div>
      </div>
      <RelTabs value={rel} onChange={setRel} />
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
