import { useState } from 'react'
import { Screen, Legal, StatTabs, RelTabs, RoleTabs, Filters, PropRow, TierKey } from '../components/ui'
import { DATA, streakProps, relLabel, updatedLabel } from '../lib/stats'

export default function Streaks() {
  const [stat, setStat] = useState('all')
  const [rel, setRel] = useState('all')
  const [role, setRole] = useState('all')
  const list = streakProps(5, stat, rel, role)
  return (
    <Screen right={`NBA · ${updatedLabel()}`}>
      <div className="hero">
        <div className="hero-num disp">{list.length}</div>
        <div>
          <div className="hero-title">props on a run of 5 or more</div>
          <div className="hero-sub">Counted back through every game on record, not capped at a fixed window.</div>
        </div>
      </div>
      <Filters summary={`${relLabel[rel]} lines${role === 'bench' ? ' · Bench' : ''}`} active={(rel !== 'all' ? 1 : 0) + (role !== 'all' ? 1 : 0)} onReset={() => { setRel('all'); setRole('all') }}>
        <RelTabs value={rel} onChange={setRel} />
        <RoleTabs value={role} onChange={setRole} />
      </Filters>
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
