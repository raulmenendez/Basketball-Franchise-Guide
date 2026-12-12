import { SeasonId, Team } from '../../types/nba';

export const KOBE_SEASONS: { id: SeasonId; label: string; shortLabel: string; eraNote: string }[] = [
  {
    id: '2002-03',
    label: '2002–03 Season (Start)',
    shortLabel: '2002–03',
    eraNote:
      'NBA 2K Kobe Era Opening Night (Oct 29, 2002): the three-peat Lakers, Michael Jordan’s final season in Washington, rookie Yao Ming in Houston and the Hornets’ first year in New Orleans. Payton for Ray Allen at the deadline; Duncan and Robinson win the title.',
  },
  {
    id: '2003-04',
    label: '2003–04 Season',
    shortLabel: '2003–04',
    eraNote:
      'Malone and Payton join Shaq and Kobe while LeBron, Carmelo, Bosh and Wade debut. Jordan, Stockton and Robinson retire; Marbury heads home to New York and Rasheed Wallace lands in Detroit for a title run.',
  },
  {
    id: '2004-05',
    label: '2004–05 Season',
    shortLabel: '2004–05',
    eraNote:
      'Shaq to Miami, T-Mac for Francis, the Charlotte Bobcats expansion, Vince Carter to New Jersey and Webber to Philadelphia; Nash wins MVP in Phoenix.',
  },
  {
    id: '2005-06',
    label: '2005–06 Season',
    shortLabel: '2005–06',
    eraNote:
      'Kobe drops 81 on Toronto, the five-team trade sends Antoine Walker and Jason Williams to Miami, and Wade’s Heat win the title.',
  },
  {
    id: '2006-07',
    label: '2006–07 Season',
    shortLabel: '2006–07',
    eraNote: 'Allen Iverson joins Carmelo in Denver, LeBron reaches his first Finals and the Spurs win again.',
  },
  {
    id: '2007-08',
    label: '2007–08 Season',
    shortLabel: '2007–08',
    eraNote:
      'Garnett and Ray Allen join Pierce in Boston, Gasol to the Lakers, Shaq to Phoenix and Kidd back to Dallas; Kobe wins MVP and the Celtics win the title.',
  },
  {
    id: '2008-09',
    label: '2008–09 Season',
    shortLabel: '2008–09',
    eraNote: 'Billups for Iverson reshapes Denver and Detroit; Kobe wins his fourth ring without Shaq.',
  },
  {
    id: '2009-10',
    label: '2009–10 Season',
    shortLabel: '2009–10',
    eraNote:
      'Shaq to Cleveland, Vince Carter to Orlando and Richard Jefferson to San Antonio; the Lakers repeat over Boston to close the Kobe Era.',
  },
];

