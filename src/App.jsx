import { useRoute } from './lib/hooks'
import Tonight from './pages/Tonight'
import Streaks from './pages/Streaks'
import Players from './pages/Players'
import Player from './pages/Player'
import Games from './pages/Games'
import Notes from './pages/Notes'
import Saved from './pages/Saved'
import Oddities from './pages/Oddities'
import LegalPage from './pages/LegalPage'
import Install from './pages/Install'

export default function App() {
  const { parts, q } = useRoute()
  const [page, arg] = parts
  switch (page) {
    case 'streaks': return <Streaks />
    case 'players': return <Players />
    case 'player': return <Player key={`${arg}-${q.get('stat')}`} id={arg} stat={q.get('stat')} />
    case 'games': return <Games />
    case 'notes': return <Notes key={arg || 'all'} playerId={arg} />
    case 'saved': return <Saved />
    case 'oddities': return <Oddities />
    case 'install': return <Install />
    case 'legal': return <LegalPage which={arg === 'privacy' ? 'privacy' : 'terms'} />
    default: return <Tonight />
  }
}
