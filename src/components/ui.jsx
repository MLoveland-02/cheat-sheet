import { STATS, STAT_KEYS, tierOf, pct, matchup, runLabel } from '../lib/stats'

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

// Page frame: thin top bar with either a back link or a label, then a hard rule.
export function Screen({ back, left, right, children }) {
  return (
    <main className="screen">
      <header className="top">
        {back ? (
          <a className="back" href={back.href}>
            <Chevron />
            {back.label}
          </a>
        ) : (
          <span className="meta">{left}</span>
        )}
        <span className="meta">{right}</span>
      </header>
      <div className="rule-ink" />
      {children}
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
export function PropRow({ p, l, mode = 'rate' }) {
  const tier = tierOf(l.l10.r, l.l10.n)
  const label = `${l.line}+ ${STATS[l.stat].label}`
  const m = misses(l.hits10)
  const aria = `Hit ${l.l10.h} of the last ${l.l10.n} games${m ? `, ${m} ${m === 1 ? 'miss' : 'misses'}` : ''}`
  return (
    <a className={`row c-${tier}`} href={`#/player/${p.id}?stat=${l.stat}`}>
      <div>
        <div className="name">{p.name}</div>
        <div className="line">
          <b>{label}</b> · {matchup(p)}
        </div>
        <Ticks hits={l.hits10} label={aria} />
      </div>
      <div>
        {mode === 'rate' ? (
          <>
            <div className="big disp num">
              {pct(l.l10.r)}
              <small>%</small>
            </div>
            <div className="foot">
              {l.l10.h}/{l.l10.n} · run {runLabel(l)}
            </div>
          </>
        ) : (
          <>
            <div className="big disp num">{runLabel(l)}</div>
            <div className="foot">
              straight · {l.l10.h}/{l.l10.n}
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
