import InstallHint from '../components/InstallHint'
import { useState } from 'react'
import { Screen, Legal, StatTabs, SpanTabs, RelTabs, RoleTabs, Filters, PropRow, TierKey, Arrow } from '../components/ui'
import { DATA, TIERS, allProps, relLabel, roleLabel, updatedLabel } from '../lib/stats'

const SHOW = 5

export default function Tonight() {
  const [tier, setTier] = useState(0.8)
  const [stat, setStat] = useState('all')
  const [span, setSpan] = useState(10)
  const [rel, setRel] = useState('all')
  const [role, setRole] = useState('all')
  const [open, setOpen] = useState(false)
  const total = Math.max(...DATA.players.map((p) => p.log.length))

  const counts = Object.fromEntries(TIERS.map((t) => [t, allProps(t, stat, span, rel, role).length]))
  const list = allProps(tier, stat, span, rel, role)
  const shown = open ? list : list.slice(0, SHOW)
  const rest = list.length - shown.length

  const y = Number(DATA.slateDate.slice(0, 4)) - (Number(DATA.slateDate.slice(5, 7)) < 8 ? 1 : 0)
  const seasonStart = `${y}-08-01`
  const played = DATA.players.map((p) => p.log.filter((g) => g.date >= seasonStart).length).sort((a, b) => a - b)
  const earlySeason = played.length > 0 && played[played.length >> 1] < 10
  return (
    <Screen right={`NBA · ${updatedLabel()}`}>
      <InstallHint />
      <div className="hero">
        <div className="hero-num disp">{list.length}</div>
        <div>
          <div className="hero-title">props landing {Math.round(tier * 100)}% or better</div>
          <div className="hero-sub">{span === 0 ? `Whole season, ${total} games.` : `Last ${span} games.`} {DATA.games.length} games on the slate.</div>
          {earlySeason && <div className="hero-sub" style={{ marginTop: 4 }}>New season: most of these games are from last season.</div>}
        </div>
      </div>

      <Filters
        summary={`${span === 0 ? 'Season' : `Last ${span}`} · ${relLabel[rel]} lines${role === 'bench' ? ' · Bench' : ''}`}
        active={(span !== 10 ? 1 : 0) + (rel !== 'all' ? 1 : 0) + (role !== 'all' ? 1 : 0)}
        onReset={() => { setSpan(10); setRel('all'); setRole('all'); setOpen(false) }}
      >
        <SpanTabs value={span} onChange={(s) => { setSpan(s); setOpen(false) }} />
        <RelTabs value={rel} onChange={(r) => { setRel(r); setOpen(false) }} />
        <RoleTabs value={role} onChange={(r) => { setRole(r); setOpen(false) }} />
      </Filters>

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
            <PropRow key={`${p.id}-${l.stat}`} p={p} l={l} span={span} />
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
