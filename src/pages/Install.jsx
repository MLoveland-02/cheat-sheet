import { Screen } from '../components/ui'

const IOS = [
  ['Open Lander in Safari', 'On iPhone this has to be Safari. Open the site from your link, then tap the address bar to make sure it is Safari, not an app browser inside TikTok or X.'],
  ['Tap the Share button', 'The square with an arrow pointing up. It is at the bottom of the screen (or the top right on iPad).'],
  ['Choose "Add to Home Screen"', 'Scroll down the list of actions until you see it. If you do not, tap "Edit Actions" and add it.'],
  ['Tap "Add"', 'Lander now sits on your home screen with its own icon and opens full screen, like an app.'],
]
const ANDROID = [
  ['Open Lander in Chrome', 'Open the link in Chrome, not inside the TikTok or X browser. Tap the three dots, then "Open in Chrome" if you are in another app.'],
  ['Tap the menu', 'The three dots at the top right of Chrome.'],
  ['Choose "Install app" or "Add to Home screen"', 'Which one you see depends on your phone. Both put Lander on your home screen.'],
  ['Tap "Install"', 'Lander opens full screen from its own icon.'],
]

const Steps = ({ title, items }) => (
  <section style={{ marginTop: 28 }}>
    <h2 className="disp" style={{ fontSize: 30, margin: '0 0 6px' }}>{title}</h2>
    <ol style={{ margin: '10px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: 14 }}>
      {items.map(([h, t], i) => (
        <li key={h} style={{ display: 'grid', gridTemplateColumns: '28px 1fr', gap: 12 }}>
          <span className="disp num" style={{ fontSize: 26, lineHeight: 1, color: 'var(--g90)' }}>{i + 1}</span>
          <div>
            <h3 style={{ fontSize: 15, margin: '0 0 3px' }}>{h}</h3>
            <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>{t}</p>
          </div>
        </li>
      ))}
    </ol>
  </section>
)

export default function Install() {
  return (
    <Screen back={{ href: '#/tonight', label: 'Back' }}>
      <div style={{ padding: '16px 0 0' }}>
        <h1 className="disp page-title" style={{ margin: 0 }}>GET THE APP</h1>
        <div className="small muted" style={{ marginTop: 10 }}>Add Lander to your home screen. No App Store, no download, and it opens in one tap.</div>
      </div>
      <Steps title="iPhone" items={IOS} />
      <Steps title="Android" items={ANDROID} />
    </Screen>
  )
}
