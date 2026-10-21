import { Screen, Legal, Avatar, InfoButton } from '../components/ui'
import { DATA, STATS, infoPlayer, updatedLabel } from '../lib/stats'
import { usePicks, useLoaded } from '../lib/hooks'
import { loadResults } from '../lib/data'
import { gradePick, isLocked, pickLabel } from '../lib/picks'

const fmtDay = (d) => new Date(`${d}T12:00:00`).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })

function PickRow({ k, g, onRemove }) {
  const locked = isLocked(k)
  const note =
    g.status === 'hit' ? `Landed · ${g.actual} ${STATS[k.stat].label}`
    : g.status === 'miss' ? `Missed · ${g.actual} ${STATS[k.stat].label}`
    : g.status === 'void' ? 'Did not play'
    : g.status === 'live' ? 'In play · result to follow'
    : 'Open · locks at tip-off'
  return (
    <div className={`pick-row s-${g.status}`}>
      <Avatar p={{ name: k.name, team: k.team, photo: k.photo }} size={40} />
      <div className="pick-main">
        <div className="a">{k.name}<InfoButton p={infoPlayer(k.playerId)} /></div>
        <div className="b"><b>{pickLabel(k)}</b> · {k.home ? `${k.team} vs ${k.opp}` : `${k.team} @ ${k.opp}`}</div>
        <div className="b pick-note">{note}</div>
      </div>
      <div className="pick-end">
        {g.status === 'hit' && <span className="tick-hit" aria-label="Landed">✓</span>}
        {g.status === 'miss' && <span className="tick-miss" aria-label="Missed">✗</span>}
        {g.status === 'void' && <span className="tick-void" aria-label="Void">–</span>}
        {onRemove && !locked && <button className="pick-remove" onClick={onRemove}>Remove</button>}
      </div>
    </div>
  )
}

export default function Saved() {
  const { picks, remove } = usePicks()
  const results = useLoaded(loadResults)
  const graded = picks.map((k) => ({ k, g: results ? gradePick(k, results) : { status: isLocked(k) ? 'live' : 'open', actual: null } }))
  const open = graded.filter(({ g }) => g.status === 'open' || g.status === 'live')
  const done = graded.filter(({ g }) => g.status === 'hit' || g.status === 'miss' || g.status === 'void')
  const counted = done.filter(({ g }) => g.status !== 'void')
  const landed = counted.filter(({ g }) => g.status === 'hit').length
  const days = [...new Set(done.map(({ k }) => k.slateDate))].sort().reverse()

  return (
    <Screen right={`NBA · ${updatedLabel()}`}>
      <div style={{ padding: '16px 0 12px' }}>
        <h1 className="disp" style={{ fontSize: 64, margin: 0 }}>MY SHEET</h1>
        {counted.length > 0 ? (
          <div className="slip-hero">
            <span className="disp num big">{landed}</span>
            <span>of {counted.length} picks landed{counted.length ? ` · ${Math.round((landed / counted.length) * 100)}%` : ''}</span>
          </div>
        ) : (
          <div className="small muted" style={{ marginTop: 10 }}>Pick props before tip-off, then come back to see how they ended.</div>
        )}
      </div>

      {picks.length === 0 && (
        <p className="empty">No picks yet. Open a player, tap a line and add it to your slip.</p>
      )}

      {open.length > 0 && (
        <section>
          <h2 className="eyebrow muted" style={{ margin: '12px 0 4px' }}>On the slate · {open.length} {open.length === 1 ? 'pick' : 'picks'}</h2>
          <div className="rows">
            {open.map(({ k, g }) => <PickRow key={`${k.slateDate}${k.playerId}${k.stat}`} k={k} g={g} onRemove={() => remove(k)} />)}
          </div>
        </section>
      )}

      {days.map((d) => {
        const items = done.filter(({ k }) => k.slateDate === d)
        const c = items.filter(({ g }) => g.status !== 'void')
        const h = c.filter(({ g }) => g.status === 'hit').length
        return (
          <section key={d}>
            <h2 className="eyebrow muted day-h">
              <span>{fmtDay(d)}</span>
              {c.length > 0 && <span>{h} of {c.length} landed</span>}
            </h2>
            <div className="rows">
              {items.map(({ k, g }) => <PickRow key={`${k.slateDate}${k.playerId}${k.stat}`} k={k} g={g} />)}
            </div>
          </section>
        )
      })}

      <p className="small muted" style={{ marginTop: 20 }}>Saved on this device only. Picks are for tracking only. Not betting advice.</p>
      <Legal />
    </Screen>
  )
}
