// Parsers for ESPN's public NBA feeds. Pure functions, so they can be tested against saved responses.

// ESPN abbreviates a few teams differently from the NBA.
const TEAM_FIX = { GS: 'GSW', NY: 'NYK', SA: 'SAS', NO: 'NOP', UTAH: 'UTA', WSH: 'WAS', NJ: 'BKN', NOH: 'NOP', NOK: 'NOP', SEA: 'OKC', VAN: 'MEM' }
export const tri = (abbr) => TEAM_FIX[abbr] || abbr
// The 30 NBA teams. ESPN files the All-Star Game and Rising Stars under "regular season" with made-up opponents
// (STRIPES, STARS, WORLD...). Those are exhibitions, so they never count towards hit rates.
export const NBA_TEAMS = new Set('ATL BOS BKN CHA CHI CLE DAL DEN DET GSW HOU IND LAC LAL MEM MIA MIL MIN NOP NYK OKC ORL PHI PHX POR SAC SAS TOR UTA WAS'.split(' '))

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
  // A season the player missed entirely comes back as just { filters: [...] }.
  if (json && !json.events && !json.labels && Array.isArray(json.filters)) return []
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
          gid: String(e.eventId),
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
  return rows.filter((r) => NBA_TEAMS.has(r.opp)).sort((a, b) => a.date.localeCompare(b.date))
}

export const shortName = (full) => {
  const p = String(full).trim().split(/\s+/)
  return p.length < 2 ? full : `${p[0][0]}. ${p.slice(1).join(' ')}`
}

// Teams list -> [{ id, tri }]
export function parseTeams(json) {
  const teams = json?.sports?.[0]?.leagues?.[0]?.teams
  if (!Array.isArray(teams)) throw new Error('Teams list not in expected format.')
  return teams.map((t) => ({ id: String(t.team.id), tri: tri(t.team.abbreviation) }))
}

// Seasons a player has played, from the game log's season filter. ESPN names a season by the year it ends.
export function parseSeasons(json) {
  const f = (json?.filters || []).find((x) => x.name === 'season')
  return f ? f.options.map((o) => Number(o.value)).filter(Number.isFinite) : []
}

// Final box score -> one row per player who played:
// { id, name, team, opp, home, min, pts, reb, ast, tpm }
export function parseBoxscore(json) {
  const teams = json?.boxscore?.players
  if (!Array.isArray(teams)) throw new Error('Box score not in expected format.')
  const sides = teams.map((t) => tri(t.team?.abbreviation))
  const homeSide = (json.header?.competitions?.[0]?.competitors || []).find((c) => c.homeAway === 'home')?.team?.abbreviation
  const out = []
  teams.forEach((t, ti) => {
    const grp = t.statistics?.[0]
    if (!grp) return
    const idx = (l) => grp.labels.indexOf(l)
    const I = { min: idx('MIN'), pts: idx('PTS'), tpt: idx('3PT'), reb: idx('REB'), ast: idx('AST') }
    if (Object.values(I).some((v) => v < 0)) throw new Error(`Box score columns missing. Labels: ${grp.labels.join(', ')}`)
    for (const a of grp.athletes || []) {
      if (a.didNotPlay || !a.stats?.length) continue
      const min = Number(a.stats[I.min])
      if (!(min > 0)) continue
      out.push({
        id: String(a.athlete.id),
        name: shortName(a.athlete.displayName || a.athlete.shortName || ''),
        full: a.athlete.displayName || a.athlete.shortName || '',
        team: sides[ti],
        opp: sides[1 - ti] || null,
        home: homeSide ? tri(homeSide) === sides[ti] : null,
        min: Math.round(min),
        pts: Number(a.stats[I.pts]) || 0,
        reb: Number(a.stats[I.reb]) || 0,
        ast: Number(a.stats[I.ast]) || 0,
        tpm: Number(String(a.stats[I.tpt]).split('-')[0]) || 0,
      })
    }
  })
  return out
}

// Box score -> ids of the players who started (five per team).
export function parseStarters(json) {
  const teams = json?.boxscore?.players
  if (!Array.isArray(teams)) throw new Error('Box score not in expected format.')
  const ids = []
  for (const t of teams) for (const a of t.statistics?.[0]?.athletes || []) if (a.starter) ids.push(String(a.athlete.id))
  return ids
}
