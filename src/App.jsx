import { useRoute } from './lib/hooks'
import Home from './pages/Home'
import Tonight from './pages/Tonight'
import Streaks from './pages/Streaks'
import Players from './pages/Players'
import Player from './pages/Player'
import Games from './pages/Games'
import Notes from './pages/Notes'
import Saved from './pages/Saved'

export default function App() {
  const { parts, q } = useRoute()
  const [page, arg] = parts
  switch (page) {
    case 'tonight': return <Tonight />
    case 'streaks': return <Streaks />
    case 'players': return <Players />
    case 'player': return <Player key={`${arg}-${q.get('stat')}`} id={arg} stat={q.get('stat')} />
    case 'games': return <Games />
    case 'notes': return <Notes key={arg || 'all'} playerId={arg} />
    case 'saved': return <Saved />
    default: return <Home />
  }
}
