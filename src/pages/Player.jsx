import { Screen, StatTabs, Arrow, Avatar } from '../components/ui'
import { DATA, STATS, avgOf, bestLine, ladder, relevantLines, tierOf, pct, insight, playerNotes, runLabel } from '../lib/stats'
import { useSaved } from '../lib/hooks'

function Cell({ f, tier, extra = '' }) {
  return (
    <div className={`l-cell c-${tier} ${tier === 'low' ? 'low' : ''} ${extra}`}>
      <div className="v disp num">{pct(f.r)}</div>
      <div className="f">
        {f.h}/{f.n}
      </div>
    </div>
  )
}

export default function Player({ id, stat }) {
  const p = DATA.players.find((x) => x.id === id)
  const [saved, toggle] = useSaved()
  if (!p) {
    return (
      <Screen back={{ href: '#/players', label: 'Players' }} right="NBA">
        <p className="empty">Player not found.</p>
      </Screen>
    )
  }
  const s = STATS[stat] ? stat : 'pts'
  const lines = relevantLines(p, s).map((line) => ladder(p, s, line))
  const feature = bestLine(p, s, 0.8) || bestLine(p, s, 0.6)
  const key = `${p.id}:${s}`
  const isSaved = saved.includes(key)
  const notes = playerNotes(p.id)
  const chartL = feature || lines[Math.floor(lines.length / 2)] || null
  const vals = chartL ? chartL.vals.slice(-10) : []
  const featLine = chartL ? chartL.line : 0
  const max = Math.max(...vals, featLine, 1) * 1.1
  const hits = vals.map((v) => v >= featLine)

  return (
    <Screen
      back={{ href: '#/tonight', label: "Tonight's hits" }}
      right={
        <button className="back" style={{ marginRight: -8, marginLeft: 0, color: isSaved ? 'var(--g90)' : 'var(--ink)' }} aria-pressed={isSaved} onClick={() => toggle(key)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3h12v18l-6-4-6 4V3z" />
          </svg>
          {isSaved ? 'Saved' : 'Save'}
        </button>
      }
    >
      <div style={{ padding: '16px 0 12px' }}>
        <div className="ph-top">
          <Avatar p={p} size={72} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>{[p.team, p.pos].filter(Boolean).join(' · ')}</div>
            <div className="small muted" style={{ marginTop: 2 }}>Tonight {p.home ? `vs ${p.opp}, home` : `@ ${p.opp}, away`}</div>
          </div>
        </div>
        <h1 className="disp" style={{ fontSize: 64, margin: 0, textTransform: 'uppercase' }}>{p.name}</h1>
        <div className="small muted" style={{ marginTop: 10 }}>
          {[`${p.minutes} min average`, p.restDays == null ? null : p.restDays === 0 ? 'Back-to-back' : `${p.restDays} ${p.restDays === 1 ? 'day' : 'days'} rest`].filter(Boolean).join(' · ')}
        </div>
        {p.injury && <div className="injury">Injury report: {p.injury}</div>}
      </div>

      <StatTabs value={s} all={false} label="Stat" onChange={(k) => { window.location.hash = `#/player/${p.id}?stat=${k}` }} />

      <div className="small muted" style={{ padding: '10px 0' }}>
        Average over the last 20 games: <b style={{ color: 'var(--ink)' }}>{avgOf(p, s).toFixed(1)} {STATS[s].label}</b>. Lines far below it are hidden.
      </div>

      {lines.length === 0 ? (
        <p className="empty">{p.name} rarely records this stat, so there are no lines worth listing.</p>
      ) : (
      <>
      <div className="l-grid l-head" role="row">
        <div>LINE</div>
        <div>RUN</div>
        <div>L10</div>
        <div>L20</div>
        <div style={p.home ? { color: 'var(--ink)' } : undefined}>HOME</div>
        <div style={!p.home ? { color: 'var(--ink)' } : undefined}>AWAY</div>
      </div>
      {lines.map((l) => {
        const hot = feature && l.line === feature.line
        return (
          <div key={l.line} className={`l-grid l-row ${hot ? 'hot' : ''}`}>
            <div className="ln cond">{l.line}+</div>
            <div className="l-cell runc">
              <div className="v disp num" style={l.run === 0 ? { color: 'var(--muted)' } : undefined}>{runLabel(l)}</div>
              <div className="f">straight</div>
            </div>
            <Cell f={l.l10} tier={tierOf(l.l10.r, l.l10.n)} />
            <Cell f={l.l20} tier={tierOf(l.l20.r, l.l20.n)} />
            <Cell f={l.home} tier={tierOf(l.home.r, l.home.n)} />
            <Cell f={l.away} tier={tierOf(l.away.r, l.away.n)} />
          </div>
        )
      })}

      </>
      )}

      <div className="block">
        <div className="eyebrow" style={{ color: 'var(--g90)' }}>What stands out</div>
        <p>{insight(p, s, feature)}</p>
      </div>

      {chartL && (
      <div className="chart">
        <div style={{ display: 'flex', justifyContent: 'space-between', height: 20, alignItems: 'center' }}>
          <span className="eyebrow muted">Last 10 · {STATS[s].label}</span>
          <span className="small muted">Line = {featLine}</span>
        </div>
        <div className="chart-bars c-g90">
          <div className="chart-line" style={{ bottom: `${(featLine / max) * 64}px` }} />
          {vals.map((v, i) => (
            <i key={i} className={hits[i] ? '' : 'miss'} style={{ height: `${Math.max(2, (v / max) * 64)}px` }} />
          ))}
        </div>
        <div className="chart-vals">
          {vals.map((v, i) => (
            <span key={i} className={hits[i] ? '' : 'm'}>{v}</span>
          ))}
        </div>
      </div>

      )}

      <a className="link-bar" href={`#/notes/${p.id}`}>
        {notes.length} community {notes.length === 1 ? 'note' : 'notes'} on this player
        <Arrow />
      </a>
    </Screen>
  )
}
