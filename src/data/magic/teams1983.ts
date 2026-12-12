import { SeasonId, Team } from '../../types/nba';

export const MAGIC_SEASONS: { id: SeasonId; label: string; shortLabel: string; eraNote: string }[] = [
  {
    id: '1983-84',
    label: '1983–84 Season (Start)',
    shortLabel: '1983–84',
    eraNote:
      'NBA 2K Magic vs. Bird Era Opening Night (Oct 28, 1983): Moses Malone’s champion 76ers, Magic and Kareem’s Lakers, Bird’s Celtics and rookie Ralph Sampson in Houston. Bird wins MVP and the Celtics beat the Lakers in a seven-game Finals.',
  },
  {
    id: '1984-85',
    label: '1984–85 Season',
    shortLabel: '1984–85',
    eraNote:
      'The Clippers move to Los Angeles and the 1984 Draft brings Olajuwon, Michael Jordan, Barkley and Stockton. The Lakers finally beat Boston in the Finals.',
  },
  {
    id: '1985-86',
    label: '1985–86 Season',
    shortLabel: '1985–86',
    eraNote:
      'The Kings move from Kansas City to Sacramento, Ewing debuts in New York and Bill Walton joins Bird’s Celtics for one of the greatest teams ever.',
  },
  {
    id: '1986-87',
    label: '1986–87 Season',
    shortLabel: '1986–87',
    eraNote: 'Magic wins his first MVP and the Lakers beat Boston again; Len Bias’s death stuns the Celtics before the season.',
  },
  {
    id: '1987-88',
    label: '1987–88 Season',
    shortLabel: '1987–88',
    eraNote: 'Jordan wins MVP and Defensive Player of the Year; the Lakers repeat over Detroit in seven games.',
  },
  {
    id: '1988-89',
    label: '1988–89 Season',
    shortLabel: '1988–89',
    eraNote:
      'Expansion Charlotte Hornets and Miami Heat join the league, Kareem retires after 20 seasons and the Bad Boy Pistons win their first title.',
  },
  {
    id: '1989-90',
    label: '1989–90 Season',
    shortLabel: '1989–90',
    eraNote: 'The Orlando Magic and Minnesota Timberwolves arrive (27 teams); Detroit repeats as champion.',
  },
  {
    id: '1990-91',
    label: '1990–91 Season',
    shortLabel: '1990–91',
    eraNote: 'Jordan’s Bulls sweep Detroit and beat Magic’s Lakers for their first title, closing the Magic vs. Bird Era.',
  },
];

