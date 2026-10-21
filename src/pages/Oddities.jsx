import { Screen, Legal, Avatar, InfoButton, BenchTag } from '../components/ui'
import { DATA, infoPlayer, updatedLabel } from '../lib/stats'
import { useState } from 'react'
import { useLoaded } from '../lib/hooks'
import { loadFreaks } from '../lib/data'
import { oneLiner, detail, unit, regulars, regularLine, regularDetail } from '../lib/freaks'

const fmtDay = (d) => new Date(`${d}T12:00:00`).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })

export default function Oddities() {
  const [view, setView] = useState('oneoffs')
  const FREAKS = useLoaded(loadFreaks)
  const regs = regulars()
  const days = [...new Set((FREAKS || []).map((f) => f.date))].sort().reverse()
  return (
    <Screen right={`NBA · ${updatedLabel()}`}>
      <div style={{ padding: '16px 0 12px' }}>
        <h1 className="disp page-title" style={{ margin: 0 }}>ODDITIES</h1>
        <div className="small muted" style={{ marginTop: 10 }}>
          {view === 'oneoffs'
            ? 'Stat lines nobody saw coming, after the fact. Big nights from quiet players, and rough ones from the big names.'
            : 'Players whose average hides how often they spike. Games at double their average or more, at least 6 in the last 40.'}
        </div>
      </div>
      <div className="tabs" role="group" aria-label="Oddities view">
        <button className="tab" aria-pressed={view === 'oneoffs'} onClick={() => setView('oneoffs')}>One-offs</button>
        <button className="tab" aria-pressed={view === 'regulars'} onClick={() => setView('regulars')}>Regulars <span className="muted">{regs.length}</span></button>
      </div>
      {view === 'regulars' && (
        <div className="rows" style={{ marginTop: 8 }}>
          {regs.length === 0 && <p className="empty">No regular spikers found yet.</p>}
          {regs.map((r) => (
            <div key={`${r.p.id}${r.stat}`} className="odd-row">
              <Avatar p={r.p} size={44} />
              <div>
                <span className="odd-tag up">Regular · {r.k} of {r.n} games</span>
                <BenchTag p={r.p} />
                <InfoButton p={r.p} />
                <p className="odd-line"><a className="stretch" href={`#/player/${r.p.id}?stat=${r.stat}`}>{regularLine(r)}</a></p>
                <div className="small muted">{regularDetail(r)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {view === 'oneoffs' && FREAKS === undefined && <p className="empty">Loading…</p>}
      {view === 'oneoffs' && FREAKS && FREAKS.length === 0 && <p className="empty">Nothing weird yet. This fills in once a game day finishes and the box scores are in.</p>}
      {view === 'oneoffs' && days.map((d) => (
        <section key={d}>
          <h2 className="eyebrow muted day-h"><span>{fmtDay(d)}</span></h2>
          <div className="rows">
            {(FREAKS || []).filter((f) => f.date === d).map((f) => (
              <div key={`${f.gameId}${f.id}`} className="odd-row">
                <Avatar p={{ name: f.name, team: f.team, photo: `https://a.espncdn.com/i/headshots/nba/players/full/${f.id}.png` }} size={44} />
                <div>
                  <span className={`odd-tag ${f.dir}`}>{f.dir === 'up' ? 'Out of nowhere' : 'Rough night'} · {f.actual} {unit(f.stat, f.actual)}</span>
                  <BenchTag p={infoPlayer(f.id)} />
                  <InfoButton p={infoPlayer(f.id)} />
                  <p className="odd-line">{infoPlayer(f.id) ? <a className="stretch" href={`#/player/${f.id}`}>{oneLiner(f)}</a> : oneLiner(f)}</p>
                  <div className="small muted">{detail(f)}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <Legal />
    </Screen>
  )
}
