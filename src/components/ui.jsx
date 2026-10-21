import { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { teamColor } from '../lib/teams'
import { SHOW_IMAGES } from '../lib/config'
import { STATS, STAT_KEYS, SPANS, RELS, relLabel, spanLabel, spanNote, tierOf, pct, matchup, runLabel, vsOpponent, streaksFor, nextGame, DATA, ROLES, roleLabel, isBench, displayName, fullName } from '../lib/stats'
import { useRoute, useLoaded } from '../lib/hooks'
import { loadCareer } from '../lib/data'

export const Chevron = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 6l-6 6 6 6" />
  </svg>
)
export const Arrow = ({ dir = 'right' }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {dir === 'right' ? <path d="M5 12h14M13 6l6 6-6 6" /> : <path d="M9 6l6 6-6 6" />}
  </svg>
)

export const Wordmark = () => (
  <a className="wordmark" href="#/tonight" aria-label="Lander home">
    Lander
  </a>
)

const ico = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const TABS = [
  { id: 'tonight', label: 'Tonight', also: ['games'], icon: <svg {...ico}><path d="M5 20v-7M10 20V6M15 20v-10M20 20v-5" /></svg> },
  { id: 'streaks', label: 'Streaks', icon: <svg {...ico}><path d="M3 17l5-6 4 3 8-9" /><path d="M15 5h5v5" /></svg> },
  { id: 'players', label: 'Players', also: ['player'], icon: <svg {...ico}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5" /></svg> },
  { id: 'oddities', label: 'Oddities', icon: <svg {...ico}><path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z" /></svg> },
  { id: 'saved', label: 'My Sheet', icon: <svg {...ico}><path d="M6 3h12v18l-6-4-6 4V3z" /></svg> },
  { id: 'notes', label: 'Notes', icon: <svg {...ico}><path d="M4 5h16v11H9l-5 4V5z" /></svg> },
]

export function TabBar() {
  const { parts } = useRoute()
  const page = parts[0] || 'tonight'
  return (
    <nav className="tabbar" aria-label="Main">
      <div className="tabbar-in">
        {TABS.map((t) => {
          const on = page === t.id || (t.also || []).includes(page)
          return (
            <a key={t.id} href={`#/${t.id}`} className="tb" aria-current={on ? 'page' : undefined}>
              {t.icon}
              <span>{t.label}</span>
            </a>
          )
        })}
      </div>
    </nav>
  )
}

// Page frame: top bar with a back link (detail pages) or the wordmark (tab pages), then a hard rule.
export function Screen({ back, right, children }) {
  return (
    <main className="screen">
      <header className="top">
        {back ? (
          <a className="back" href={back.href}>
            <Chevron />
            {back.label}
          </a>
        ) : (
          <Wordmark />
        )}
        <span className="meta">{right}</span>
      </header>
      <div className="rule-ink" />
      {children}
      <TabBar />
    </main>
  )
}

export const Legal = ({ children }) => (
  <p className="legal">
    {children || 'Stats only. Not betting advice. 18+ only. Gamble responsibly.'}{' '}
    <a href="#/legal/terms" style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>Terms</a>
    {' · '}
    <a href="#/legal/privacy" style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>Privacy</a>
    {' · '}
    <a href="#/install" style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>Add to home screen</a>
  </p>
)

export function StatTabs({ value, onChange, all = true, label = 'Stat' }) {
  const items = all ? ['all', ...STAT_KEYS] : STAT_KEYS
  return (
    <div className="tabs ruled" role="group" aria-label={label}>
      {items.map((k) => (
        <button key={k} className="tab" aria-pressed={value === k} onClick={() => onChange(k)}>
          {k === 'all' ? 'All' : STATS[k].label}
        </button>
      ))}
    </div>
  )
}

export function SpanTabs({ value, onChange }) {
  return (
    <div className="tabs ruled" role="group" aria-label="Games window">
      <span className="tab-label">Window</span>
      {SPANS.map((s) => (
        <button key={s} className="tab" aria-pressed={value === s} onClick={() => onChange(s)}>
          {spanLabel(s)}
        </button>
      ))}
    </div>
  )
}

export function RelTabs({ value, onChange }) {
  return (
    <div className="tabs ruled" role="group" aria-label="Line compared with average">
      <span className="tab-label">Line</span>
      {RELS.map((r) => (
        <button key={r} className="tab" aria-pressed={value === r} onClick={() => onChange(r)}>
          {relLabel[r]}
        </button>
      ))}
    </div>
  )
}

// A single "Filters" bar that opens a bottom sheet holding the extra controls.
export function RoleTabs({ value, onChange }) {
  return (
    <div className="tabs ruled" role="group" aria-label="Player role">
      <span className="tab-label">Role</span>
      {ROLES.map((r) => (
        <button key={r} className="tab" aria-pressed={value === r} onClick={() => onChange(r)}>
          {roleLabel[r]}
        </button>
      ))}
    </div>
  )
}

// Small pill for players who usually come off the bench.
export function BenchTag({ p }) {
  return isBench(p) ? <span className="bench-tag" title="Usually comes off the bench">Bench</span> : null
}

export function Sheet({ title, onClose, actions, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])
  return (
    <div className="sheet-wrap">
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head">
          <span className="sheet-title disp">{title}</span>
          <div className="sheet-actions">
            {actions}
            <button className="sheet-done" onClick={onClose} autoFocus>
              Done
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Filters({ summary, active = 0, onReset, children }) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  return (
    <>
      <button className="filters-bar" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="fl-label">Filters</span>
        <span className="fl-sum">{summary}</span>
        {active > 0 && <span className="fl-badge" aria-label={`${active} active`}>{active}</span>}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="8" cy="17" r="2" />
        </svg>
      </button>
      {open && (
        <Sheet
          title="Filters"
          onClose={close}
          actions={active > 0 && onReset && <button className="sheet-reset" onClick={onReset}>Reset</button>}
        >
          {children}
        </Sheet>
      )}
    </>
  )
}

export function Ticks({ hits, label }) {
  return (
    <div className="ticks" role="img" aria-label={label}>
      {hits.map((h, i) => (
        <i key={i} className={h ? 'tick' : 'tick miss'} />
      ))}
    </div>
  )
}

const misses = (hits) => hits.filter((h) => !h).length

// One ranked prop: player, line, last-10 ticks, and the headline number.
// mode "rate" shows the hit rate; mode "run" shows the current streak.
// Faceless, shaded grey head: stands in for a photo (and for photos that fail to load).
function Head() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="ava-h" cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#6f7b7e" />
          <stop offset="0.55" stopColor="#3f4a4d" />
          <stop offset="1" stopColor="#232c2f" />
        </radialGradient>
        <linearGradient id="ava-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a5659" />
          <stop offset="1" stopColor="#262f32" />
        </linearGradient>
      </defs>
      <path d="M5 49c0-10 8-15 19-15s19 5 19 15z" fill="url(#ava-b)" />
      <ellipse cx="24" cy="33" rx="5" ry="4" fill="#2e383b" />
      <circle cx="24" cy="19" r="10.5" fill="url(#ava-h)" />
      <ellipse cx="20.5" cy="14.5" rx="3.6" ry="2.4" fill="#fff" opacity="0.14" />
    </svg>
  )
}

