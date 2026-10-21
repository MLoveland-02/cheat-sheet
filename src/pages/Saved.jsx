import { Screen, Legal, PropRow } from '../components/ui'
import { DATA, STATS, bestLine } from '../lib/stats'
import { useSaved } from '../lib/hooks'

export default function Saved() {
  const [saved, toggle] = useSaved()
  const items = saved
    .map((key) => {
      const [id, stat] = key.split(':')
      const p = DATA.players.find((x) => x.id === id)
      return p && STATS[stat] ? { key, p, stat, l: bestLine(p, stat, 0.6) } : null
    })
    .filter(Boolean)
  return (
    <Screen back={{ href: '#/', label: 'Menu' }} right="NBA · Sample data">
      <div style={{ padding: '16px 0 12px' }}>
        <h1 className="disp" style={{ fontSize: 64, margin: 0 }}>MY SHEET</h1>
        <div className="small muted" style={{ marginTop: 10 }}>Saved on this device only. Accounts will sync this later.</div>
      </div>
      {items.length === 0 ? (
        <p className="empty">Nothing saved yet. Open a player and tap Save to pin a stat here.</p>
      ) : (
        <div className="rows">
          {items.map(({ key, p, stat, l }) => (
            <div key={key}>
              {l ? (
                <PropRow p={p} l={l} />
              ) : (
                <a className="row" href={`#/player/${p.id}?stat=${stat}`}>
                  <div>
                    <div className="name">{p.name}</div>
                    <div className="line">{STATS[stat].label} · nothing landing at 60% right now</div>
                  </div>
                </a>
              )}
              <div className="saved-remove">
                <button onClick={() => toggle(key)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Legal />
    </Screen>
  )
}
