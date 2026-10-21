import { Screen, StatTabs, Arrow, Avatar, InfoButton, BenchTag } from '../components/ui'
import { DATA, STATS, infoPlayer, nextGame, avgOf, bestLine, ladder, relevantLines, tierOf, pct, insight, playerNotes, runLabel, fullName } from '../lib/stats'
import { useState } from 'react'
import { usePicks } from '../lib/hooks'
import { teamColor, teamLogo } from '../lib/teams'
import { SHOW_IMAGES } from '../lib/config'
import { makePick, pickId, isLocked } from '../lib/picks'

function nextLabel(p) {
  const n = nextGame(p)
  if (!n) return 'No game found in the next week'
  const tonight = n.date === DATA.slateDate
  const day = tonight ? 'Tonight' : `Next: ${new Date(`${n.date}T12:00:00`).toLocaleDateString([], { weekday: 'short' })}`
  return `${day} ${n.home ? `vs ${n.opp}, home` : `@ ${n.opp}, away`}`
}

function Badge({ tri, style }) {
  const [ok, setOk] = useState(false)
  if (!SHOW_IMAGES) return <span className="badge txt" style={style} aria-hidden="true">{tri}</span>
  return (
    <span className="badge" style={{ ...style, visibility: ok ? 'visible' : 'hidden' }} aria-hidden="true">
      <img src={teamLogo(tri)} alt="" referrerPolicy="no-referrer" onLoad={() => setOk(true)} />
    </span>
  )
}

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
  const p = infoPlayer(id)
  const { picks, add, remove } = usePicks()
  const [sel, setSel] = useState(null)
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
  const notes = playerNotes(p.id)
  const selL = lines.find((l) => l.line === sel) || null
  const chartL = selL || feature || lines[Math.floor(lines.length / 2)] || null
  const pick = chartL ? makePick(p, s, chartL.line) : null
  const onSlip = pick ? picks.find((k) => pickId(k) === pickId(pick)) : null
  const locked = pick ? isLocked(pick) : false
  const vals = chartL ? chartL.vals.slice(-10) : []
  const games = p.log.slice(-vals.length)
  const featLine = chartL ? chartL.line : 0
  const BAR = 96
  const max = Math.max(...vals, featLine, 1) * 1.1
  const hits = vals.map((v) => v >= featLine)

  return (
    <Screen
      back={p.bench ? { href: '#/oddities', label: 'Oddities' } : { href: '#/tonight', label: "Tonight's hits" }}
    >
      <div style={{ padding: '16px 0 12px' }}>
        <div className="ph-top">
          <Avatar p={p} size={72} />
          <div>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{fullName(p)}</div>
            <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>{[p.team, p.pos].filter(Boolean).join(' · ')}<BenchTag p={p} /></div>
            <div className="small muted" style={{ marginTop: 2 }}>{nextLabel(p)}<InfoButton p={p} /></div>
          </div>
        </div>
        <h1 className="disp" style={{ fontSize: 64, margin: 0, textTransform: 'uppercase' }}>{p.name}</h1>
        <div className="small muted" style={{ marginTop: 10 }}>
          {[p.minutes != null ? `${p.minutes} min average` : null, p.restDays == null ? null : p.restDays === 0 ? 'Back-to-back' : `${p.restDays} ${p.restDays === 1 ? 'day' : 'days'} rest`].filter(Boolean).join(' · ')}
        </div>
        {p.injury && <div className="injury">Injury report: {p.injury}</div>}
      </div>

      <StatTabs value={s} all={false} label="Stat" onChange={(k) => { window.location.hash = `#/player/${p.id}?stat=${k}` }} />

      <div className="small muted" style={{ padding: '10px 0' }}>
        Average over the last 20 games: <b style={{ color: 'var(--ink)' }}>{avgOf(p, s).toFixed(1)} {STATS[s].label}</b>. Lines far below it are hidden.
      </div>

      {lines.length === 0 ? (
        <p className="empty">{p.log.length === 0 ? `${p.name} has no NBA games on record yet, so there is nothing to show.` : `${p.name} rarely records this stat, so there are no lines worth listing.`}</p>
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
        const hot = chartL && l.line === chartL.line
        return (
          <div key={l.line} className={`l-grid l-row pickable ${hot ? 'hot' : ''}`} role="button" tabIndex={0} aria-pressed={hot} onClick={() => setSel(l.line)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSel(l.line))}>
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

      <div className="small muted" style={{ padding: '8px 0 0' }}>Tap a line to chart it and add it to your slip.</div>
      {pick && (
        <button
          className={`slip-btn ${onSlip ? 'on' : ''}`}
          disabled={locked}
          onClick={() => (onSlip ? remove(onSlip) : add(pick))}
        >
          {locked ? 'Game started · picks locked' : onSlip ? `On slip · ${pick.line}+ ${STATS[s].label} · Remove` : `Add ${pick.line}+ ${STATS[s].label} to slip`}
        </button>
      )}
      </>
      )}

      <div className="block">
        <div className="eyebrow" style={{ color: 'var(--g90)' }}>What stands out</div>
        <p>{insight(p, s, chartL && lines.length ? chartL : feature)}</p>
      </div>

      {chartL && (
      <div className="chart">
        <div style={{ display: 'flex', justifyContent: 'space-between', height: 20, alignItems: 'center' }}>
          <span className="eyebrow muted">Last 10 · {STATS[s].label}</span>
          <span className="small muted">Line = {featLine}</span>
        </div>
        <div className="chart-bars">
          <div className="chart-line" style={{ bottom: `${(featLine / max) * BAR}px` }} />
          {vals.map((v, i) => {
            const g = games[i]
            const h = Math.max(2, (v / max) * BAR)
            const inside = h >= (SHOW_IMAGES ? 28 : 22)
            return (
              <i key={i} className={hits[i] ? '' : 'miss'} style={{ height: `${h}px`, background: hits[i] ? teamColor(g?.opp) : `color-mix(in srgb, ${teamColor(g?.opp)} 35%, transparent)` }} title={g ? `${g.home ? 'vs' : '@'} ${g.opp}` : undefined}>
                {g && <Badge tri={g.opp} style={inside ? { bottom: 4 } : { bottom: h + 4 }} />}
              </i>
            )
          })}
        </div>
        <div className="chart-vals">
          {vals.map((v, i) => (
            <span key={i} className={hits[i] ? '' : 'm'}>{v}</span>
          ))}
        </div>
        <div className="small muted" style={{ marginTop: 8 }}>Bar colour and label show the opponent. Faded bars missed the line.</div>
      </div>

      )}

      <a className="link-bar" href={`#/notes/${p.id}`}>
        {notes.length} community {notes.length === 1 ? 'note' : 'notes'} on this player
        <Arrow />
      </a>
    </Screen>
  )
}
