import { SeasonId, Team } from '../../types/nba';

/**
 * The Modern Era runs from 2022–23 (NBA 2K23, the first edition with MyNBA Eras) to today. Only
 * 2026–27 has its rosters and moves so far; the earlier seasons only have their real schedule.
 */
export const MODERN_SEASONS: { id: SeasonId; label: string; shortLabel: string; eraNote: string }[] = [
  {
    id: '2022-23',
    label: '2022–23 Season (Start)',
    shortLabel: '2022–23',
    eraNote: 'Season in preparation. The Modern Era starts here (NBA 2K23): rosters and moves of 2022–23 are not built yet; its real schedule is ready.',
  },
  {
    id: '2023-24',
    label: '2023–24 Season',
    shortLabel: '2023–24',
    eraNote: 'Season in preparation (NBA 2K24 starts its Modern Era here): rosters and moves are not built yet; its real schedule is ready.',
  },
  {
    id: '2024-25',
    label: '2024–25 Season',
    shortLabel: '2024–25',
    eraNote: 'Season in preparation (NBA 2K25 starts its Modern Era here): rosters and moves are not built yet; its real schedule is ready.',
  },
  {
    id: '2025-26',
    label: '2025–26 Season',
    shortLabel: '2025–26',
    eraNote: 'Season in preparation (NBA 2K26 starts its Modern Era here): rosters and moves are not built yet; its real schedule is ready.',
  },
  {
    id: '2026-27',
    label: '2026–27 Season',
    shortLabel: '2026–27',
    eraNote:
      'NBA 2K Modern Era Opening Night (Oct 20, 2026): the Knicks defend their 2026 title, Giannis Antetokounmpo starts his first season in Miami, Jaylen Brown and Paul George have swapped Boston and Philadelphia, Kawhi Leonard is a Raptor, Ja Morant a Trail Blazer and LaMelo Ball a Timberwolf. The NBA Cup final is in Indianapolis (Dec 11) and the trade deadline is Feb 11, 2027.',
  },
];

