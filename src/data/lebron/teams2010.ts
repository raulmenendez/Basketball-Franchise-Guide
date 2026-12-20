import { SeasonId, Team } from '../../types/nba';

export const LEBRON_SEASONS: { id: SeasonId; label: string; shortLabel: string; eraNote: string }[] = [
  {
    id: '2010-11',
    label: '2010–11 Season (Start)',
    shortLabel: '2010–11',
    eraNote:
      'NBA 2K LeBron Era Opening Night (Oct 26, 2010): after “The Decision”, LeBron James and Chris Bosh join Dwyane Wade in Miami. Amar’e Stoudemire is a Knick, Carlos Boozer a Bull and the Lakers chase a three-peat. Carmelo Anthony (New York) and Deron Williams (New Jersey) are traded in February, Derrick Rose becomes the youngest MVP and Dirk Nowitzki’s Mavericks beat Miami in the Finals.',
  },
  {
    id: '2011-12',
    label: '2011–12 Season (Lockout)',
    shortLabel: '2011–12',
    eraNote:
      "The lockout delays the start to Christmas Day (66 games). Chris Paul goes to the Clippers after the Lakers deal is vetoed, Tyson Chandler joins the Knicks, Linsanity takes over New York and LeBron wins his first title.",
  },
  {
    id: '2012-13',
    label: '2012–13 Season',
    shortLabel: '2012–13',
    eraNote:
      "The Nets move to Brooklyn and add Joe Johnson; Steve Nash and Dwight Howard join Kobe in Los Angeles, James Harden is traded to Houston days before the opener, Ray Allen joins Miami and the Heat repeat.",
  },
  {
    id: '2013-14',
    label: '2013–14 Season',
    shortLabel: '2013–14',
    eraNote:
      "Pierce, Garnett and Terry go to Brooklyn, Dwight Howard signs with Houston, Iguodala joins Golden State and New Orleans becomes the Pelicans. Kevin Durant is MVP and the Spurs beat Miami in the Finals.",
  },
  {
    id: '2014-15',
    label: '2014–15 Season',
    shortLabel: '2014–15',
    eraNote:
      "LeBron returns to Cleveland and Kevin Love follows, the Bobcats become the Charlotte Hornets again and Pau Gasol joins Chicago. Stephen Curry is MVP and Golden State wins its first title in 40 years.",
  },
  {
    id: '2015-16',
    label: '2015–16 Season',
    shortLabel: '2015–16',
    eraNote:
      "LaMarcus Aldridge signs with San Antonio, the Warriors win 73 games and Kobe Bryant plays his farewell season (60 points in his final game). Cleveland comes back from 3–1 to win the title.",
  },
];

