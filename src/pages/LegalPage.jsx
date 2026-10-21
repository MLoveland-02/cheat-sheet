import { Screen } from '../components/ui'

const UPDATED = '21 October 2026'

const TERMS = [
  ['What this is', 'Lander shows past NBA stats: how often players have reached a stat line in recent games, current streaks and unusual box scores. It is for information and entertainment only.'],
  ['Not betting advice', 'Lander does not show odds, does not tell you what to bet and does not take bets. Nothing here is a tip, a prediction or a recommendation. A player landing a line before does not mean they will again. Past results do not predict future ones.'],
  ['18+ and gamble responsibly', 'You must be 18 or over to use Lander. If you choose to gamble elsewhere, only stake what you can afford to lose. Help is free and confidential: in the US call 1-800-GAMBLER, in the UK call the National Gambling Helpline on 0808 8020 133 or visit begambleaware.org.'],
  ['Accuracy', 'Stats come from public sources and are processed automatically once a day. They can be late, incomplete or wrong, for example after a scoring correction or when a player moves teams. Check anything important against an official source before you rely on it. We give no warranty about the data.'],
  ['No affiliation', 'Lander is independent. It is not affiliated with or endorsed by the NBA, any team or player, or any sportsbook. Team and player names are used only to identify the stats and belong to their owners.'],
  ['Use of the site', 'Use Lander for your own personal use. Do not scrape it in bulk, overload it, or try to break it. We may change or remove features, or stop the service, at any time.'],
  ['Liability', 'Lander is provided as it is. To the extent the law allows, we are not responsible for any loss you suffer from using it or from relying on its stats.'],
  ['Changes', 'We may update these terms. The date at the top shows when they last changed. Using Lander after a change means you accept the new version.'],
]

const PRIVACY = [
  ['The short version', 'No account, no sign-up, no ads and no cookies. We do not ask for your name or email.'],
  ['What is stored on your device', 'The picks you add to My Sheet are saved in your browser on your own device (local storage). We never receive them. Clearing your browser data deletes them.'],
  ['What our host sees', 'Lander is hosted on Cloudflare. Like any website, Cloudflare handles your IP address and basic request details (page, browser type, time) to deliver the site and keep it secure. We do not use that to identify you.'],
  ['Analytics', 'We use Cloudflare Web Analytics to count visits, pages and where visitors come from (for example X or TikTok). It does not use cookies and does not track individual visitors or build profiles.'],
  ['Links and sharing', 'If you open Lander from social media, that platform sees what you do there under its own policy. We have no control over it.'],
  ['Children', 'Lander is for adults, 18 and over. We do not knowingly collect information from anyone younger.'],
  ['Your rights', 'Because we do not hold personal data about you, there is normally nothing to access or delete. If you think we do hold something, contact us and we will deal with it.'],
  ['Changes', 'If this changes, we will update this page and the date above.'],
]

const Section = ({ id, title, items }) => (
  <section id={id} style={{ marginTop: 8 }}>
    {items.map(([h, t]) => (
      <div key={h} style={{ marginTop: 14 }}>
        <h3 style={{ fontSize: 15, margin: '0 0 4px' }}>{h}</h3>
        <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>{t}</p>
      </div>
    ))}
  </section>
)

export default function LegalPage({ which }) {
  return (
    <Screen back={{ href: '#/tonight', label: 'Back' }}>
      <div style={{ padding: '16px 0 0' }}>
        <h1 className="disp page-title" style={{ margin: 0 }}>{which === 'privacy' ? 'PRIVACY' : 'TERMS'}</h1>
        <div className="small muted" style={{ marginTop: 10 }}>Last updated {UPDATED}. Questions: message us on X or TikTok, @whatalander.</div>
        <div className="small" style={{ marginTop: 10 }}>
          <a href="#/legal/terms" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Terms</a>
          {' · '}
          <a href="#/legal/privacy" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Privacy</a>
        </div>
      </div>
      {which === 'privacy' ? <Section id="privacy" title="Privacy" items={PRIVACY} /> : <Section id="terms" title="Terms of use" items={TERMS} />}
    </Screen>
  )
}
