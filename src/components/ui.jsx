import { STATS, STAT_KEYS, SPANS, RELS, relLabel, spanLabel, spanNote, tierOf, pct, matchup, runLabel } from '../lib/stats'
import { useRoute } from '../lib/hooks'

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

export const Legal = ({ children }) => <p className="legal">{children || 'Stats only. Not betting advice. 18+ only. Gamble responsibly.'}</p>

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
export function PropRow({ p, l, mode = 'rate', span = 10 }) {
  const tier = tierOf(l.w.r, l.w.n)
  const note = mode === 'rate' ? spanNote(l, span) : null
  const label = `${l.line}+ ${STATS[l.stat].label}`
  const m = misses(l.hitsW)
  const aria = `Hit ${l.w.h} of the last ${l.w.n} games${m ? `, ${m} ${m === 1 ? 'miss' : 'misses'}` : ''}`
  return (
    <a className={`row c-${tier}`} href={`#/player/${p.id}?stat=${l.stat}`}>
      <div>
        <div className="name">{p.name}</div>
        <div className="line">
          <b>{label}</b> · avg {l.avg} · {matchup(p)}
        </div>
        <Ticks hits={l.hitsW} label={aria} />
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
    </a>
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
