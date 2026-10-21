// Parsers for ESPN's public NBA feeds. Pure functions, so they can be tested against saved responses.

// ESPN abbreviates a few teams differently from the NBA.
const TEAM_FIX = { GS: 'GSW', NY: 'NYK', SA: 'SAS', NO: 'NOP', UTAH: 'UTA', WSH: 'WAS' }
export const tri = (abbr) => TEAM_FIX[abbr] || abbr

const etDateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' })
const etTimeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false })
export const etDate = (d) => etDateFmt.format(new Date(d))
export const etTime = (d) => etTimeFmt.format(new Date(d))

// Scoreboard -> games that have not started yet.
export function parseScoreboard(json) {
  if (!json || !Array.isArray(json.events)) throw new Error(`Scoreboard not in expected format. Keys: ${Object.keys(json || {}).join(', ')}`)
  const out = []
  for (const ev of json.events) {
    if (ev.status?.type?.state !== 'pre') continue
    const comp = ev.competitions?.[0]
    const home = comp?.competitors?.find((c) => c.homeAway === 'home')
    const away = comp?.competitors?.find((c) => c.homeAway === 'away')
    if (!home || !away) continue
    out.push({
      id: String(ev.id),
      date: ev.date,
      home: { id: String(home.team.id), tri: tri(home.team.abbreviation) },
      away: { id: String(away.team.id), tri: tri(away.team.abbreviation) },
    })
  }
  return out
}

// Team roster -> athletes with position, photo and injury status.
export function parseRoster(json) {
  if (!json || !Array.isArray(json.athletes)) throw new Error(`Roster not in expected format. Keys: ${Object.keys(json || {}).join(', ')}`)
  return json.athletes.map((a) => ({
    id: String(a.id),
    name: a.displayName || a.fullName,
    pos: a.position?.displayName || null,
    photo: a.headshot?.href || null,
    years: a.experience?.years ?? null,
    injury: a.injuries?.[0]?.status || null,
  }))
}

// Athlete game log -> one row per regular-season game played, oldest first.
export function parseGamelog(json) {
  if (!json || !Array.isArray(json.labels) || !Array.isArray(json.seasonTypes) || !json.events) {
    throw new Error(`Game log not in expected format. Keys: ${Object.keys(json || {}).join(', ')}`)
  }
  const idx = (l) => json.labels.indexOf(l)
  const I = { min: idx('MIN'), tpt: idx('3PT'), reb: idx('REB'), ast: idx('AST'), pts: idx('PTS') }
  for (const [k, v] of Object.entries(I)) if (v < 0) throw new Error(`Game log column ${k} missing. Labels: ${json.labels.join(', ')}`)
  const rows = []
  for (const st of json.seasonTypes) {
    if (!/regular season/i.test(st.displayName || '')) continue
    for (const cat of st.categories || []) {
      for (const e of cat.events || []) {
        const meta = json.events[e.eventId]
        if (!meta || !meta.gameDate) continue
        const min = Number(e.stats[I.min])
        if (!(min > 0)) continue
        rows.push({
          date: etDate(meta.gameDate),
          home: meta.atVs === 'vs',
          opp: tri(meta.opponent?.abbreviation || '???'),
          min: Math.round(min),
          pts: Number(e.stats[I.pts]) || 0,
          reb: Number(e.stats[I.reb]) || 0,
          ast: Number(e.stats[I.ast]) || 0,
          tpm: Number(String(e.stats[I.tpt]).split('-')[0]) || 0,
        })
      }
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date))
}

export const shortName = (full) => {
  const p = String(full).trim().split(/\s+/)
  return p.length < 2 ? full : `${p[0][0]}. ${p.slice(1).join(' ')}`
}