export function Avatar({ p, size = 44 }) {
  const [bad, setBad] = useState(false)
  const showPhoto = SHOW_IMAGES && p.photo && !bad
  return (
    <span className="ava" style={{ width: size, height: size, ...(p.team ? { background: teamColor(p.team) } : null) }} aria-hidden="true">
      {showPhoto ? <img src={p.photo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} /> : <Head />}
    </span>
  )
}

export function PropRow({ p, l, mode = 'rate', span = 10 }) {
  const tier = tierOf(l.w.r, l.w.n)
  const note = mode === 'rate' ? spanNote(l, span) : null
  const label = `${l.line}+ ${STATS[l.stat].label}`
  const m = misses(l.hitsW)
  const aria = `Hit ${l.w.h} of the last ${l.w.n} games${m ? `, ${m} ${m === 1 ? 'miss' : 'misses'}` : ''}`
  return (
    <div className={`row c-${tier}`}>
      <div className="who">
        <Avatar p={p} />
        <div className="who-t">
          <div className="name">
            <a className="stretch" href={`#/player/${p.id}?stat=${l.stat}`}>{displayName(p)}</a>
            <BenchTag p={p} />
            <InfoButton p={p} />
          </div>
          <div className="line">
            <b>{label}</b> · avg {l.avg} · {matchup(p)}
          </div>
          <Ticks hits={l.hitsW} label={aria} />
        </div>
      </div>
      <div>
        {mode === 'rate' ? (
          <>
            <div className="big disp num">
              {pct(l.w.r)}
              <small>%</small>
            </div>
            <div className="foot">
              {l.w.h}/{l.w.n} · run {runLabel(l)}
            </div>
            {note && (
              <div className="foot note-span">
                {note.label} {pct(note.r)}%
              </div>
            )}
          </>
        ) : (
          <>
            <div className="big disp num">{runLabel(l)}</div>
            <div className="foot">
              straight · {l.w.h}/{l.w.n}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function TierKey() {
  const items = [
    ['gold', 'Perfect over 10'],
    ['g90', '90s'],
    ['g80', '80s'],
    ['g70', '70s'],
    ['g60', '60s'],
  ]
  const bg = { gold: 'var(--gold)', g90: 'var(--g90)', g80: 'var(--g80)', g70: 'var(--g70)', g60: 'var(--g60)' }
  return (
    <div className="key" aria-label="Colour key">
      {items.map(([k, t]) => (
        <span key={k}>
          <i style={{ background: bg[k] }} />
          {t}
        </span>
      ))}
    </div>
  )
}

// The small "i" that opens a player's info sheet. Only renders for players on the current slate.
export function InfoButton({ p }) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  if (!p) return null
  return (
    <>
      <button className="i-btn" onClick={() => setOpen(true)} aria-label={`More about ${p.name}`} aria-haspopup="dialog">i</button>
      {open && createPortal(<PlayerInfo p={p} onClose={close} />, document.body)}
    </>
  )
}

export function PlayerInfo({ p, onClose }) {
  const g = nextGame(p)
  const career = useLoaded(loadCareer)
  const vs = p.opp && career !== undefined ? vsOpponent(p, career) : null
  const streaks = streaksFor(p)
  const day = g ? new Date(`${g.date}T12:00:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : null
  return (
    <Sheet title={fullName(p)} onClose={onClose}>
      <div className="info">
        <section>
          <h3 className="info-h">Next game</h3>
          {g ? (
            <>
              <div className="info-big">{g.home ? `${p.team} vs ${g.opp}` : `${p.team} @ ${g.opp}`}</div>
              <div className="small muted">{[g.home ? 'Home' : 'Away', day, g.time].filter(Boolean).join(' · ')}</div>
            </>
          ) : (
            <div className="small muted">No game found in the next week.</div>
          )}
        </section>
        {p.opp && (
          <section>
            <h3 className="info-h">Career vs {p.opp}</h3>
            {vs ? (
              <>
                <div className="info-grid">
                  {['pts', 'reb', 'ast', 'tpm', 'pra'].map((k) => (
                    <div key={k}>
                      <div className="disp num info-n">{vs[k]}</div>
                      <div className="small muted">{STATS[k].label}</div>
                    </div>
                  ))}
                </div>
                <div className="small muted">Average per game over {vs.games} {vs.games === 1 ? 'game' : 'games'}, regular season.</div>
              </>
            ) : (
              <div className="small muted">No games against this team on record.</div>
            )}
          </section>
        )}
        <section>
          <h3 className="info-h">Streaks</h3>
          {streaks.length ? (
            <ul className="info-list">
              {streaks.map((l) => (
                <li key={l.stat}>
                  <a href={`#/player/${p.id}?stat=${l.stat}`} onClick={onClose}>
                    <b>{l.line}+ {STATS[l.stat].label}</b> · {runLabel(l)} straight <span className="muted">(avg {l.avg})</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="small muted">No live streaks of 3 or more games.</div>
          )}
        </section>
        <a className="info-link" href={`#/player/${p.id}`} onClick={onClose}>
          Full breakdown <Arrow />
        </a>
      </div>
    </Sheet>
  )
}