export const KOBE_TEAMS: Team[] = [
  // Eastern Conference — Atlantic
  { id: 'BOS', city: 'Boston', name: 'Celtics', conference: 'East', division: 'Atlantic', primaryColor: '#007A33', secondaryColor: '#BA9653' },
  { id: 'MIA', city: 'Miami', name: 'Heat', conference: 'East', division: 'Atlantic', primaryColor: '#98002E', secondaryColor: '#F9A01B' },
  { id: 'NJN', city: 'New Jersey', name: 'Nets', conference: 'East', division: 'Atlantic', primaryColor: '#002A60', secondaryColor: '#C62B3A' },
  { id: 'NYK', city: 'New York', name: 'Knicks', conference: 'East', division: 'Atlantic', primaryColor: '#006BB6', secondaryColor: '#F58426' },
  { id: 'ORL', city: 'Orlando', name: 'Magic', conference: 'East', division: 'Atlantic', primaryColor: '#0077C0', secondaryColor: '#000000' },
  { id: 'PHI', city: 'Philadelphia', name: '76ers', conference: 'East', division: 'Atlantic', primaryColor: '#006BB6', secondaryColor: '#ED174C' },
  { id: 'WAS', city: 'Washington', name: 'Wizards', conference: 'East', division: 'Atlantic', primaryColor: '#002B5C', secondaryColor: '#E31837' },

  // Eastern Conference — Central
  { id: 'ATL', city: 'Atlanta', name: 'Hawks', conference: 'East', division: 'Central', primaryColor: '#C8102E', secondaryColor: '#002B5C' },
  { id: 'CHI', city: 'Chicago', name: 'Bulls', conference: 'East', division: 'Central', primaryColor: '#CE1141', secondaryColor: '#000000' },
  { id: 'CLE', city: 'Cleveland', name: 'Cavaliers', conference: 'East', division: 'Central', primaryColor: '#860038', secondaryColor: '#FDBB30' },
  { id: 'DET', city: 'Detroit', name: 'Pistons', conference: 'East', division: 'Central', primaryColor: '#C8102E', secondaryColor: '#1D42BA' },
  { id: 'IND', city: 'Indiana', name: 'Pacers', conference: 'East', division: 'Central', primaryColor: '#002D62', secondaryColor: '#FDBB30' },
  { id: 'MIL', city: 'Milwaukee', name: 'Bucks', conference: 'East', division: 'Central', primaryColor: '#00471B', secondaryColor: '#702F8A' },
  { id: 'NOH', city: 'New Orleans', name: 'Hornets', conference: 'East', division: 'Central', primaryColor: '#00778B', secondaryColor: '#C8A970' },
  { id: 'TOR', city: 'Toronto', name: 'Raptors', conference: 'East', division: 'Central', primaryColor: '#CE1141', secondaryColor: '#000000' },

  // Western Conference — Midwest
  { id: 'DAL', city: 'Dallas', name: 'Mavericks', conference: 'West', division: 'Midwest', primaryColor: '#00538C', secondaryColor: '#B8C4CA' },
  { id: 'DEN', city: 'Denver', name: 'Nuggets', conference: 'West', division: 'Midwest', primaryColor: '#0E2240', secondaryColor: '#FEC524' },
  { id: 'HOU', city: 'Houston', name: 'Rockets', conference: 'West', division: 'Midwest', primaryColor: '#CE1141', secondaryColor: '#C4CED4' },
  { id: 'MEM', city: 'Memphis', name: 'Grizzlies', conference: 'West', division: 'Midwest', primaryColor: '#5D76A9', secondaryColor: '#12173F' },
  { id: 'MIN', city: 'Minnesota', name: 'Timberwolves', conference: 'West', division: 'Midwest', primaryColor: '#0C2340', secondaryColor: '#78BE20' },
  { id: 'SAS', city: 'San Antonio', name: 'Spurs', conference: 'West', division: 'Midwest', primaryColor: '#000000', secondaryColor: '#C4CED4' },
  { id: 'UTA', city: 'Utah', name: 'Jazz', conference: 'West', division: 'Midwest', primaryColor: '#3E2680', secondaryColor: '#B87333' },

  // Western Conference — Pacific
  { id: 'GSW', city: 'Golden State', name: 'Warriors', conference: 'West', division: 'Pacific', primaryColor: '#0B2265', secondaryColor: '#F15A29' },
  { id: 'LAC', city: 'Los Angeles', name: 'Clippers', conference: 'West', division: 'Pacific', primaryColor: '#C8102E', secondaryColor: '#1D428A' },
  { id: 'LAL', city: 'Los Angeles', name: 'Lakers', conference: 'West', division: 'Pacific', primaryColor: '#552583', secondaryColor: '#FDB927' },
  { id: 'PHX', city: 'Phoenix', name: 'Suns', conference: 'West', division: 'Pacific', primaryColor: '#1D1160', secondaryColor: '#E56020' },
  { id: 'POR', city: 'Portland', name: 'Trail Blazers', conference: 'West', division: 'Pacific', primaryColor: '#E03A3E', secondaryColor: '#000000' },
  { id: 'SAC', city: 'Sacramento', name: 'Kings', conference: 'West', division: 'Pacific', primaryColor: '#5A2D81', secondaryColor: '#63727A' },
  { id: 'SEA', city: 'Seattle', name: 'SuperSonics', conference: 'West', division: 'Pacific', primaryColor: '#00653A', secondaryColor: '#FFC200' },

  // 2004–05 NBA Expansion Franchise
  { id: 'CHA', city: 'Charlotte', name: 'Bobcats', conference: 'East', division: 'Central', primaryColor: '#E35205', secondaryColor: '#0C2340', expansionSeason: '2004-05' },
];

// 2004-05 realignment: three divisions per conference (New Orleans moves to the West)
const REALIGNMENT_2004: Record<string, [Team['conference'], Team['division']]> = {
  BOS: ['East', 'Atlantic'], NJN: ['East', 'Atlantic'], NYK: ['East', 'Atlantic'], PHI: ['East', 'Atlantic'], TOR: ['East', 'Atlantic'],
  CHI: ['East', 'Central'], CLE: ['East', 'Central'], DET: ['East', 'Central'], IND: ['East', 'Central'], MIL: ['East', 'Central'],
  ATL: ['East', 'Southeast'], CHA: ['East', 'Southeast'], MIA: ['East', 'Southeast'], ORL: ['East', 'Southeast'], WAS: ['East', 'Southeast'],
  DEN: ['West', 'Northwest'], MIN: ['West', 'Northwest'], POR: ['West', 'Northwest'], SEA: ['West', 'Northwest'], UTA: ['West', 'Northwest'],
  GSW: ['West', 'Pacific'], LAC: ['West', 'Pacific'], LAL: ['West', 'Pacific'], PHX: ['West', 'Pacific'], SAC: ['West', 'Pacific'],
  DAL: ['West', 'Southwest'], HOU: ['West', 'Southwest'], MEM: ['West', 'Southwest'], NOH: ['West', 'Southwest'], SAS: ['West', 'Southwest'],
};
for (const team of KOBE_TEAMS) {
  const [conference, division] = REALIGNMENT_2004[team.id];
  team.realignment = { from: '2004-05', conference, division };
}

export const KOBE_TEAM_MAP: Record<string, Team> = Object.fromEntries(KOBE_TEAMS.map((t) => [t.id, t]));