/** The 30 franchises of 2010–11 with that season’s colours. */
export const LEBRON_TEAMS: Team[] = [
  // Eastern Conference — Atlantic
  { id: 'BOS', city: 'Boston', name: 'Celtics', conference: 'East', division: 'Atlantic', primaryColor: '#007A33', secondaryColor: '#BA9653' },
  { id: 'NJN', city: 'New Jersey', name: 'Nets', conference: 'East', division: 'Atlantic', primaryColor: '#002A60', secondaryColor: '#C62B3A' },
  { id: 'NYK', city: 'New York', name: 'Knicks', conference: 'East', division: 'Atlantic', primaryColor: '#006BB6', secondaryColor: '#F58426' },
  { id: 'PHI', city: 'Philadelphia', name: '76ers', conference: 'East', division: 'Atlantic', primaryColor: '#006BB6', secondaryColor: '#ED174C' },
  { id: 'TOR', city: 'Toronto', name: 'Raptors', conference: 'East', division: 'Atlantic', primaryColor: '#CE1141', secondaryColor: '#000000' },

  // Eastern Conference — Central
  { id: 'CHI', city: 'Chicago', name: 'Bulls', conference: 'East', division: 'Central', primaryColor: '#CE1141', secondaryColor: '#000000' },
  { id: 'CLE', city: 'Cleveland', name: 'Cavaliers', conference: 'East', division: 'Central', primaryColor: '#860038', secondaryColor: '#FDBB30' },
  { id: 'DET', city: 'Detroit', name: 'Pistons', conference: 'East', division: 'Central', primaryColor: '#C8102E', secondaryColor: '#1D42BA' },
  { id: 'IND', city: 'Indiana', name: 'Pacers', conference: 'East', division: 'Central', primaryColor: '#002D62', secondaryColor: '#FDBB30' },
  { id: 'MIL', city: 'Milwaukee', name: 'Bucks', conference: 'East', division: 'Central', primaryColor: '#00471B', secondaryColor: '#C8102E' },

  // Eastern Conference — Southeast
  { id: 'ATL', city: 'Atlanta', name: 'Hawks', conference: 'East', division: 'Southeast', primaryColor: '#C8102E', secondaryColor: '#002B5C' },
  { id: 'CHA', city: 'Charlotte', name: 'Bobcats', conference: 'East', division: 'Southeast', primaryColor: '#E35205', secondaryColor: '#0C2340' },
  { id: 'MIA', city: 'Miami', name: 'Heat', conference: 'East', division: 'Southeast', primaryColor: '#98002E', secondaryColor: '#F9A01B' },
  { id: 'ORL', city: 'Orlando', name: 'Magic', conference: 'East', division: 'Southeast', primaryColor: '#0077C0', secondaryColor: '#000000' },
  { id: 'WAS', city: 'Washington', name: 'Wizards', conference: 'East', division: 'Southeast', primaryColor: '#002B5C', secondaryColor: '#B88A3C' },

  // Western Conference — Northwest
  { id: 'DEN', city: 'Denver', name: 'Nuggets', conference: 'West', division: 'Northwest', primaryColor: '#4D90CD', secondaryColor: '#FDB927' },
  { id: 'MIN', city: 'Minnesota', name: 'Timberwolves', conference: 'West', division: 'Northwest', primaryColor: '#0C2340', secondaryColor: '#78BE20' },
  { id: 'OKC', city: 'Oklahoma City', name: 'Thunder', conference: 'West', division: 'Northwest', primaryColor: '#007AC1', secondaryColor: '#EF3B24' },
  { id: 'POR', city: 'Portland', name: 'Trail Blazers', conference: 'West', division: 'Northwest', primaryColor: '#E03A3E', secondaryColor: '#000000' },
  { id: 'UTA', city: 'Utah', name: 'Jazz', conference: 'West', division: 'Northwest', primaryColor: '#002B5C', secondaryColor: '#8DB6DC' },

  // Western Conference — Pacific
  { id: 'GSW', city: 'Golden State', name: 'Warriors', conference: 'West', division: 'Pacific', primaryColor: '#1D428A', secondaryColor: '#FFC72C' },
  { id: 'LAC', city: 'Los Angeles', name: 'Clippers', conference: 'West', division: 'Pacific', primaryColor: '#C8102E', secondaryColor: '#1D428A' },
  { id: 'LAL', city: 'Los Angeles', name: 'Lakers', conference: 'West', division: 'Pacific', primaryColor: '#552583', secondaryColor: '#FDB927' },
  { id: 'PHX', city: 'Phoenix', name: 'Suns', conference: 'West', division: 'Pacific', primaryColor: '#1D1160', secondaryColor: '#E56020' },
  { id: 'SAC', city: 'Sacramento', name: 'Kings', conference: 'West', division: 'Pacific', primaryColor: '#5A2D81', secondaryColor: '#63727A' },

  // Western Conference — Southwest
  { id: 'DAL', city: 'Dallas', name: 'Mavericks', conference: 'West', division: 'Southwest', primaryColor: '#00538C', secondaryColor: '#B8C4CA' },
  { id: 'HOU', city: 'Houston', name: 'Rockets', conference: 'West', division: 'Southwest', primaryColor: '#CE1141', secondaryColor: '#C4CED4' },
  { id: 'MEM', city: 'Memphis', name: 'Grizzlies', conference: 'West', division: 'Southwest', primaryColor: '#5D76A9', secondaryColor: '#12173F' },
  { id: 'NOH', city: 'New Orleans', name: 'Hornets', conference: 'West', division: 'Southwest', primaryColor: '#00778B', secondaryColor: '#C8A970' },
  { id: 'SAS', city: 'San Antonio', name: 'Spurs', conference: 'West', division: 'Southwest', primaryColor: '#000000', secondaryColor: '#C4CED4' },
];

export const LEBRON_TEAM_MAP: Record<string, Team> = Object.fromEntries(LEBRON_TEAMS.map((t) => [t.id, t]));