/** The 30 franchises of 2026–27, in their current conferences and divisions. */
export const MODERN_TEAMS: Team[] = [
  // Eastern Conference — Atlantic
  { id: 'BOS', city: 'Boston', name: 'Celtics', conference: 'East', division: 'Atlantic', primaryColor: '#007A33', secondaryColor: '#BA9653' },
  { id: 'BKN', city: 'Brooklyn', name: 'Nets', conference: 'East', division: 'Atlantic', primaryColor: '#000000', secondaryColor: '#777D84' },
  { id: 'NYK', city: 'New York', name: 'Knicks', conference: 'East', division: 'Atlantic', primaryColor: '#006BB6', secondaryColor: '#F58426' },
  { id: 'PHI', city: 'Philadelphia', name: '76ers', conference: 'East', division: 'Atlantic', primaryColor: '#006BB6', secondaryColor: '#ED174C' },
  { id: 'TOR', city: 'Toronto', name: 'Raptors', conference: 'East', division: 'Atlantic', primaryColor: '#CE1141', secondaryColor: '#000000' },

  // Eastern Conference — Central
  { id: 'CHI', city: 'Chicago', name: 'Bulls', conference: 'East', division: 'Central', primaryColor: '#CE1141', secondaryColor: '#000000' },
  { id: 'CLE', city: 'Cleveland', name: 'Cavaliers', conference: 'East', division: 'Central', primaryColor: '#860038', secondaryColor: '#FDBB30' },
  { id: 'DET', city: 'Detroit', name: 'Pistons', conference: 'East', division: 'Central', primaryColor: '#C8102E', secondaryColor: '#1D42BA' },
  { id: 'IND', city: 'Indiana', name: 'Pacers', conference: 'East', division: 'Central', primaryColor: '#002D62', secondaryColor: '#FDBB30' },
  { id: 'MIL', city: 'Milwaukee', name: 'Bucks', conference: 'East', division: 'Central', primaryColor: '#00471B', secondaryColor: '#EEE1C6' },

  // Eastern Conference — Southeast
  { id: 'ATL', city: 'Atlanta', name: 'Hawks', conference: 'East', division: 'Southeast', primaryColor: '#C8102E', secondaryColor: '#FDB927' },
  { id: 'CHA', city: 'Charlotte', name: 'Hornets', conference: 'East', division: 'Southeast', primaryColor: '#1D1160', secondaryColor: '#00788C' },
  { id: 'MIA', city: 'Miami', name: 'Heat', conference: 'East', division: 'Southeast', primaryColor: '#98002E', secondaryColor: '#F9A01B' },
  { id: 'ORL', city: 'Orlando', name: 'Magic', conference: 'East', division: 'Southeast', primaryColor: '#0077C0', secondaryColor: '#C4CED4' },
  { id: 'WAS', city: 'Washington', name: 'Wizards', conference: 'East', division: 'Southeast', primaryColor: '#002B5C', secondaryColor: '#E31837' },

  // Western Conference — Northwest
  { id: 'DEN', city: 'Denver', name: 'Nuggets', conference: 'West', division: 'Northwest', primaryColor: '#0E2240', secondaryColor: '#FEC524' },
  { id: 'MIN', city: 'Minnesota', name: 'Timberwolves', conference: 'West', division: 'Northwest', primaryColor: '#0C2340', secondaryColor: '#78BE20' },
  { id: 'OKC', city: 'Oklahoma City', name: 'Thunder', conference: 'West', division: 'Northwest', primaryColor: '#007AC1', secondaryColor: '#EF3B24' },
  { id: 'POR', city: 'Portland', name: 'Trail Blazers', conference: 'West', division: 'Northwest', primaryColor: '#E03A3E', secondaryColor: '#000000' },
  { id: 'UTA', city: 'Utah', name: 'Jazz', conference: 'West', division: 'Northwest', primaryColor: '#4E008E', secondaryColor: '#79A3DC' },

  // Western Conference — Pacific
  { id: 'GSW', city: 'Golden State', name: 'Warriors', conference: 'West', division: 'Pacific', primaryColor: '#1D428A', secondaryColor: '#FFC72C' },
  { id: 'LAC', city: 'LA', name: 'Clippers', conference: 'West', division: 'Pacific', primaryColor: '#C8102E', secondaryColor: '#1D428A' },
  { id: 'LAL', city: 'Los Angeles', name: 'Lakers', conference: 'West', division: 'Pacific', primaryColor: '#552583', secondaryColor: '#FDB927' },
  { id: 'PHX', city: 'Phoenix', name: 'Suns', conference: 'West', division: 'Pacific', primaryColor: '#1D1160', secondaryColor: '#E56020' },
  { id: 'SAC', city: 'Sacramento', name: 'Kings', conference: 'West', division: 'Pacific', primaryColor: '#5A2D81', secondaryColor: '#63727A' },

  // Western Conference — Southwest
  { id: 'DAL', city: 'Dallas', name: 'Mavericks', conference: 'West', division: 'Southwest', primaryColor: '#00538C', secondaryColor: '#B8C4CA' },
  { id: 'HOU', city: 'Houston', name: 'Rockets', conference: 'West', division: 'Southwest', primaryColor: '#CE1141', secondaryColor: '#C4CED4' },
  { id: 'MEM', city: 'Memphis', name: 'Grizzlies', conference: 'West', division: 'Southwest', primaryColor: '#5D76A9', secondaryColor: '#12173F' },
  { id: 'NOP', city: 'New Orleans', name: 'Pelicans', conference: 'West', division: 'Southwest', primaryColor: '#0C2340', secondaryColor: '#C8102E' },
  { id: 'SAS', city: 'San Antonio', name: 'Spurs', conference: 'West', division: 'Southwest', primaryColor: '#000000', secondaryColor: '#C4CED4' },
];

export const MODERN_TEAM_MAP: Record<string, Team> = Object.fromEntries(MODERN_TEAMS.map((t) => [t.id, t]));