/** The 23 teams of Opening Night 1983 plus the 1988 and 1989 expansion franchises. */
export const MAGIC_TEAMS: Team[] = [
  // Eastern Conference — Atlantic
  { id: 'BOS', city: 'Boston', name: 'Celtics', conference: 'East', division: 'Atlantic', primaryColor: '#007A33', secondaryColor: '#BA9653' },
  { id: 'NJN', city: 'New Jersey', name: 'Nets', conference: 'East', division: 'Atlantic', primaryColor: '#002A60', secondaryColor: '#C62B3A' },
  { id: 'NYK', city: 'New York', name: 'Knicks', conference: 'East', division: 'Atlantic', primaryColor: '#006BB6', secondaryColor: '#F58426' },
  { id: 'PHI', city: 'Philadelphia', name: '76ers', conference: 'East', division: 'Atlantic', primaryColor: '#ED174C', secondaryColor: '#006BB6' },
  { id: 'WAS', city: 'Washington', name: 'Bullets', conference: 'East', division: 'Atlantic', primaryColor: '#E31837', secondaryColor: '#002B5C' },

  // Eastern Conference — Central
  { id: 'ATL', city: 'Atlanta', name: 'Hawks', conference: 'East', division: 'Central', primaryColor: '#E03A3E', secondaryColor: '#FFCD00' },
  { id: 'CHI', city: 'Chicago', name: 'Bulls', conference: 'East', division: 'Central', primaryColor: '#CE1141', secondaryColor: '#000000' },
  { id: 'CLE', city: 'Cleveland', name: 'Cavaliers', conference: 'East', division: 'Central', primaryColor: '#E35205', secondaryColor: '#002D62' },
  { id: 'DET', city: 'Detroit', name: 'Pistons', conference: 'East', division: 'Central', primaryColor: '#C8102E', secondaryColor: '#1D42BA' },
  { id: 'IND', city: 'Indiana', name: 'Pacers', conference: 'East', division: 'Central', primaryColor: '#002D62', secondaryColor: '#FDBB30' },
  { id: 'MIL', city: 'Milwaukee', name: 'Bucks', conference: 'East', division: 'Central', primaryColor: '#00471B', secondaryColor: '#C8102E' },

  // Western Conference — Midwest
  { id: 'DAL', city: 'Dallas', name: 'Mavericks', conference: 'West', division: 'Midwest', primaryColor: '#00538C', secondaryColor: '#00843D' },
  { id: 'DEN', city: 'Denver', name: 'Nuggets', conference: 'West', division: 'Midwest', primaryColor: '#1D5DB8', secondaryColor: '#FDB927' },
  { id: 'HOU', city: 'Houston', name: 'Rockets', conference: 'West', division: 'Midwest', primaryColor: '#CE1141', secondaryColor: '#FDBB30' },
  { id: 'SAC', city: 'Kansas City', name: 'Kings', conference: 'West', division: 'Midwest', primaryColor: '#D21033', secondaryColor: '#1D428A' },
  { id: 'SAS', city: 'San Antonio', name: 'Spurs', conference: 'West', division: 'Midwest', primaryColor: '#000000', secondaryColor: '#00B2A9' },
  { id: 'UTA', city: 'Utah', name: 'Jazz', conference: 'West', division: 'Midwest', primaryColor: '#3E2680', secondaryColor: '#00824B' },

  // Western Conference — Pacific
  { id: 'GSW', city: 'Golden State', name: 'Warriors', conference: 'West', division: 'Pacific', primaryColor: '#006BB6', secondaryColor: '#FDB927' },
  { id: 'LAC', city: 'San Diego', name: 'Clippers', conference: 'West', division: 'Pacific', primaryColor: '#006BB6', secondaryColor: '#ED174C' },
  { id: 'LAL', city: 'Los Angeles', name: 'Lakers', conference: 'West', division: 'Pacific', primaryColor: '#552583', secondaryColor: '#FDB927' },
  { id: 'PHX', city: 'Phoenix', name: 'Suns', conference: 'West', division: 'Pacific', primaryColor: '#1D1160', secondaryColor: '#E56020' },
  { id: 'POR', city: 'Portland', name: 'Trail Blazers', conference: 'West', division: 'Pacific', primaryColor: '#E03A3E', secondaryColor: '#000000' },
  { id: 'SEA', city: 'Seattle', name: 'SuperSonics', conference: 'West', division: 'Pacific', primaryColor: '#00653A', secondaryColor: '#FFC200' },

  // Expansion franchises (1988–89 and 1989–90)
  {
    id: 'CHA', city: 'Charlotte', name: 'Hornets', conference: 'East', division: 'Atlantic', primaryColor: '#00788C', secondaryColor: '#1D1160', expansionSeason: '1988-89',
    realignments: [
      { from: '1989-90', conference: 'West', division: 'Midwest' },
      { from: '1990-91', conference: 'East', division: 'Central' },
    ],
  },
  {
    id: 'MIA', city: 'Miami', name: 'Heat', conference: 'West', division: 'Midwest', primaryColor: '#98002E', secondaryColor: '#F9A01B', expansionSeason: '1988-89',
    realignments: [{ from: '1989-90', conference: 'East', division: 'Atlantic' }],
  },
  {
    id: 'ORL', city: 'Orlando', name: 'Magic', conference: 'East', division: 'Central', primaryColor: '#0077C0', secondaryColor: '#000000', expansionSeason: '1989-90',
    realignments: [{ from: '1990-91', conference: 'West', division: 'Midwest' }],
  },
  { id: 'MIN', city: 'Minnesota', name: 'Timberwolves', conference: 'West', division: 'Midwest', primaryColor: '#0C2340', secondaryColor: '#00843D', expansionSeason: '1989-90' },
];

export const MAGIC_TEAM_MAP: Record<string, Team> = Object.fromEntries(MAGIC_TEAMS.map((t) => [t.id, t]));
