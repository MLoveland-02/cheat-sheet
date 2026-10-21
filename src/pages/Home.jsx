import { Screen, Legal, Arrow } from '../components/ui'
import { DATA, allProps, streakProps } from '../lib/stats'
import { useSaved } from '../lib/hooks'

function MenuRow({ href, title, desc, count }) {
  return (
    <a className="menu-row" href={href}>
      <div>
        <div className="t cond">{title}</div>
        <div className="d">{desc}</div>
      </div>
      <div className="r">
        {count != null && <span className="count disp">{count}</span>}
        <span className="muted">
          <Arrow dir="chevron" />
        </span>
      </div>
    </a>
  )
}

export default function Home() {
  const [saved] = useSaved()
  return (
    <Screen left="Sample slate" right={`${DATA.games.length} games`}>
      <h1 className="wordmark disp" style={{ margin: 0 }}>
        CHEAT
        <br />
        SHEET
      </h1>
      <div className="tabs ruled" style={{ borderBottom: '1px solid var(--rule)' }} role="group" aria-label="Sport">
        <button className="tab" aria-pressed="true">NBA</button>
        <button className="tab" disabled>NFL</button>
        <button className="tab" disabled>MLB</button>
        <button className="tab" disabled>NHL</button>
        <span className="grow small muted" style={{ textAlign: 'right' }}>More soon</span>
      </div>
      <nav aria-label="Sections">
        <MenuRow href="#/tonight" title="Tonight's hits" desc="Props landing 60 to 100% of the time" count={allProps(0.8).length} />
        <MenuRow href="#/streaks" title="Streaks" desc="Active runs, counted as long as they last" count={streakProps(5).length} />
        <MenuRow href="#/players" title="Players" desc="Any player's full threshold ladder" />
        <MenuRow href="#/games" title="Games" desc="Tonight's matchups and who is in them" count={DATA.games.length} />
        <MenuRow href="#/notes" title="Community notes" desc="What other users have spotted" count={DATA.notes.length} />
        <MenuRow href="#/saved" title="My sheet" desc="Props you've saved on this device" count={saved.length} />
      </nav>
      <Legal>Sample data for now. Stats and community notes only. Not betting advice. 18+ only. Gamble responsibly.</Legal>
    </Screen>
  )
}
