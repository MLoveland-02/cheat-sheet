import { useState } from 'react'
import { Screen } from '../components/ui'
import { DATA, updatedLabel } from '../lib/stats'

const Check = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12l5 5 9-10" />
  </svg>
)

function Note({ n, showPlayer }) {
  const [vote, setVote] = useState(0)
  const [reported, setReported] = useState(false)
  const player = DATA.players.find((p) => p.id === n.playerId)
  return (
    <article className="note">
      <div className="note-head">
        <div>
          <span className="note-user">{n.user}</span>
          {n.trusted && (
            <span className="trusted">
              <Check />
              Trusted · NBA
            </span>
          )}
        </div>
        <span className="small muted">{n.ago}</span>
      </div>
      {showPlayer && player && (
        <a className="small muted" href={`#/player/${player.id}`} style={{ display: 'inline-block', marginTop: 4, textDecoration: 'underline', textUnderlineOffset: 3 }}>
          On {player.name}
        </a>
      )}
      <p className="note-body" style={{ margin: '8px 0 0' }}>{n.body}</p>
      <div className="note-tags">{n.tags.join(' · ')}</div>
      <div className="note-check">
        <b>STATS CHECK</b>
        {n.check}
      </div>
      <div className="note-actions">
        <div style={{ display: 'flex' }}>
          <button className={`act vote ${vote === 1 ? 'on' : ''}`} aria-pressed={vote === 1} aria-label={`Upvote, ${n.votes + (vote === 1 ? 1 : 0)} votes`} onClick={() => setVote(vote === 1 ? 0 : 1)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6" /></svg>
            {n.votes + (vote === 1 ? 1 : vote === -1 ? -1 : 0)}
          </button>
          <button className={`act ${vote === -1 ? 'on' : ''}`} aria-pressed={vote === -1} aria-label="Downvote" onClick={() => setVote(vote === -1 ? 0 : -1)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v13M6 13l6 6 6-6" /></svg>
          </button>
        </div>
        <button className={`act ${reported ? 'on' : ''}`} aria-label="Report this note" onClick={() => setReported(true)} disabled={reported}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>
          <span style={{ fontSize: 12 }}>{reported ? 'Reported' : 'Report'}</span>
        </button>
      </div>
    </article>
  )
}

export default function Notes({ playerId }) {
  const [msg, setMsg] = useState(false)
  const player = DATA.players.find((p) => p.id === playerId)
  const list = player ? DATA.notes.filter((n) => n.playerId === player.id) : DATA.notes
  const sorted = [...list].sort((a, b) => b.votes - a.votes)
  return (
    <Screen back={player ? { href: `#/player/${player.id}`, label: player.name } : undefined} right={player ? `${player.team} · NBA` : `NBA · ${updatedLabel()}`}>
      <div style={{ padding: '16px 0 12px' }}>
        <h1 className="disp" style={{ fontSize: 64, margin: 0 }}>NOTES</h1>
        <div className="small muted" style={{ marginTop: 10 }}>
          {sorted.length} {sorted.length === 1 ? 'note' : 'notes'} · sorted by votes
        </div>
      </div>
      <p className="notice small muted" style={{ margin: 0 }}>
        Community notes are user opinions and observations only. They are not verified, not betting advice, and not a guarantee of any result. 18+ only. Gamble responsibly.
      </p>
      {sorted.length === 0 ? (
        <p className="empty">{player ? 'No notes on this player yet.' : 'No notes yet. Community notes open once accounts are live.'}</p>
      ) : (
        <div style={{ borderBottom: '1px solid var(--rule)' }}>
          {sorted.map((n) => (
            <Note key={n.id} n={n} showPlayer={!player} />
          ))}
        </div>
      )}
      <div className="foot-stack">
        {msg ? (
          <p className="small" role="status" style={{ margin: 0 }}>
            Accounts are not open yet. Notes will open to Trusted contributors first, and new users will go through review. No links and no DMs.
          </p>
        ) : (
          <div className="small muted">Pick tags, add up to 200 characters. No links, no DMs.</div>
        )}
        <button className="btn" onClick={() => setMsg(true)}>Add a note</button>
      </div>
    </Screen>
  )
}
