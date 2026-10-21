// Bar colour per team (picked to stay readable on the dark background) and ESPN badge URLs.
// Badges are team trademarks: fine for a demo, licence them before launch.
const COLORS = {
  ATL: '#E03A3E', BOS: '#1F9D55', BKN: '#D9D9D9', CHA: '#1A9BB0', CHI: '#CE1141', CLE: '#B02A57',
  DAL: '#1E7BC6', DEN: '#FEC524', DET: '#C8102E', GSW: '#FFC72C', HOU: '#CE1141', IND: '#FDBB30',
  LAC: '#C8102E', LAL: '#7B3FBF', MEM: '#5D76A9', MIA: '#C8173C', MIL: '#2E8B57', MIN: '#3A86C8',
  NOP: '#C4A962', NYK: '#2D86D1', OKC: '#007AC1', ORL: '#0077C0', PHI: '#ED174C', PHX: '#E56020',
  POR: '#E03A3E', SAC: '#8A5CC0', SAS: '#C4CED4', TOR: '#CE1141', UTA: '#F9A01B', WAS: '#E31837',
}
const ESPN_CODE = { GSW: 'gs', NYK: 'ny', SAS: 'sa', NOP: 'no', UTA: 'utah', WAS: 'wsh' }

export const teamColor = (tri) => COLORS[tri] || '#7c8a8e'
export const teamLogo = (tri) => `https://a.espncdn.com/i/teamlogos/nba/500/${ESPN_CODE[tri] || String(tri).toLowerCase()}.png`
