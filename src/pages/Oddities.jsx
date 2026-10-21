import { Screen, Legal, Avatar, InfoButton, BenchTag } from '../components/ui'
import { DATA, infoPlayer } from '../lib/stats'
import { FREAKS, oneLiner, detail, unit } from '../lib/freaks'

const fmtDay = (d) => new Date(`${d}T12:00:00`).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })

export default function Oddities() {
  const days = [...new Set(FREAKS.map((f) => f.date))].sort().reverse()
  return (
    <Screen right={`NBA · ${DATA.label}`}>
      <div style={{ padding: '16px 0 12px' }}>
        <h1 className="disp page-title" style={{ margin: 0 }}>ODDITIES</h1>
        <div className="small muted" style={{ marginTop: 10 }}>Stat lines nobody saw coming, after the fact. Big nights from quiet players, and rough ones from the big names.</div>
      </div>
      {FREAKS.length === 0 && <p className="empty">Nothing weird yet. This fills in once a game day finishes and the box scores are in.</p>}
      {days.map((d) => (
        <section key={d}>
          <h2 className="eyebrow muted day-h"><span>{fmtDay(d)}</span></h2>
          <div className="rows">
            {FREAKS.filter((f) => f.date === d).map((f) => (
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
