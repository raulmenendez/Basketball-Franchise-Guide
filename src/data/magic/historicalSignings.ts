import { HistoricalSigning } from '../../types/nba';
import { slugify } from '../kobe/rosters2003';

/**
 * NBA 2K Magic vs. Bird Era free-agent signings, waiver claims and 10-day contracts that change a
 * player's team. Source: Basketball-Reference transaction logs. Summer signings belong to the season that follows.
 */
type Row = Omit<HistoricalSigning, 'playerId' | 'displayDate' | 'significance' | 'summary' | 'nba2kExecutionNote'> & { player: string; summary?: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const display = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

// [id, player, date, season, from, to, kind, summary?]
const rows: Row[] = [
  { id: 'm-sign-1983-dane-suttle-sac', player: "Dane Suttle", date: '1983-10-28', season: '1983-84', fromTeamId: null, toTeamId: 'SAC', kind: 'free-agent' },
  { id: 'm-sign-1983-mark-jones-njn', player: "Mark Jones", date: '1983-10-31', season: '1983-84', fromTeamId: null, toTeamId: 'NJN', kind: 'free-agent' },
  { id: 'm-sign-1983-earl-cureton-det', player: "Earl Cureton", date: '1983-11-12', season: '1983-84', fromTeamId: null, toTeamId: 'DET', kind: 'free-agent' },
  { id: 'm-sign-1983-steve-hayes-sea', player: "Steve Hayes", date: '1983-11-13', season: '1983-84', fromTeamId: null, toTeamId: 'SEA', kind: 'free-agent' },
  { id: 'm-sign-1983-lorenzo-romar-mil', player: "Lorenzo Romar", date: '1983-11-23', season: '1983-84', fromTeamId: "GSW", toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'm-sign-1983-don-collins-gsw', player: "Don Collins", date: '1983-12-01', season: '1983-84', fromTeamId: null, toTeamId: 'GSW', kind: 'free-agent' },
  { id: 'm-sign-1983-john-lucas-sas', player: "John Lucas", date: '1983-12-04', season: '1983-84', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'm-sign-1983-hutch-jones-lac', player: "Hutch Jones", date: '1983-12-07', season: '1983-84', fromTeamId: null, toTeamId: 'LAC', kind: 'free-agent' },
  { id: 'm-sign-1983-clay-johnson-sea', player: "Clay Johnson", date: '1983-12-08', season: '1983-84', fromTeamId: null, toTeamId: 'SEA', kind: 'free-agent' },
  { id: 'm-sign-1983-mike-sanders-phx', player: "Mike Sanders", date: '1983-12-19', season: '1983-84', fromTeamId: null, toTeamId: 'PHX', kind: 'free-agent' },
  { id: 'm-sign-1983-lionel-hollins-det', player: "Lionel Hollins", date: '1983-12-22', season: '1983-84', fromTeamId: null, toTeamId: 'DET', kind: 'free-agent' },
  { id: 'm-sign-1983-linton-townes-lac', player: "Linton Townes", date: '1983-12-23', season: '1983-84', fromTeamId: "MIL", toTeamId: 'LAC', kind: 'free-agent' },
  { id: 'm-sign-1983-mark-landsberger-atl', player: "Mark Landsberger", date: '1983-12-29', season: '1983-84', fromTeamId: null, toTeamId: 'ATL', kind: 'free-agent' },
  { id: 'm-sign-1984-bob-miller-sas', player: "Bob Miller", date: '1984-01-02', season: '1983-84', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'm-sign-1984-eddie-jordan-por', player: "Eddie Jordan", date: '1984-01-04', season: '1983-84', fromTeamId: null, toTeamId: 'POR', kind: 'free-agent' },
  { id: 'm-sign-1984-rory-white-mil', player: "Rory White", date: '1984-01-05', season: '1983-84', fromTeamId: "PHX", toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'm-sign-1984-tracy-jackson-ind', player: "Tracy Jackson", date: '1984-01-09', season: '1983-84', fromTeamId: null, toTeamId: 'IND', kind: 'free-agent' },
  { id: 'm-sign-1984-johnny-high-phx', player: "Johnny High", date: '1984-01-11', season: '1983-84', fromTeamId: null, toTeamId: 'PHX', kind: 'free-agent' },
  { id: 'm-sign-1984-dave-robisch-sas', player: "Dave Robisch", date: '1984-01-12', season: '1983-84', fromTeamId: "DEN", toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'm-sign-1984-dewayne-scales-was', player: "DeWayne Scales", date: '1984-01-19', season: '1983-84', fromTeamId: null, toTeamId: 'WAS', kind: 'free-agent' },
  { id: 'm-sign-1984-charles-jones-phi', player: "Charles Jones", date: '1984-02-01', season: '1983-84', fromTeamId: null, toTeamId: 'PHI', kind: 'free-agent' },
  { id: 'm-sign-1984-bruce-kuczenski-phi', player: "Bruce Kuczenski", date: '1984-02-01', season: '1983-84', fromTeamId: "NJN", toTeamId: 'PHI', kind: 'free-agent' },
  { id: 'm-sign-1984-charlie-criss-atl', player: "Charlie Criss", date: '1984-02-04', season: '1983-84', fromTeamId: "MIL", toTeamId: 'ATL', kind: 'free-agent' },
  { id: 'm-sign-1984-anthony-roberts-den', player: "Anthony Roberts", date: '1984-02-16', season: '1983-84', fromTeamId: null, toTeamId: 'DEN', kind: 'free-agent' },
  { id: 'm-sign-1984-bruce-kuczenski-ind', player: "Bruce Kuczenski", date: '1984-02-18', season: '1983-84', fromTeamId: "PHI", toTeamId: 'IND', kind: 'free-agent' },
  { id: 'm-sign-1984-kevin-loder-lac', player: "Kevin Loder", date: '1984-02-18', season: '1983-84', fromTeamId: "SAC", toTeamId: 'LAC', kind: 'free-agent' },
  { id: 'm-sign-1984-roger-phegley-dal', player: "Roger Phegley", date: '1984-02-20', season: '1983-84', fromTeamId: "SAS", toTeamId: 'DAL', kind: 'free-agent' },
  { id: 'm-sign-1984-steve-lingenfelter-sas', player: "Steve Lingenfelter", date: '1984-02-26', season: '1983-84', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'm-sign-1984-mike-dunleavy-mil', player: "Mike Dunleavy", date: '1984-03-08', season: '1983-84', fromTeamId: null, toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'm-sign-1984-rory-white-lac', player: "Rory White", date: '1984-03-09', season: '1983-84', fromTeamId: "MIL", toTeamId: 'LAC', kind: 'free-agent' },
  { id: 'm-sign-1984-geoff-crompton-cle', player: "Geoff Crompton", date: '1984-03-10', season: '1983-84', fromTeamId: null, toTeamId: 'CLE', kind: 'free-agent' },
  { id: 'm-sign-1984-wes-matthews-phi', player: "Wes Matthews", date: '1984-03-22', season: '1983-84', fromTeamId: "ATL", toTeamId: 'PHI', kind: 'free-agent' },
  { id: 'm-sign-1984-brant-weidner-sas', player: "Brant Weidner", date: '1984-03-26', season: '1983-84', fromTeamId: null, toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'm-sign-1984-dave-robisch-sac', player: "Dave Robisch", date: '1984-03-31', season: '1983-84', fromTeamId: "SAS", toTeamId: 'SAC', kind: 'free-agent' },
  { id: 'm-sign-1984-eddie-jordan-lal', player: "Eddie Jordan", date: '1984-04-11', season: '1983-84', fromTeamId: "POR", toTeamId: 'LAL', kind: 'free-agent' },
  { id: 'm-sign-1984-pat-cummings-nyk', player: "Pat Cummings", date: '1984-06-27', season: '1984-85', fromTeamId: "DAL", toTeamId: 'NYK', kind: 'free-agent' },
  { id: 'm-sign-1984-walker-russell-atl', player: "Walker Russell", date: '1984-07-11', season: '1984-85', fromTeamId: "DET", toTeamId: 'ATL', kind: 'free-agent' },
  { id: 'm-sign-1984-charles-jones-chi', player: "Charles Jones", date: '1984-09-20', season: '1984-85', fromTeamId: "PHI", toTeamId: 'CHI', kind: 'free-agent' },
  { id: 'm-sign-1984-lionel-hollins-hou', player: "Lionel Hollins", date: '1984-09-26', season: '1984-85', fromTeamId: "DET", toTeamId: 'HOU', kind: 'free-agent' },
  { id: 'm-sign-1984-billy-paultz-uta', player: "Billy Paultz", date: '1984-09-28', season: '1984-85', fromTeamId: "ATL", toTeamId: 'UTA', kind: 'free-agent' },
  { id: 'm-sign-1984-sidney-lowe-det', player: "Sidney Lowe", date: '1984-10-12', season: '1984-85', fromTeamId: "IND", toTeamId: 'DET', kind: 'free-agent' },
  { id: 'm-sign-1984-leo-rautins-atl', player: "Leo Rautins", date: '1984-10-15', season: '1984-85', fromTeamId: "IND", toTeamId: 'ATL', kind: 'free-agent' },
  { id: 'm-sign-1984-jerry-eaves-atl', player: "Jerry Eaves", date: '1984-10-15', season: '1984-85', fromTeamId: "UTA", toTeamId: 'ATL', kind: 'free-agent' },
  { id: 'm-sign-1984-larry-micheaux-mil', player: "Larry Micheaux", date: '1984-10-17', season: '1984-85', fromTeamId: "SAC", toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'm-sign-1984-wes-matthews-chi', player: "Wes Matthews", date: '1984-10-26', season: '1984-85', fromTeamId: "PHI", toTeamId: 'CHI', kind: 'free-agent' },
  { id: 'm-sign-1984-joe-kopicki-den', player: "Joe Kopicki", date: '1984-10-31', season: '1984-85', fromTeamId: "WAS", toTeamId: 'DEN', kind: 'free-agent' },
  { id: 'm-sign-1984-pete-verhoeven-sac', player: "Pete Verhoeven", date: '1984-11-02', season: '1984-85', fromTeamId: "POR", toTeamId: 'SAC', kind: 'free-agent' },
  { id: 'm-sign-1984-mark-west-mil', player: "Mark West", date: '1984-11-06', season: '1984-85', fromTeamId: "DAL", toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'm-sign-1984-major-jones-det', player: "Major Jones", date: '1984-11-07', season: '1984-85', fromTeamId: "HOU", toTeamId: 'DET', kind: 'free-agent' },
  { id: 'm-sign-1984-terry-teagle-det', player: "Terry Teagle", date: '1984-11-07', season: '1984-85', fromTeamId: "HOU", toTeamId: 'DET', kind: 'free-agent' },
  { id: 'm-sign-1984-lorenzo-romar-det', player: "Lorenzo Romar", date: '1984-11-08', season: '1984-85', fromTeamId: "MIL", toTeamId: 'DET', kind: 'free-agent' },
  { id: 'm-sign-1984-charles-davis-mil', player: "Charles Davis", date: '1984-11-11', season: '1984-85', fromTeamId: "WAS", toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'm-sign-1984-tom-lagarde-njn', player: "Tom LaGarde", date: '1984-11-14', season: '1984-85', fromTeamId: null, toTeamId: 'NJN', kind: 'free-agent' },
  { id: 'm-sign-1984-michael-wilson-cle', player: "Michael Wilson", date: '1984-11-16', season: '1984-85', fromTeamId: "WAS", toTeamId: 'CLE', kind: 'waiver' },
  { id: 'm-sign-1984-mark-west-cle', player: "Mark West", date: '1984-11-23', season: '1984-85', fromTeamId: "MIL", toTeamId: 'CLE', kind: 'free-agent' },
  { id: 'm-sign-1984-brook-steppe-det', player: "Brook Steppe", date: '1984-11-24', season: '1984-85', fromTeamId: "IND", toTeamId: 'DET', kind: 'free-agent' },
  { id: 'm-sign-1984-michael-young-phx', player: "Michael Young", date: '1984-11-27', season: '1984-85', fromTeamId: null, toTeamId: 'PHX', kind: 'free-agent' },
  { id: 'm-sign-1984-ronnie-lester-lal', player: "Ronnie Lester", date: '1984-11-28', season: '1984-85', fromTeamId: "CHI", toTeamId: 'LAL', kind: 'free-agent' },
  { id: 'm-sign-1984-sidney-lowe-atl', player: "Sidney Lowe", date: '1984-11-28', season: '1984-85', fromTeamId: "DET", toTeamId: 'ATL', kind: 'free-agent' },
  { id: 'm-sign-1984-david-pope-sac', player: "David Pope", date: '1984-12-08', season: '1984-85', fromTeamId: null, toTeamId: 'SAC', kind: 'free-agent' },
  { id: 'm-sign-1984-kevin-mckenna-njn', player: "Kevin McKenna", date: '1984-12-10', season: '1984-85', fromTeamId: "HOU", toTeamId: 'NJN', kind: 'free-agent' },
  { id: 'm-sign-1984-kenny-natt-sac', player: "Kenny Natt", date: '1984-12-14', season: '1984-85', fromTeamId: "UTA", toTeamId: 'SAC', kind: 'free-agent' },
  { id: 'm-sign-1984-george-johnson-phi', player: "George Johnson", date: '1984-12-15', season: '1984-85', fromTeamId: "IND", toTeamId: 'PHI', kind: 'free-agent' },
  { id: 'm-sign-1984-kevin-williams-cle', player: "Kevin Williams", date: '1984-12-20', season: '1984-85', fromTeamId: "SAS", toTeamId: 'CLE', kind: 'free-agent' },
  { id: 'm-sign-1984-chris-engler-njn', player: "Chris Engler", date: '1984-12-22', season: '1984-85', fromTeamId: "GSW", toTeamId: 'NJN', kind: 'free-agent' },
  { id: 'm-sign-1984-pace-mannion-uta', player: "Pace Mannion", date: '1984-12-22', season: '1984-85', fromTeamId: "GSW", toTeamId: 'UTA', kind: 'free-agent' },
  { id: 'm-sign-1984-michael-wilson-njn', player: "Michael Wilson", date: '1984-12-26', season: '1984-85', fromTeamId: "CLE", toTeamId: 'NJN', kind: 'free-agent' },
  { id: 'm-sign-1984-larry-micheaux-hou', player: "Larry Micheaux", date: '1984-12-28', season: '1984-85', fromTeamId: "MIL", toTeamId: 'HOU', kind: 'free-agent' },
  { id: 'm-sign-1985-butch-graves-cle', player: "Butch Graves", date: '1985-01-10', season: '1984-85', fromTeamId: null, toTeamId: 'CLE', kind: 'free-agent' },
  { id: 'm-sign-1985-kenton-edelin-ind', player: "Kenton Edelin", date: '1985-01-10', season: '1984-85', fromTeamId: null, toTeamId: 'IND', kind: 'free-agent' },
  { id: 'm-sign-1985-chris-engler-chi', player: "Chris Engler", date: '1985-01-14', season: '1984-85', fromTeamId: "NJN", toTeamId: 'CHI', kind: 'free-agent' },
  { id: 'm-sign-1985-david-thirdkill-mil', player: "David Thirdkill", date: '1985-02-12', season: '1984-85', fromTeamId: "DET", toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'm-sign-1985-charles-jones-was', player: "Charles Jones", date: '1985-02-14', season: '1984-85', fromTeamId: "CHI", toTeamId: 'WAS', kind: 'free-agent' },
  { id: 'm-sign-1985-chris-engler-lac', player: "Chris Engler", date: '1985-02-18', season: '1984-85', fromTeamId: "CHI", toTeamId: 'LAC', kind: 'free-agent' },
  { id: 'm-sign-1985-ray-williams-bos', player: "Ray Williams", date: '1985-02-21', season: '1984-85', fromTeamId: "NYK", toTeamId: 'BOS', kind: 'free-agent' },
  { id: 'm-sign-1985-franklin-edwards-lac', player: "Franklin Edwards", date: '1985-03-10', season: '1984-85', fromTeamId: "PHI", toTeamId: 'LAC', kind: 'free-agent' },
  { id: 'm-sign-1985-dale-wilkinson-lac', player: "Dale Wilkinson", date: '1985-03-10', season: '1984-85', fromTeamId: "DET", toTeamId: 'LAC', kind: 'free-agent' },
  { id: 'm-sign-1985-terry-teagle-gsw', player: "Terry Teagle", date: '1985-03-11', season: '1984-85', fromTeamId: "DET", toTeamId: 'GSW', kind: 'free-agent' },
  { id: 'm-sign-1985-don-collins-was', player: "Don Collins", date: '1985-03-13', season: '1984-85', fromTeamId: "GSW", toTeamId: 'WAS', kind: 'free-agent' },
  { id: 'm-sign-1985-steve-hayes-phi', player: "Steve Hayes", date: '1985-03-19', season: '1984-85', fromTeamId: "SEA", toTeamId: 'PHI', kind: 'free-agent' },
  { id: 'm-sign-1985-ron-brewer-njn', player: "Ron Brewer", date: '1985-03-21', season: '1984-85', fromTeamId: "SAS", toTeamId: 'NJN', kind: 'free-agent' },
  { id: 'm-sign-1985-greg-kelser-ind', player: "Greg Kelser", date: '1985-03-25', season: '1984-85', fromTeamId: "LAC", toTeamId: 'IND', kind: 'free-agent' },
  { id: 'm-sign-1985-chris-engler-mil', player: "Chris Engler", date: '1985-04-02', season: '1984-85', fromTeamId: "LAC", toTeamId: 'MIL', kind: 'free-agent' },
  { id: 'm-sign-1985-david-thirdkill-sas', player: "David Thirdkill", date: '1985-04-09', season: '1984-85', fromTeamId: "MIL", toTeamId: 'SAS', kind: 'free-agent' },
  { id: 'm-sign-1985-joe-cooper-sea', player: "Joe Cooper", date: '1985-04-11', season: '1984-85', fromTeamId: null, toTeamId: 'SEA', kind: 'free-agent' },
  { id: 'm-sign-1985-linton-townes-sas', player: "Linton Townes", date: '1985-04-12', season: '1984-85', fromTeamId: "LAC", toTeamId: 'SAS', kind: 'free-agent' },
];

const TEAM_NAMES: Record<string, string> = {"ATL": "Atlanta", "BOS": "Boston", "CHI": "Chicago", "CLE": "Cleveland", "DAL": "Dallas", "DEN": "Denver", "DET": "Detroit", "GSW": "Golden State", "HOU": "Houston", "IND": "Indiana", "LAC": "the Clippers", "LAL": "the Lakers", "MIL": "Milwaukee", "NJN": "New Jersey", "NYK": "New York", "PHI": "Philadelphia", "PHX": "Phoenix", "POR": "Portland", "SAC": "the Kings", "SAS": "San Antonio", "SEA": "Seattle", "UTA": "Utah", "WAS": "Washington"};

export const MAGIC_SIGNINGS: HistoricalSigning[] = rows.map(({ player, summary, ...r }) => ({
  ...r,
  playerId: slugify(player),
  displayDate: display(r.date),
  significance: 'Notable',
  summary: summary ?? `${player} ${r.kind === 'waiver' ? 'was claimed off waivers by' : 'signed with'} ${TEAM_NAMES[r.toTeamId] ?? r.toTeamId}.`,
  nba2kExecutionNote: `${r.fromTeamId ? 'Release him and sign' : 'Sign'} him with ${TEAM_NAMES[r.toTeamId] ?? r.toTeamId}.`,
}));
