import { HistoricalSigning } from '../../types/nba';

/**
 * NBA 2K LeBron Era free-agent signings and 10-day contracts that change a player's team after
 * Opening Night 2010. Source: Wikipedia, "List of 2010–11 NBA season transactions" (cross-checked
 * with the teams each player played for in Basketball-Reference season totals). A 10-day contract
 * followed by a longer one with the same team is listed once.
 */
type Row = Pick<HistoricalSigning, 'id' | 'playerId' | 'date' | 'season' | 'fromTeamId' | 'toTeamId' | 'kind' | 'contract'> & {
  player: string;
  summary?: string;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const display = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

const rows: Row[] = [
  // ===== 2010–11 =====
  { id: 'l-sign-2010-sean-marks-por', player: "Sean Marks", playerId: 'sean-marks', date: '2010-11-06', season: '2010-11', fromTeamId: null, toTeamId: 'POR', kind: 'free-agent' },
  { id: 'l-sign-2010-chris-quinn-sas', player: "Chris Quinn", playerId: 'chris-quinn', date: '2010-11-08', season: '2010-11', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'l-sign-2010-sundiata-gaines-min', player: "Sundiata Gaines", playerId: 'sundiata-gaines', date: '2010-11-12', season: '2010-11', fromTeamId: null, toTeamId: 'MIN', kind: 'free-agent' },
  { id: 'l-sign-2010-earl-barron-phx', player: "Earl Barron", playerId: 'earl-barron', date: '2010-11-16', season: '2010-11', fromTeamId: null, toTeamId: 'PHX', kind: 'free-agent' },
  { id: 'l-sign-2010-danny-green-sas', player: "Danny Green", playerId: 'danny-green', date: '2010-11-17', season: '2010-11', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'l-sign-2010-erick-dampier-mia', player: "Erick Dampier", playerId: 'erick-dampier', date: '2010-11-23', season: '2010-11', fromTeamId: null, toTeamId: 'MIA', kind: 'free-agent' },
  { id: 'l-sign-2010-alonzo-gee-was', player: "Alonzo Gee", playerId: 'alonzo-gee', date: '2010-11-23', season: '2010-11', fromTeamId: "SAS", toTeamId: 'WAS', kind: 'free-agent' },
  { id: 'l-sign-2010-ime-udoka-sas', player: "Ime Udoka", playerId: 'ime-udoka', date: '2010-11-24', season: '2010-11', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'l-sign-2010-john-lucas-iii-chi', player: "John Lucas III", playerId: 'john-lucas-iii', date: '2010-11-26', season: '2010-11', fromTeamId: null, toTeamId: 'CHI', kind: 'free-agent' },
  { id: 'l-sign-2010-brian-skinner-mil', player: "Brian Skinner", playerId: 'brian-skinner', date: '2010-12-02', season: '2010-11', fromTeamId: null, toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'l-sign-2010-damien-wilkins-atl', player: "Damien Wilkins", playerId: 'damien-wilkins', date: '2010-12-03', season: '2010-11', fromTeamId: null, toTeamId: 'ATL', kind: 'free-agent' },
  { id: 'l-sign-2010-acie-law-gsw', player: "Acie Law", playerId: 'acie-law', date: '2010-12-10', season: '2010-11', fromTeamId: "MEM", toTeamId: 'GSW', kind: 'free-agent' },
  { id: 'l-sign-2010-lester-hudson-was', player: "Lester Hudson", playerId: 'lester-hudson', date: '2010-12-20', season: '2010-11', fromTeamId: null, toTeamId: 'WAS', kind: 'free-agent' },
  { id: 'l-sign-2010-ike-diogu-lac', player: "Ike Diogu", playerId: 'ike-diogu', date: '2010-12-22', season: '2010-11', fromTeamId: null, toTeamId: 'LAC', kind: 'free-agent' },
  { id: 'l-sign-2010-ronald-dupree-tor', player: "Ronald Dupree", playerId: 'ronald-dupree', date: '2010-12-26', season: '2010-11', fromTeamId: null, toTeamId: 'TOR', kind: 'free-agent' },
  { id: 'l-sign-2010-alonzo-gee-cle', player: "Alonzo Gee", playerId: 'alonzo-gee', date: '2010-12-28', season: '2010-11', fromTeamId: "WAS", toTeamId: 'CLE', kind: 'free-agent' },
  { id: 'l-sign-2011-jarron-collins-lac', player: "Jarron Collins", playerId: 'jarron-collins', date: '2011-01-05', season: '2010-11', fromTeamId: null, toTeamId: 'LAC', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-zabian-dowdell-phx', player: "Zabian Dowdell", playerId: 'zabian-dowdell', date: '2011-01-09', season: '2010-11', fromTeamId: null, toTeamId: 'PHX', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-sasha-pavlovic-dal', player: "Sasha Pavlović", playerId: 'sasha-pavlovic', date: '2011-01-10', season: '2010-11', fromTeamId: null, toTeamId: 'DAL', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-sundiata-gaines-tor', player: "Sundiata Gaines", playerId: 'sundiata-gaines', date: '2011-01-13', season: '2010-11', fromTeamId: "MIN", toTeamId: 'TOR', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-larry-owens-sas', player: "Larry Owens", playerId: 'larry-owens', date: '2011-01-16', season: '2010-11', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-mustafa-shakur-was', player: "Mustafa Shakur", playerId: 'mustafa-shakur', date: '2011-01-22', season: '2010-11', fromTeamId: null, toTeamId: 'WAS', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-chris-johnson-por', player: "Chris Johnson", playerId: 'chris-johnson', date: '2011-01-24', season: '2010-11', fromTeamId: null, toTeamId: 'POR', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-peja-stojakovic-dal', player: "Peja Stojaković", playerId: 'peja-stojakovic', date: '2011-01-24', season: '2010-11', fromTeamId: "TOR", toTeamId: 'DAL', kind: 'free-agent' },
  { id: 'l-sign-2011-garrett-temple-mil', player: "Garrett Temple", playerId: 'garrett-temple', date: '2011-01-25', season: '2010-11', fromTeamId: "SAS", toTeamId: 'MIL', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-trey-johnson-tor', player: "Trey Johnson", playerId: 'trey-johnson', date: '2011-01-26', season: '2010-11', fromTeamId: null, toTeamId: 'TOR', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-orien-greene-njn', player: "Orien Greene", playerId: 'orien-greene', date: '2011-02-01', season: '2010-11', fromTeamId: null, toTeamId: 'NJN', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-sasha-pavlovic-noh', player: "Sasha Pavlović", playerId: 'sasha-pavlovic', date: '2011-02-04', season: '2010-11', fromTeamId: "DAL", toTeamId: 'NOH', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-jason-williams-mem', player: "Jason Williams", playerId: 'jason-williams', date: '2011-02-07', season: '2010-11', fromTeamId: "ORL", toTeamId: 'MEM', kind: 'free-agent' },
  { id: 'l-sign-2011-steve-novak-sas', player: "Steve Novak", playerId: 'steve-novak', date: '2011-02-08', season: '2010-11', fromTeamId: "DAL", toTeamId: 'SAS', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-rodney-carney-mem', player: "Rodney Carney", playerId: 'rodney-carney', date: '2011-02-21', season: '2010-11', fromTeamId: "GSW", toTeamId: 'MEM', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-chris-johnson-bos', player: "Chris Johnson", playerId: 'chris-johnson', date: '2011-02-24', season: '2010-11', fromTeamId: "POR", toTeamId: 'BOS', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-jeff-adrien-gsw', player: "Jeff Adrien", playerId: 'jeff-adrien', date: '2011-02-25', season: '2010-11', fromTeamId: null, toTeamId: 'GSW', kind: 'free-agent' },
  { id: 'l-sign-2011-sundiata-gaines-njn', player: "Sundiata Gaines", playerId: 'sundiata-gaines', date: '2011-02-28', season: '2010-11', fromTeamId: "TOR", toTeamId: 'NJN', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-earl-barron-mil', player: "Earl Barron", playerId: 'earl-barron', date: '2011-03-01', season: '2010-11', fromTeamId: "PHX", toTeamId: 'MIL', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-derrick-brown-nyk', player: "Derrick Brown", playerId: 'derrick-brown', date: '2011-03-01', season: '2010-11', fromTeamId: "CHA", toTeamId: 'NYK', kind: 'free-agent' },
  { id: 'l-sign-2011-jarron-collins-por', player: "Jarron Collins", playerId: 'jarron-collins', date: '2011-03-01', season: '2010-11', fromTeamId: "LAC", toTeamId: 'POR', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-jared-jeffries-nyk', player: "Jared Jeffries", playerId: 'jared-jeffries', date: '2011-03-01', season: '2010-11', fromTeamId: "HOU", toTeamId: 'NYK', kind: 'free-agent' },
  { id: 'l-sign-2011-mike-bibby-mia', player: "Mike Bibby", playerId: 'mike-bibby', date: '2011-03-02', season: '2010-11', fromTeamId: "WAS", toTeamId: 'MIA', kind: 'free-agent' },
  { id: 'l-sign-2011-troy-murphy-bos', player: "Troy Murphy", playerId: 'troy-murphy', date: '2011-03-02', season: '2010-11', fromTeamId: "GSW", toTeamId: 'BOS', kind: 'free-agent' },
  { id: 'l-sign-2011-corey-brewer-dal', player: "Corey Brewer", playerId: 'corey-brewer', date: '2011-03-03', season: '2010-11', fromTeamId: "NYK", toTeamId: 'DAL', kind: 'free-agent' },
  { id: 'l-sign-2011-rasual-butler-chi', player: "Rasual Butler", playerId: 'rasual-butler', date: '2011-03-03', season: '2010-11', fromTeamId: "LAC", toTeamId: 'CHI', kind: 'free-agent' },
  { id: 'l-sign-2011-dominic-mcguire-cha', player: "Dominic McGuire", playerId: 'dominic-mcguire', date: '2011-03-03', season: '2010-11', fromTeamId: null, toTeamId: 'CHA', kind: 'free-agent' },
  { id: 'l-sign-2011-sasha-pavlovic-bos', player: "Sasha Pavlović", playerId: 'sasha-pavlovic', date: '2011-03-03', season: '2010-11', fromTeamId: "NOH", toTeamId: 'BOS', kind: 'free-agent' },
  { id: 'l-sign-2011-al-thornton-gsw', player: "Al Thornton", playerId: 'al-thornton', date: '2011-03-03', season: '2010-11', fromTeamId: "WAS", toTeamId: 'GSW', kind: 'free-agent' },
  { id: 'l-sign-2011-othyus-jeffers-sas', player: "Othyus Jeffers", playerId: 'othyus-jeffers', date: '2011-03-04', season: '2010-11', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-leon-powe-mem', player: "Leon Powe", playerId: 'leon-powe', date: '2011-03-05', season: '2010-11', fromTeamId: "CLE", toTeamId: 'MEM', kind: 'free-agent' },
  { id: 'l-sign-2011-carlos-arroyo-bos', player: "Carlos Arroyo", playerId: 'carlos-arroyo', date: '2011-03-06', season: '2010-11', fromTeamId: "MIA", toTeamId: 'BOS', kind: 'free-agent' },
  { id: 'l-sign-2011-garrett-temple-cha', player: "Garrett Temple", playerId: 'garrett-temple', date: '2011-03-06', season: '2010-11', fromTeamId: "MIL", toTeamId: 'CHA', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-marcus-cousin-uta', player: "Marcus Cousin", playerId: 'marcus-cousin', date: '2011-03-09', season: '2010-11', fromTeamId: null, toTeamId: 'UTA', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-chris-johnson-por-2', player: "Chris Johnson", playerId: 'chris-johnson', date: '2011-03-14', season: '2010-11', fromTeamId: "BOS", toTeamId: 'POR', kind: 'free-agent' },
  { id: 'l-sign-2011-othyus-jeffers-was', player: "Othyus Jeffers", playerId: 'othyus-jeffers', date: '2011-03-17', season: '2010-11', fromTeamId: "SAS", toTeamId: 'WAS', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-mike-harris-hou', player: "Mike Harris", playerId: 'mike-harris', date: '2011-03-23', season: '2010-11', fromTeamId: null, toTeamId: 'HOU', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-patrick-ewing-jr-noh', player: "Patrick Ewing Jr.", playerId: 'patrick-ewing-jr', date: '2011-03-26', season: '2010-11', fromTeamId: null, toTeamId: 'NOH', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-kyle-weaver-uta', player: "Kyle Weaver", playerId: 'kyle-weaver', date: '2011-03-30', season: '2010-11', fromTeamId: null, toTeamId: 'UTA', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-mario-west-njn', player: "Mario West", playerId: 'mario-west', date: '2011-03-31', season: '2010-11', fromTeamId: null, toTeamId: 'NJN', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-antonio-daniels-phi', player: "Antonio Daniels", playerId: 'antonio-daniels', date: '2011-04-05', season: '2010-11', fromTeamId: null, toTeamId: 'PHI', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-larry-owens-was', player: "Larry Owens", playerId: 'larry-owens', date: '2011-04-06', season: '2010-11', fromTeamId: "SAS", toTeamId: 'WAS', kind: 'free-agent', contract: '10-day' },
  { id: 'l-sign-2011-marcus-cousin-hou', player: "Marcus Cousin", playerId: 'marcus-cousin', date: '2011-04-11', season: '2010-11', fromTeamId: "UTA", toTeamId: 'HOU', kind: 'free-agent' },
  { id: 'l-sign-2011-earl-barron-por', player: "Earl Barron", playerId: 'earl-barron', date: '2011-04-12', season: '2010-11', fromTeamId: "MIL", toTeamId: 'POR', kind: 'free-agent' },
  { id: 'l-sign-2011-trey-johnson-lal', player: "Trey Johnson", playerId: 'trey-johnson', date: '2011-04-13', season: '2010-11', fromTeamId: "TOR", toTeamId: 'LAL', kind: 'free-agent' },];

const TEAM_NAMES: Record<string, string> = {"ATL": "Atlanta", "BOS": "Boston", "CHA": "Charlotte", "CHI": "Chicago", "CLE": "Cleveland", "DAL": "Dallas", "DEN": "Denver", "DET": "Detroit", "GSW": "Golden State", "HOU": "Houston", "IND": "Indiana", "LAC": "the Clippers", "LAL": "the Lakers", "MEM": "Memphis", "MIA": "Miami", "MIL": "Milwaukee", "MIN": "Minnesota", "NJN": "New Jersey", "NOH": "New Orleans", "NYK": "New York", "OKC": "Oklahoma City", "ORL": "Orlando", "PHI": "Philadelphia", "PHX": "Phoenix", "POR": "Portland", "SAC": "Sacramento", "SAS": "San Antonio", "TOR": "Toronto", "UTA": "Utah", "WAS": "Washington"};

export const LEBRON_SIGNINGS: HistoricalSigning[] = rows.map(({ player, summary, ...r }) => ({
  ...r,
  displayDate: display(r.date),
  significance: 'Notable',
  summary: summary ?? `${player} signed ${r.contract === '10-day' ? 'a 10-day contract ' : ''}with ${TEAM_NAMES[r.toTeamId] ?? r.toTeamId}.`,
  nba2kExecutionNote: `${r.fromTeamId ? 'Release him and sign' : 'Sign'} him with ${TEAM_NAMES[r.toTeamId] ?? r.toTeamId}.`,
}));
