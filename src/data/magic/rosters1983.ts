import { Player, SeasonId } from '../../types/nba';
import { slugify } from '../kobe/rosters2003';

/**
 * NBA 2K Magic vs. Bird Era — Opening Night rosters (Oct 28, 1983) for all 23 teams, plus the
 * free agents who signed during 1983–84. Source: Basketball-Reference 1983–84 season totals and
 * transaction log. Players who changed teams later are listed with their Opening Night team; trade
 * and signing cards move them. Starters = the five with most games started. Jerseys still to add.
 */

type Row = [name: string, pos: Player['pos'], jersey: string, starter?: 1 | 0, role?: string, id?: string];

function team(teamId: string, entrySeason: SeasonId, rows: Row[]): Player[] {
  return rows.map(([name, pos, jersey, starter, role, id]) => ({
    id: id ?? slugify(name),
    name,
    pos,
    jersey,
    originTeamId: teamId,
    entrySeason,
    ...(starter ? { isStarter: true } : {}),
    ...(role ? { roleNote: role } : {}),
  }));
}

const S = 1 as const;

export const MAGIC_PLAYERS: Player[] = [
  ...team('ATL', '1983-84', [
    ["Johnny Davis", 'PG', '', S, "Starting Point Guard"],
    ["Doc Rivers", 'PG', '', S, "Starting Point Guard"],
    ["Dominique Wilkins", 'SF', '', S, "Rising Star Forward"],
    ["Dan Roundfield", 'PF', '', S, "Starting Power Forward"],
    ["Tree Rollins", 'C', '', S, "Starting Center"],
    ["Eddie Johnson", 'SG', '', 0, "Veteran Guard (not the Kings forward)", 'eddie-johnson-guard'],
    ["Mike Glenn", 'SG', ''],
    ["Scott Hastings", 'PF', ''],
    ["Randy Wittman", 'SG', '', 0, "1983 #22 Pick (Rookie)"],
    ["Rickey Brown", 'C', ''],
    ["Billy Paultz", 'C', ''],
    ["Sly Williams", 'SF', ''],
    ["Armond Hill", 'PG', ''],
    ["Wes Matthews", 'PG', ''],
    ["John Pinone", 'SF', ''],
  ]),
  ...team('BOS', '1983-84', [
    ["Gerald Henderson", 'PG', '', S, "Starting Point Guard"],
    ["Dennis Johnson", 'SG', '', S, "Starting Shooting Guard"],
    ["Cedric Maxwell", 'SF', '', S, "Starting Small Forward"],
    ["Larry Bird", 'PF', '', S, "Superstar Forward (1984 MVP Season)"],
    ["Robert Parish", 'C', '', S, "All-Star Center"],
    ["Kevin McHale", 'PF', '', 0, "Sixth Man of the Year Forward"],
    ["Quinn Buckner", 'PG', ''],
    ["Danny Ainge", 'SG', ''],
    ["Scott Wedman", 'SF', ''],
    ["M.L. Carr", 'SF', ''],
    ["Greg Kite", 'C', '', 0, "1983 #21 Pick (Rookie)"],
    ["Carlos Clark", 'SG', ''],
  ]),
  ...team('CHI', '1983-84', [
    ["Ennis Whatley", 'PG', '', S, "1983 #13 Pick (Rookie)"],
    ["Quintin Dailey", 'SG', '', S, "Starting Shooting Guard"],
    ["Orlando Woolridge", 'SF', '', S, "Starting Small Forward"],
    ["Dave Greenwood", 'PF', '', S, "Starting Power Forward"],
    ["Dave Corzine", 'C', '', S, "Starting Center"],
    ["Mitchell Wiggins", 'SG', '', 0, "1983 #23 Pick (Rookie)"],
    ["Rod Higgins", 'SF', ''],
    ["Jawann Oldham", 'C', ''],
    ["Ronnie Lester", 'PG', ''],
    ["Sidney Green", 'PF', '', 0, "1983 #5 Pick (Rookie)"],
    ["Reggie Theus", 'PG', ''],
    ["Wallace Bryant", 'C', ''],
  ]),
  ...team('CLE', '1983-84', [
    ["Geoff Huston", 'PG', '', S, "Starting Point Guard"],
    ["World B. Free", 'SG', '', S, "Scoring Guard"],
    ["Roy Hinson", 'SF', '', S, "1983 #20 Pick (Rookie)"],
    ["Lonnie Shelton", 'PF', '', S, "Starting Power Forward"],
    ["Cliff Robinson", 'C', '', S, "Starting Center"],
    ["Jeff Cook", 'C', ''],
    ["Phil Hubbard", 'SF', ''],
    ["Paul Thompson", 'SF', ''],
    ["John Bagley", 'PG', ''],
    ["Ben Poquette", 'PF', ''],
    ["Stewart Granger", 'PG', '', 0, "1983 #24 Pick (Rookie)"],
    ["John Garris", 'PF', '', 0, "1983 #27 Pick (Rookie)"],
  ]),
  ...team('DAL', '1983-84', [
    ["Brad Davis", 'PG', '', S, "Starting Point Guard"],
    ["Rolando Blackman", 'SG', '', S, "All-Star Guard"],
    ["Mark Aguirre", 'SF', '', S, "All-Star Forward"],
    ["Pat Cummings", 'PF', '', S, "Starting Power Forward"],
    ["Kurt Nimphius", 'C', '', S, "Starting Center"],
    ["Derek Harper", 'PG', '', 0, "1983 #11 Pick (Rookie)"],
    ["Bill Garnett", 'PF', ''],
    ["Jay Vincent", 'SF', ''],
    ["Dale Ellis", 'SF', '', 0, "1983 #9 Pick (Rookie)"],
    ["Elston Turner", 'SF', ''],
    ["Mark West", 'C', '', 0, "1983 #30 Pick (Rookie)"],
    ["Jim Spanarkel", 'SG', ''],
  ]),
  ...team('DEN', '1983-84', [
    ["Rob Williams", 'PG', '', S, "Starting Point Guard"],
    ["T.R. Dunn", 'SG', '', S, "Starting Shooting Guard"],
    ["Alex English", 'SF', '', S, "All-Star Scorer"],
    ["Kiki Vandeweghe", 'PF', '', S, "All-Star Scorer"],
    ["Dan Issel", 'C', '', S, "Starting Center"],
    ["Mike Evans", 'PG', ''],
    ["Bill Hanzlik", 'SF', ''],
    ["Danny Schayes", 'C', ''],
    ["Richard Anderson", 'PF', ''],
    ["Howard Carter", 'SG', '', 0, "1983 #15 Pick (Rookie)"],
    ["Kenny Dennard", 'PF', ''],
    ["Dave Robisch", 'C', ''],
  ]),
  ...team('DET', '1983-84', [
    ["Isiah Thomas", 'PG', '', S, "All-Star Point Guard"],
    ["John Long", 'SG', '', S, "Starting Shooting Guard"],
    ["Kelly Tripucka", 'SF', '', S, "All-Star Forward"],
    ["Bill Laimbeer", 'C', '', S, "All-Star Center"],
    ["Kent Benson", 'C', '', S, "Starting Center"],
    ["Vinnie Johnson", 'SG', ''],
    ["Cliff Levingston", 'PF', ''],
    ["Terry Tyler", 'SF', ''],
    ["Ray Tolbert", 'PF', ''],
    ["David Thirdkill", 'SF', ''],
    ["Walker Russell", 'PG', ''],
    ["Ken Austin", 'SF', ''],
  ]),
  ...team('GSW', '1983-84', [
    ["Sleepy Floyd", 'PG', '', S, "Starting Point Guard"],
    ["Lester Conner", 'SG', '', S, "Starting Shooting Guard"],
    ["Purvis Short", 'SF', '', S, "Starting Small Forward"],
    ["Larry Smith", 'PF', '', S, "Starting Power Forward"],
    ["Joe Barry Carroll", 'C', '', S, "Starting Center"],
    ["Mickey Johnson", 'PF', ''],
    ["Mike Bratz", 'PG', ''],
    ["Darren Tillis", 'C', ''],
    ["Pace Mannion", 'SF', ''],
    ["Chris Engler", 'C', ''],
    ["Russell Cross", 'C', '', 0, "1983 #6 Pick (Rookie)"],
    ["Ron Brewer", 'SG', ''],
    ["Sam Williams", 'PF', ''],
    ["Lorenzo Romar", 'PG', ''],
  ]),
  ...team('HOU', '1983-84', [
    ["Phil Ford", 'PG', '', S, "Starting Point Guard"],
    ["Lewis Lloyd", 'SG', '', S, "Starting Shooting Guard"],
    ["Rodney McCray", 'SF', '', S, "1983 #3 Pick (Rookie)"],
    ["Ralph Sampson", 'C', '', S, "1983 #1 Pick (Rookie)"],
    ["Caldwell Jones", 'C', '', S, "Starting Center"],
    ["Allen Leavell", 'PG', ''],
    ["Robert Reid", 'SF', ''],
    ["James Bailey", 'PF', ''],
    ["Elvin Hayes", 'PF', ''],
    ["Terry Teagle", 'SG', ''],
    ["Wally Walker", 'SF', ''],
    ["Major Jones", 'PF', ''],
    ["Craig Ehlo", 'SG', ''],
  ]),
  ...team('IND', '1983-84', [
    ["Jerry Sichting", 'PG', '', S, "Starting Point Guard"],
    ["Butch Carter", 'SG', '', S, "Starting Shooting Guard"],
    ["Clark Kellogg", 'PF', '', S, "Starting Power Forward"],
    ["Steve Stipanovich", 'C', '', S, "1983 #2 Pick (Rookie)"],
    ["Herb Williams", 'C', '', S, "Starting Center"],
    ["George Johnson", 'SF', ''],
    ["Sidney Lowe", 'PG', '', 0, "1983 #25 Pick (Rookie)"],
    ["Jim Thomas", 'SG', ''],
    ["Granville Waiters", 'C', ''],
    ["Kevin McKenna", 'SG', ''],
    ["Brook Steppe", 'SG', ''],
    ["Leroy Combs", 'SF', '', 0, "1983 #26 Pick (Rookie)"],
  ]),
  ...team('LAC', '1983-84', [
    ["Norm Nixon", 'PG', '', S, "Starting Point Guard"],
    ["Ricky Pierce", 'SG', '', S, "Starting Shooting Guard"],
    ["Terry Cummings", 'PF', '', S, "Starting Power Forward"],
    ["James Donaldson", 'C', '', S, "Starting Center"],
    ["Bill Walton", 'C', '', S, "Former MVP Center"],
    ["Greg Kelser", 'SF', ''],
    ["Craig Hodges", 'SG', ''],
    ["Michael Brooks", 'SF', ''],
    ["Derek Smith", 'SG', ''],
    ["Jerome Whitehead", 'C', ''],
    ["Billy McKinney", 'PG', ''],
    ["Hank McDowell", 'PF', ''],
  ]),
  ...team('LAL', '1983-84', [
    ["Magic Johnson", 'PG', '', S, "Superstar Point Guard"],
    ["Byron Scott", 'SG', '', S, "1983 #4 Pick (Rookie)"],
    ["Jamaal Wilkes", 'SF', '', S, "Starting Small Forward"],
    ["James Worthy", 'PF', '', S, "Starting Power Forward"],
    ["Kareem Abdul-Jabbar", 'C', '', S, "Legendary Center (Scoring Record Chase)"],
    ["Michael Cooper", 'SG', ''],
    ["Bob McAdoo", 'C', ''],
    ["Mike McGee", 'SF', ''],
    ["Swen Nater", 'C', ''],
    ["Kurt Rambis", 'PF', ''],
    ["Calvin Garrett", 'SF', ''],
    ["Larry Spriggs", 'SF', ''],
    ["Mitch Kupchak", 'PF', ''],
  ]),
  ...team('MIL', '1983-84', [
    ["Tiny Archibald", 'PG', '', S, "Veteran Point Guard (Final Season)"],
    ["Sidney Moncrief", 'SG', '', S, "All-Star Guard"],
    ["Marques Johnson", 'SF', '', S, "Starting Small Forward"],
    ["Alton Lister", 'PF', '', S, "Starting Power Forward"],
    ["Bob Lanier", 'C', '', S, "Starting Center"],
    ["Junior Bridgeman", 'SF', ''],
    ["Paul Pressey", 'SG', ''],
    ["Harvey Catchings", 'PF', ''],
    ["Kevin Grevey", 'SG', ''],
    ["Paul Mokeski", 'C', ''],
    ["Randy Breuer", 'C', '', 0, "1983 #18 Pick (Rookie)"],
    ["Charlie Criss", 'PG', ''],
    ["Linton Townes", 'SF', ''],
  ]),
  ...team('NJN', '1983-84', [
    ["Kelvin Ransey", 'PG', '', S, "Starting Point Guard"],
    ["Otis Birdsong", 'SG', '', S, "Starting Shooting Guard"],
    ["Albert King", 'SF', '', S, "Starting Small Forward"],
    ["Buck Williams", 'PF', '', S, "Starting Power Forward"],
    ["Darryl Dawkins", 'C', '', S, "Starting Center"],
    ["Darwin Cook", 'PG', ''],
    ["Mike Gminski", 'C', ''],
    ["Michael Ray Richardson", 'PG', ''],
    ["Mike O'Koren", 'SF', ''],
    ["Bill Willoughby", 'SF', ''],
    ["Reggie Johnson", 'PF', ''],
    ["Foots Walker", 'PG', ''],
    ["Bruce Kuczenski", 'PF', ''],
  ]),
  ...team('NYK', '1983-84', [
    ["Rory Sparrow", 'PG', '', S, "Starting Point Guard"],
    ["Ray Williams", 'SG', '', S, "Starting Shooting Guard"],
    ["Bernard King", 'SF', '', S, "All-Star Scorer"],
    ["Truck Robinson", 'PF', '', S, "Starting Power Forward"],
    ["Bill Cartwright", 'C', '', S, "Starting Center"],
    ["Louis Orr", 'SF', ''],
    ["Darrell Walker", 'PG', '', 0, "1983 #12 Pick (Rookie)"],
    ["Marvin Webster", 'C', ''],
    ["Trent Tucker", 'SG', ''],
    ["Ernie Grunfeld", 'SG', ''],
    ["Len Elmore", 'PF', ''],
    ["Eric Fernsten", 'PF', ''],
    ["Rudy Macklin", 'SF', ''],
  ]),
  ...team('PHI', '1983-84', [
    ["Maurice Cheeks", 'PG', '', S, "Starting Point Guard"],
    ["Andrew Toney", 'SG', '', S, "All-Star Guard"],
    ["Julius Erving", 'SF', '', S, "Legendary Forward"],
    ["Marc Iavaroni", 'PF', '', S, "Starting Power Forward"],
    ["Moses Malone", 'C', '', S, "Reigning MVP & Champion"],
    ["Bobby Jones", 'PF', ''],
    ["Clemon Johnson", 'C', ''],
    ["Clint Richardson", 'SG', ''],
    ["Franklin Edwards", 'PG', ''],
    ["Sedale Threatt", 'PG', ''],
    ["Leo Rautins", 'SF', '', 0, "1983 #17 Pick (Rookie)"],
  ]),
  ...team('PHX', '1983-84', [
    ["Kyle Macy", 'PG', '', S, "Starting Point Guard"],
    ["Walter Davis", 'SG', '', S, "All-Star Guard"],
    ["Larry Nance", 'PF', '', S, "Starting Power Forward"],
    ["Maurice Lucas", 'PF', '', S, "Starting Power Forward"],
    ["James Edwards", 'C', '', S, "Starting Center"],
    ["Alvan Adams", 'C', ''],
    ["Rod Foster", 'PG', '', 0, "1983 #28 Pick (Rookie)"],
    ["Charles Pittman", 'PF', ''],
    ["Paul Westphal", 'SG', ''],
    ["Rick Robey", 'C', ''],
    ["Alvin Scott", 'SF', ''],
    ["Rory White", 'SF', ''],
  ]),
  ...team('POR', '1983-84', [
    ["Darnell Valentine", 'PG', '', S, "Starting Point Guard"],
    ["Jim Paxson", 'SG', '', S, "All-Star Guard"],
    ["Calvin Natt", 'SF', '', S, "Starting Small Forward"],
    ["Kenny Carr", 'PF', '', S, "Starting Power Forward"],
    ["Mychal Thompson", 'C', '', S, "Starting Center"],
    ["Fat Lever", 'PG', ''],
    ["Wayne Cooper", 'C', ''],
    ["Clyde Drexler", 'SG', '', 0, "1983 #14 Pick (Rookie)"],
    ["Audie Norris", 'C', ''],
    ["Jeff Lamp", 'SF', ''],
    ["Pete Verhoeven", 'PF', ''],
    ["Tom Piotrowski", 'C', ''],
  ]),
  ...team('SAC', '1983-84', [
    ["Larry Drew", 'PG', '', S, "Starting Point Guard"],
    ["Eddie Johnson", 'SF', '', S, "Starting Small Forward"],
    ["Billy Knight", 'SF', '', S, "Starting Small Forward"],
    ["Mark Olberding", 'PF', '', S, "Starting Power Forward"],
    ["LaSalle Thompson", 'C', '', S, "Starting Center"],
    ["Mike Woodson", 'SG', ''],
    ["Joe Meriweather", 'C', ''],
    ["Don Buse", 'PG', ''],
    ["Ed Nealy", 'PF', ''],
    ["Steve Johnson", 'C', ''],
    ["Larry Micheaux", 'PF', '', 0, "1983 #29 Pick (Rookie)"],
    ["Kevin Loder", 'SF', ''],
  ]),
  ...team('SAS', '1983-84', [
    ["Johnny Moore", 'PG', '', S, "Starting Point Guard"],
    ["George Gervin", 'SG', '', S, "Four-Time Scoring Champion"],
    ["Mike Mitchell", 'SF', '', S, "Starting Small Forward"],
    ["Gene Banks", 'PF', '', S, "Starting Power Forward"],
    ["Artis Gilmore", 'C', '', S, "Veteran All-Star Center"],
    ["Edgar Jones", 'PF', ''],
    ["Fred Roberts", 'PF', ''],
    ["Mark McNamara", 'C', ''],
    ["Keith Edmonson", 'SG', ''],
    ["John Paxson", 'PG', '', 0, "1983 #19 Pick (Rookie)"],
    ["Kevin Williams", 'SG', ''],
    ["Dave Batton", 'C', ''],
    ["Darrell Lockhart", 'C', ''],
    ["Roger Phegley", 'SG', ''],
  ]),
  ...team('SEA', '1983-84', [
    ["Gus Williams", 'PG', '', S, "Starting Point Guard"],
    ["Al Wood", 'SG', '', S, "Starting Shooting Guard"],
    ["Danny Vranes", 'SF', '', S, "Starting Small Forward"],
    ["Tom Chambers", 'PF', '', S, "Starting Power Forward"],
    ["Jack Sikma", 'C', '', S, "All-Star Center"],
    ["Reggie King", 'SF', ''],
    ["Jon Sundvold", 'PG', '', 0, "1983 #16 Pick (Rookie)"],
    ["Steve Hawes", 'PF', ''],
    ["Fred Brown", 'SG', ''],
    ["Scooter McCray", 'PF', ''],
    ["David Thompson", 'SG', ''],
    ["Charles Bradley", 'SG', ''],
  ]),
  ...team('UTA', '1983-84', [
    ["Rickey Green", 'PG', '', S, "Starting Point Guard"],
    ["Darrell Griffith", 'SG', '', S, "Starting Shooting Guard"],
    ["Adrian Dantley", 'SF', '', S, "Scoring Champion Forward"],
    ["Thurl Bailey", 'PF', '', S, "1983 #7 Pick (Rookie)"],
    ["Mark Eaton", 'C', '', S, "Starting Center"],
    ["John Drew", 'SF', ''],
    ["Jeff Wilkins", 'C', ''],
    ["Rich Kelley", 'C', ''],
    ["Jerry Eaves", 'PG', ''],
    ["Bob Hansen", 'SG', ''],
    ["J.J. Anderson", 'SF', ''],
    ["Tom Boswell", 'PF', ''],
  ]),
  ...team('WAS', '1983-84', [
    ["Frank Johnson", 'PG', '', S, "Starting Point Guard"],
    ["Ricky Sobers", 'SG', '', S, "Starting Shooting Guard"],
    ["Greg Ballard", 'SF', '', S, "Starting Small Forward"],
    ["Rick Mahorn", 'PF', '', S, "Starting Power Forward"],
    ["Jeff Ruland", 'C', '', S, "All-Star Center"],
    ["Jeff Malone", 'SG', '', 0, "1983 #10 Pick (Rookie)"],
    ["Tom McMillen", 'C', ''],
    ["Darren Daye", 'SF', ''],
    ["Joe Kopicki", 'PF', ''],
    ["Charles Davis", 'SF', ''],
    ["Bryan Warrick", 'PG', ''],
    ["Mike Gibson", 'PF', ''],
    ["Michael Wilson", 'PG', ''],
  ]),
  // ── FREE AGENTS SIGNED DURING 1983–84 (see Fichajes) ───
  ...team('FA', '1983-84', [
    ["John Lucas", 'PG', ''],
    ["Don Collins", 'SG', ''],
    ["Earl Cureton", 'C', ''],
    ["Mike Sanders", 'SF', ''],
    ["Johnny High", 'PG', ''],
    ["Dane Suttle", 'SG', ''],
    ["Mike Dunleavy", 'PG', ''],
    ["Mark Landsberger", 'PF', ''],
    ["Steve Hayes", 'C', ''],
    ["Lionel Hollins", 'PG', ''],
    ["Anthony Roberts", 'SF', ''],
    ["Eddie Jordan", 'PG', ''],
    ["Clay Johnson", 'SG', ''],
    ["Brant Weidner", 'PF', ''],
    ["Geoff Crompton", 'C', ''],
    ["Hutch Jones", 'SF', ''],
    ["Mark Jones", 'PG', ''],
    ["Steve Lingenfelter", 'PF', ''],
    ["DeWayne Scales", 'PF', ''],
    ["Tracy Jackson", 'SG', ''],
    ["Bob Miller", 'PF', ''],
    ["Charles Jones", 'PF', ''],
  ]),
];









// ── PLAYERS WHO ARRIVE IN 1984–85 (returning, undrafted, older picks; FA = signed in-season) ───
export const MAGIC_ARRIVALS_1984: Player[] = [
  ...team('CLE', '1984-85', [
    ["Campy Russell", 'SF', ''],
    ["Robert Smith", 'PG', ''],
  ]),
  ...team('DET', '1984-85', [
    ["Antoine Carr", 'PF', ''],
    ["Dale Wilkinson", 'PF', ''],
  ]),
  ...team('FA', '1984-85', [
    ["Joe Cooper", 'C', ''],
    ["Kenton Edelin", 'SF', ''],
    ["Butch Graves", 'SG', ''],
    ["Tom LaGarde", 'C', ''],
    ["David Pope", 'SF', ''],
    ["Michael Young", 'SF', ''],
  ]),
  ...team('GSW', '1984-85', [
    ["Chuck Aleksinas", 'C', ''],
    ["Peter Thibeaux", 'SF', ''],
  ]),
  ...team('IND', '1984-85', [
    ["Tony Brown", 'SF', ''],
  ]),
  ...team('LAL', '1984-85', [
    ["Chuck Nevitt", 'C', ''],
  ]),
  ...team('NJN', '1984-85', [
    ["George Johnson", 'C', '', 0, "Veteran Shot-Blocking Center (not the Pacers forward)", 'george-johnson-center'],
    ["Wayne Sappleton", 'PF', ''],
  ]),
  ...team('NYK', '1984-85', [
    ["Ron Cavenall", 'C', ''],
  ]),
  ...team('PHX', '1984-85', [
    ["Michael Holton", 'SG', ''],
  ]),
  ...team('POR', '1984-85', [
    ["Tom Scheffler", 'C', ''],
  ]),
  ...team('SEA', '1984-85', [
    ["Frank Brickowski", 'C', ''],
    ["John Schweitz", 'SG', ''],
  ]),
  ...team('UTA', '1984-85', [
    ["Kenny Natt", 'SG', ''],
  ]),
  ...team('WAS', '1984-85', [
    ["Dudley Bradley", 'SG', ''],
    ["Guy Williams", 'SF', ''],
  ]),
];

// ── 1984 DRAFT CLASS (listed with the team they played for in 1984–85) ───
export const MAGIC_DRAFTEES_1984: Player[] = [
  ...team('ATL', '1984-85', [
    ["Kevin Willis", 'PF', '', 0, "1984 #11 Pick"],
  ]),
  ...team('BOS', '1984-85', [
    ["Rick Carlisle", 'SG', '', 0, "1984 #70 Pick"],
  ]),
  ...team('CHI', '1984-85', [
    ["Michael Jordan", 'SG', '', 0, "1984 #3 Pick"],
  ]),
  ...team('CLE', '1984-85', [
    ["Melvin Turpin", 'C', '', 0, "1984 #6 Pick (WAS, traded to CLE)"],
    ["Ron Anderson", 'SF', '', 0, "1984 #27 Pick"],
  ]),
  ...team('DAL', '1984-85', [
    ["Sam Perkins", 'PF', '', 0, "1984 #4 Pick"],
    ["Charlie Sitton", 'SF', '', 0, "1984 #38 Pick"],
    ["Tom Sluby", 'SG', '', 0, "1984 #41 Pick"],
  ]),
  ...team('DEN', '1984-85', [
    ["Willie White", 'SG', '', 0, "1984 #42 Pick"],
  ]),
  ...team('DET', '1984-85', [
    ["Tony Campbell", 'SF', '', 0, "1984 #20 Pick"],
  ]),
  ...team('GSW', '1984-85', [
    ["Steve Burtt", 'SG', '', 0, "1984 #30 Pick"],
    ["Othell Wilson", 'PG', '', 0, "1984 #35 Pick"],
    ["Gary Plummer", 'PF', '', 0, "1984 #45 Pick"],
  ]),
  ...team('HOU', '1984-85', [
    ["Hakeem Olajuwon", 'C', '', 0, "1984 #1 Pick"],
    ["Jim Petersen", 'PF', '', 0, "1984 #51 Pick"],
  ]),
  ...team('IND', '1984-85', [
    ["Terence Stansbury", 'SG', '', 0, "1984 #15 Pick (DAL, traded to IND)"],
    ["Vern Fleming", 'PG', '', 0, "1984 #18 Pick"],
    ["Devin Durrant", 'SF', '', 0, "1984 #25 Pick"],
    ["Stuart Gray", 'C', '', 0, "1984 #29 Pick"],
    ["Ralph Jackson", 'PG', '', 0, "1984 #71 Pick"],
  ]),
  ...team('LAC', '1984-85', [
    ["Lancaster Gordon", 'SG', '', 0, "1984 #8 Pick"],
    ["Michael Cage", 'PF', '', 0, "1984 #14 Pick"],
    ["Jay Murphy", 'PF', '', 0, "1984 #31 Pick (GSW, traded to LAC)"],
  ]),
  ...team('LAL', '1984-85', [
    ["Earl Jones", 'C', '', 0, "1984 #23 Pick"],
  ]),
  ...team('MIL', '1984-85', [
    ["Kenny Fields", 'SF', '', 0, "1984 #21 Pick"],
  ]),
  ...team('NJN', '1984-85', [
    ["Jeff Turner", 'PF', '', 0, "1984 #17 Pick"],
  ]),
  ...team('NYK', '1984-85', [
    ["Eddie Lee Wilkins", 'C', '', 0, "1984 #133 Pick"],
    ["Ken Bannister", 'PF', '', 0, "1984 #156 Pick"],
  ]),
  ...team('PHI', '1984-85', [
    ["Charles Barkley", 'PF', '', 0, "1984 #5 Pick"],
    ["Leon Wood", 'PG', '', 0, "1984 #10 Pick"],
  ]),
  ...team('PHX', '1984-85', [
    ["Jay Humphries", 'SG', '', 0, "1984 #13 Pick"],
    ["Charles Jones", 'C', '', 0, "1984 #36 Pick (not the Bullets center)", 'charles-jones-forward'],
  ]),
  ...team('POR', '1984-85', [
    ["Sam Bowie", 'C', '', 0, "1984 #2 Pick"],
    ["Bernard Thompson", 'SF', '', 0, "1984 #19 Pick"],
    ["Steve Colter", 'PG', '', 0, "1984 #33 Pick"],
    ["Jerome Kersey", 'SF', '', 0, "1984 #46 Pick"],
  ]),
  ...team('SAC', '1984-85', [
    ["Otis Thorpe", 'PF', '', 0, "1984 #9 Pick"],
  ]),
  ...team('SAS', '1984-85', [
    ["Alvin Robertson", 'SG', '', 0, "1984 #7 Pick"],
    ["Ozell Jones", 'C', '', 0, "1984 #90 Pick"],
  ]),
  ...team('SEA', '1984-85', [
    ["Tim McCormick", 'C', '', 0, "1984 #12 Pick (CLE, traded to SEA)"],
    ["Cory Blackwell", 'SF', '', 0, "1984 #28 Pick"],
    ["Danny Young", 'PG', '', 0, "1984 #39 Pick"],
  ]),
  ...team('UTA', '1984-85', [
    ["John Stockton", 'PG', '', 0, "1984 #16 Pick"],
  ]),
  ...team('WAS', '1984-85', [
    ["Tom Sewell", 'SG', '', 0, "1984 #22 Pick (PHI, traded to WAS)"],
  ]),
];

// ── PLAYERS WHO ARRIVE IN 1985–86 (returning, undrafted, older picks; FA = signed in-season) ───
export const MAGIC_ARRIVALS_1985: Player[] = [
  ...team('CLE', '1985-86', [
    ["Dirk Minniefield", 'PG', ''],
  ]),
  ...team('FA', '1985-86', [
    ["Jeff Cross", 'PF', ''],
    ["Ken Green", 'PF', ''],
    ["Claude Gregory", 'PF', ''],
    ["Pétur Guðmundsson", 'C', '', 0, "", 'petur-gu-mundsson'],
    ["Jerome Henderson", 'C', ''],
    ["Harold Keeling", 'SG', ''],
    ["Ben McDonald", 'SF', ''],
    ["Chris McNealy", 'PF', ''],
    ["Derrick Rowland", 'SG', ''],
    ["Alex Stivrins", 'SF', ''],
    ["Freeman Williams", 'SG', ''],
  ]),
  ...team('GSW', '1985-86', [
    ["Ron Crevier", 'C', ''],
  ]),
  ...team('NJN', '1985-86', [
    ["Bobby Cattage", 'PF', ''],
  ]),
  ...team('NYK', '1985-86', [
    ["Bob Thornton", 'PF', ''],
  ]),
  ...team('SAC', '1985-86', [
    ["David Cooke", 'PF', ''],
    ["Carl Henry", 'SG', ''],
  ]),
  ...team('SEA', '1985-86', [
    ["Brian Martin", 'PF', ''],
  ]),
  ...team('WAS', '1985-86', [
    ["Manute Bol", 'C', ''],
    ["Perry Moss", 'PG', ''],
  ]),
];

// ── 1985 DRAFT CLASS (listed with the team they played for in 1985–86) ───
export const MAGIC_DRAFTEES_1985: Player[] = [
  ...team('ATL', '1985-86', [
    ["Jon Koncak", 'C', '', 0, "1985 #5 Pick"],
    ["Lorenzo Charles", 'SF', '', 0, "1985 #41 Pick"],
    ["Sedric Toney", 'PG', '', 0, "1985 #59 Pick"],
    ["John Battle", 'SG', '', 0, "1985 #84 Pick"],
    ["Spud Webb", 'PG', '', 0, "1985 #87 Pick (DET, traded to ATL)"],
  ]),
  ...team('BOS', '1985-86', [
    ["Sam Vincent", 'SG', '', 0, "1985 #20 Pick"],
  ]),
  ...team('CHI', '1985-86', [
    ["Charles Oakley", 'PF', '', 0, "1985 #9 Pick (CLE, traded to CHI)"],
    ["Mike Smrek", 'C', '', 0, "1985 #25 Pick (POR, traded to CHI)"],
  ]),
  ...team('CLE', '1985-86', [
    ["Keith Lee", 'PF', '', 0, "1985 #11 Pick (CHI, traded to CLE)"],
  ]),
  ...team('DAL', '1985-86', [
    ["Detlef Schrempf", 'SF', '', 0, "1985 #8 Pick"],
    ["Bill Wennington", 'C', '', 0, "1985 #16 Pick"],
    ["Uwe Blab", 'C', '', 0, "1985 #17 Pick"],
  ]),
  ...team('DEN', '1985-86', [
    ["Blair Rasmussen", 'C', '', 0, "1985 #15 Pick"],
    ["Pete Williams", 'PF', '', 0, "1985 #89 Pick"],
  ]),
  ...team('DET', '1985-86', [
    ["Joe Dumars", 'SG', '', 0, "1985 #18 Pick"],
  ]),
  ...team('GSW', '1985-86', [
    ["Chris Mullin", 'SG', '', 0, "1985 #7 Pick"],
  ]),
  ...team('HOU', '1985-86', [
    ["Steve Harris", 'SG', '', 0, "1985 #19 Pick"],
  ]),
  ...team('IND', '1985-86', [
    ["Wayman Tisdale", 'PF', '', 0, "1985 #2 Pick"],
    ["Bill Martin", 'SF', '', 0, "1985 #26 Pick"],
    ["Dwayne McClain", 'SF', '', 0, "1985 #27 Pick"],
  ]),
  ...team('LAC', '1985-86', [
    ["Benoit Benjamin", 'C', '', 0, "1985 #3 Pick"],
  ]),
  ...team('LAL', '1985-86', [
    ["A.C. Green", 'PF', '', 0, "1985 #23 Pick"],
  ]),
  ...team('MIL', '1985-86', [
    ["Jerry Reynolds", 'SF', '', 0, "1985 #22 Pick"],
  ]),
  ...team('NJN', '1985-86', [
    ["Yvon Joseph", 'C', '', 0, "1985 #36 Pick"],
  ]),
  ...team('NYK', '1985-86', [
    ["Patrick Ewing", 'C', '', 0, "1985 #1 Pick"],
    ["Gerald Wilkins", 'SG', '', 0, "1985 #47 Pick"],
    ["Fred Cofield", 'PG', '', 0, "1985 #73 Pick"],
  ]),
  ...team('PHI', '1985-86', [
    ["Terry Catledge", 'PF', '', 0, "1985 #21 Pick"],
    ["Greg Stokes", 'PF', '', 0, "1985 #33 Pick"],
    ["Voise Winters", 'SF', '', 0, "1985 #44 Pick"],
  ]),
  ...team('PHX', '1985-86', [
    ["Ed Pinckney", 'SF', '', 0, "1985 #10 Pick"],
    ["Nick Vanos", 'C', '', 0, "1985 #32 Pick"],
    ["Georgi Glouchkov", 'PF', '', 0, "1985 #148 Pick"],
  ]),
  ...team('POR', '1985-86', [
    ["Terry Porter", 'PG', '', 0, "1985 #24 Pick"],
    ["Ken Johnson", 'PF', '', 0, "1985 #28 Pick (CHI, traded to POR)"],
  ]),
  ...team('SAC', '1985-86', [
    ["Joe Kleine", 'C', '', 0, "1985 #6 Pick"],
    ["Michael Adams", 'PG', '', 0, "1985 #66 Pick"],
  ]),
  ...team('SAS', '1985-86', [
    ["Alfredrick Hughes", 'SG', '', 0, "1985 #14 Pick"],
    ["Mike Brittain", 'C', '', 0, "1985 #29 Pick"],
    ["Tyrone Corbin", 'SF', '', 0, "1985 #35 Pick"],
  ]),
  ...team('SEA', '1985-86', [
    ["Xavier McDaniel", 'SF', '', 0, "1985 #4 Pick"],
    ["Michael Phelps", 'SG', '', 0, "1985 #144 Pick"],
  ]),
  ...team('UTA', '1985-86', [
    ["Karl Malone", 'PF', '', 0, "1985 #13 Pick"],
    ["Carey Scurry", 'SF', '', 0, "1985 #37 Pick"],
  ]),
  ...team('WAS', '1985-86', [
    ["Kenny Green", 'SF', '', 0, "1985 #12 Pick"],
  ]),
];

// ── PLAYERS WHO ARRIVE IN 1986–87 (returning, undrafted, older picks; FA = signed in-season) ───
export const MAGIC_ARRIVALS_1986: Player[] = [
  ...team('CHI', '1986-87', [
    ["Mike Brown", 'C', ''],
  ]),
  ...team('CLE', '1986-87', [
    ["Hot Rod Williams", 'PF', ''],
  ]),
  ...team('DAL', '1986-87', [
    ["Dennis Nutt", 'PG', ''],
  ]),
  ...team('FA', '1986-87', [
    ["Joe Binion", 'PF', ''],
    ["Kevin Henderson", 'PG', ''],
    ["Steffond Johnson", 'PF', ''],
    ["Curtis Kitchen", 'PF', ''],
    ["Jim Lampley", 'C', ''],
    ["Cozell McQueen", 'PF', ''],
    ["Ron Rowan", 'SG', ''],
    ["Jeff Taylor", 'SG', ''],
    ["Andre Turner", 'PG', ''],
    ["Brad Wright", 'PF', ''],
    ["Perry Young", 'SG', ''],
  ]),
  ...team('LAL', '1986-87', [
    ["Adrian Branch", 'SF', ''],
  ]),
  ...team('NJN', '1986-87', [
    ["Ben Coleman", 'C', ''],
  ]),
  ...team('NYK', '1986-87', [
    ["McKinley Singleton", 'PG', ''],
  ]),
  ...team('POR', '1986-87', [
    ["Fernando Martín", 'C', ''],
  ]),
  ...team('SEA', '1986-87', [
    ["Russ Schoene", 'PF', ''],
  ]),
];

// ── 1986 DRAFT CLASS (listed with the team they played for in 1986–87) ───
export const MAGIC_DRAFTEES_1986: Player[] = [
  ...team('ATL', '1986-87', [
    ["Cedric Henderson", 'PF', '', 0, "1986 #32 Pick"],
  ]),
  ...team('CHI', '1986-87', [
    ["Brad Sellers", 'PF', '', 0, "1986 #9 Pick"],
    ["Pete Myers", 'SG', '', 0, "1986 #120 Pick"],
  ]),
  ...team('CLE', '1986-87', [
    ["Brad Daugherty", 'C', '', 0, "1986 #1 Pick"],
    ["Ron Harper", 'SG', '', 0, "1986 #8 Pick"],
    ["Mark Price", 'PG', '', 0, "1986 #25 Pick (DAL, traded to CLE)"],
    ["Johnny Newman", 'SF', '', 0, "1986 #29 Pick"],
  ]),
  ...team('DAL', '1986-87', [
    ["Roy Tarpley", 'PF', '', 0, "1986 #7 Pick"],
    ["Myron Jackson", 'PG', '', 0, "1986 #85 Pick"],
  ]),
  ...team('DEN', '1986-87', [
    ["Maurice Martin", 'SF', '', 0, "1986 #16 Pick"],
    ["Mark Alarie", 'PF', '', 0, "1986 #18 Pick"],
    ["Otis Smith", 'SG', '', 0, "1986 #41 Pick"],
  ]),
  ...team('DET', '1986-87', [
    ["John Salley", 'C', '', 0, "1986 #11 Pick"],
    ["Dennis Rodman", 'SF', '', 0, "1986 #27 Pick"],
  ]),
  ...team('GSW', '1986-87', [
    ["Chris Washburn", 'C', '', 0, "1986 #3 Pick"],
    ["Clinton Smith", 'SG', '', 0, "1986 #97 Pick"],
  ]),
  ...team('HOU', '1986-87', [
    ["Buck Johnson", 'SF', '', 0, "1986 #20 Pick"],
    ["Dave Feitl", 'C', '', 0, "1986 #43 Pick"],
    ["Conner Henry", 'SG', '', 0, "1986 #89 Pick"],
  ]),
  ...team('IND', '1986-87', [
    ["Chuck Person", 'SF', '', 0, "1986 #4 Pick"],
    ["Greg Dreiling", 'C', '', 0, "1986 #26 Pick"],
  ]),
  ...team('LAC', '1986-87', [
    ["Dwayne Polee", 'SG', '', 0, "1986 #54 Pick"],
    ["Tim Kempton", 'PF', '', 0, "1986 #124 Pick"],
  ]),
  ...team('LAL', '1986-87', [
    ["Billy Thompson", 'SF', '', 0, "1986 #19 Pick (ATL, traded to LAL)"],
  ]),
  ...team('MIL', '1986-87', [
    ["Scott Skiles", 'PG', '', 0, "1986 #22 Pick"],
    ["Keith Smith", 'SG', '', 0, "1986 #45 Pick"],
  ]),
  ...team('NJN', '1986-87', [
    ["Pearl Washington", 'PG', '', 0, "1986 #13 Pick"],
  ]),
  ...team('NYK', '1986-87', [
    ["Kenny Walker", 'SF', '', 0, "1986 #5 Pick"],
  ]),
  ...team('PHI', '1986-87', [
    ["David Wingate", 'SG', '', 0, "1986 #44 Pick"],
  ]),
  ...team('PHX', '1986-87', [
    ["William Bedford", 'C', '', 0, "1986 #6 Pick"],
    ["Rafael Addison", 'SF', '', 0, "1986 #39 Pick"],
    ["Jeff Hornacek", 'SG', '', 0, "1986 #46 Pick"],
    ["Kenny Gattison", 'PF', '', 0, "1986 #55 Pick"],
    ["Grant Gondrezick", 'SG', '', 0, "1986 #77 Pick"],
  ]),
  ...team('POR', '1986-87', [
    ["Walter Berry", 'PF', '', 0, "1986 #14 Pick"],
  ]),
  ...team('SAC', '1986-87', [
    ["Harold Pressley", 'SF', '', 0, "1986 #17 Pick"],
    ["Johnny Rogers", 'PF', '', 0, "1986 #34 Pick"],
    ["Bruce Douglas", 'SG', '', 0, "1986 #57 Pick"],
  ]),
  ...team('SAS', '1986-87', [
    ["Johnny Dawkins", 'PG', '', 0, "1986 #10 Pick"],
    ["Larry Krystkowiak", 'PF', '', 0, "1986 #28 Pick (CHI, traded to SAS)"],
    ["Kevin Duckworth", 'C', '', 0, "1986 #33 Pick"],
    ["Forrest McKenzie", 'SF', '', 0, "1986 #48 Pick"],
  ]),
  ...team('SEA', '1986-87', [
    ["Nate McMillan", 'PG', '', 0, "1986 #30 Pick"],
  ]),
  ...team('UTA', '1986-87', [
    ["Dell Curry", 'SG', '', 0, "1986 #15 Pick"],
  ]),
  ...team('WAS', '1986-87', [
    ["John Williams", 'SF', '', 0, "1986 #12 Pick"],
    ["Anthony Jones", 'SG', '', 0, "1986 #21 Pick"],
  ]),
];

// ── PLAYERS WHO ARRIVE IN 1987–88 (returning, undrafted, older picks; FA = signed in-season) ───
export const MAGIC_ARRIVALS_1987: Player[] = [
  ...team('BOS', '1987-88', [
    ["Mark Acres", 'C', ''],
  ]),
  ...team('DET', '1987-88', [
    ["Ralph Lewis", 'SG', ''],
  ]),
  ...team('FA', '1987-88', [
    ["Billy Donovan", 'PG', ''],
    ["Winston Garland", 'PG', ''],
    ["Dave Henderson", 'SG', ''],
    ["Dave Hoppen", 'C', ''],
    ["Richard Rellford", 'SF', ''],
    ["Mark Wade", 'PG', ''],
    ["Duane Washington", 'SG', ''],
    ["Eric White", 'SF', ''],
    ["Ricky Wilson", 'PG', ''],
    ["Rickie Winslow", 'SF', ''],
  ]),
  ...team('GSW', '1987-88', [
    ["Kermit Washington", 'PF', ''],
  ]),
  ...team('IND', '1987-88', [
    ["Clinton Wheeler", 'PG', ''],
  ]),
  ...team('LAC', '1987-88', [
    ["Tod Murphy", 'PF', ''],
  ]),
  ...team('LAL', '1987-88', [
    ["Milt Wagner", 'SG', ''],
  ]),
  ...team('MIL', '1987-88', [
    ["John Stroeder", 'PF', ''],
  ]),
  ...team('SAC', '1987-88', [
    ["Michael Jackson", 'PG', ''],
  ]),
  ...team('UTA', '1987-88', [
    ["Eddie Hughes", 'PG', ''],
    ["Scott Roth", 'SF', ''],
  ]),
];

// ── 1987 DRAFT CLASS (listed with the team they played for in 1987–88) ───
export const MAGIC_DRAFTEES_1987: Player[] = [
  ...team('BOS', '1987-88', [
    ["Reggie Lewis", 'SG', '', 0, "1987 #22 Pick"],
    ["Brad Lohaus", 'PF', '', 0, "1987 #45 Pick"],
  ]),
  ...team('CHI', '1987-88', [
    ["Scottie Pippen", 'SF', '', 0, "1987 #5 Pick (SEA, traded to CHI)"],
    ["Horace Grant", 'PF', '', 0, "1987 #10 Pick"],
    ["Tony White", 'PG', '', 0, "1987 #33 Pick"],
  ]),
  ...team('CLE', '1987-88', [
    ["Kevin Johnson", 'PG', '', 0, "1987 #7 Pick"],
    ["Kannard Johnson", 'SF', '', 0, "1987 #41 Pick"],
    ["Chris Dudley", 'C', '', 0, "1987 #75 Pick"],
  ]),
  ...team('DAL', '1987-88', [
    ["Jim Farmer", 'SG', '', 0, "1987 #20 Pick"],
    ["Steve Alford", 'PG', '', 0, "1987 #26 Pick"],
  ]),
  ...team('DEN', '1987-88', [
    ["Andre Moore", 'PF', '', 0, "1987 #31 Pick"],
  ]),
  ...team('DET', '1987-88', [
    ["Ron Moore", 'C', '', 0, "1987 #25 Pick (NYK, traded to DET)"],
  ]),
  ...team('GSW', '1987-88', [
    ["Tellis Frank", 'PF', '', 0, "1987 #14 Pick"],
  ]),
  ...team('IND', '1987-88', [
    ["Reggie Miller", 'SG', '', 0, "1987 #11 Pick"],
    ["Brian Rowsom", 'PF', '', 0, "1987 #34 Pick"],
  ]),
  ...team('LAC', '1987-88', [
    ["Reggie Williams", 'SF', '', 0, "1987 #4 Pick"],
    ["Joe Wolf", 'C', '', 0, "1987 #13 Pick"],
    ["Ken Norman", 'SF', '', 0, "1987 #19 Pick"],
    ["Norris Coleman", 'SF', '', 0, "1987 #38 Pick"],
    ["Martin Nessley", 'C', '', 0, "1987 #116 Pick"],
  ]),
  ...team('NJN', '1987-88', [
    ["Dennis Hopson", 'SG', '', 0, "1987 #3 Pick"],
    ["Dallas Comegys", 'PF', '', 0, "1987 #21 Pick (ATL, traded to NJN)"],
    ["Jamie Waller", 'SG', '', 0, "1987 #48 Pick"],
  ]),
  ...team('NYK', '1987-88', [
    ["Mark Jackson", 'PG', '', 0, "1987 #18 Pick"],
  ]),
  ...team('PHI', '1987-88', [
    ["Chris Welp", 'C', '', 0, "1987 #16 Pick"],
    ["Vincent Askew", 'SG', '', 0, "1987 #39 Pick"],
  ]),
  ...team('PHX', '1987-88', [
    ["Armen Gilliam", 'PF', '', 0, "1987 #2 Pick"],
    ["Winston Crite", 'SF', '', 0, "1987 #53 Pick"],
  ]),
  ...team('POR', '1987-88', [
    ["Ronnie Murphy", 'SF', '', 0, "1987 #17 Pick"],
    ["Nikita Wilson", 'SF', '', 0, "1987 #30 Pick"],
    ["Kevin Gamble", 'SF', '', 0, "1987 #63 Pick"],
  ]),
  ...team('SAC', '1987-88', [
    ["Kenny Smith", 'PG', '', 0, "1987 #6 Pick"],
    ["Joe Arlauckas", 'SF', '', 0, "1987 #74 Pick"],
  ]),
  ...team('SAS', '1987-88', [
    ["Greg Anderson", 'PF', '', 0, "1987 #23 Pick"],
    ["Nate Blackwell", 'PG', '', 0, "1987 #27 Pick"],
    ["Phil Zevenbergen", 'C', '', 0, "1987 #50 Pick"],
  ]),
  ...team('SEA', '1987-88', [
    ["Olden Polynice", 'C', '', 0, "1987 #8 Pick (CHI, traded to SEA)"],
    ["Derrick McKey", 'SF', '', 0, "1987 #9 Pick"],
  ]),
  ...team('UTA', '1987-88', [
    ["Bart Kofoed", 'SG', '', 0, "1987 #107 Pick"],
  ]),
  ...team('WAS', '1987-88', [
    ["Muggsy Bogues", 'PG', '', 0, "1987 #12 Pick"],
  ]),
];

// ── PLAYERS WHO ARRIVE IN 1988–89 (returning, undrafted, older picks; FA = signed in-season) ───
export const MAGIC_ARRIVALS_1988: Player[] = [
  ...team('ATL', '1988-89', [
    ["Duane Ferrell", 'SF', ''],
  ]),
  ...team('BOS', '1988-89', [
    ["Ron Grandison", 'PF', ''],
    ["Ramón Rivas", 'C', ''],
  ]),
  ...team('CHI', '1988-89', [
    ["Jack Haley", 'PF', ''],
    ["David Wood", 'PF', ''],
  ]),
  ...team('DEN', '1988-89', [
    ["Wayne Engelstad", 'PF', ''],
  ]),
  ...team('FA', '1988-89', [
    ["Michael Anderson", 'PG', ''],
    ["Anthony Bowie", 'SG', ''],
    ["Mark Davis", 'SF', ''],
    ["Corey Gaines", 'SG', ''],
    ["Tom Garrick", 'SG', ''],
    ["Orlando Graham", 'PF', ''],
    ["Bill Jones", 'PF', ''],
    ["Todd Mitchell", 'SF', ''],
    ["Rob Rose", 'SG', ''],
    ["Jim Rowinski", 'PF', ''],
    ["Barry Sumpter", 'PF', ''],
    ["Anthony Taylor", 'PG', ''],
    ["Kelvin Upshaw", 'SG', ''],
  ]),
  ...team('GSW', '1988-89', [
    ["John Starks", 'SG', ''],
  ]),
  ...team('IND', '1988-89', [
    ["Anthony Frederick", 'SF', ''],
    ["Richard Morton", 'PG', ''],
  ]),
  ...team('LAC', '1988-89', [
    ["Dave Popson", 'PF', ''],
  ]),
  ...team('MIA', '1988-89', [
    ["John Shasky", 'C', ''],
  ]),
  ...team('PHI', '1988-89', [
    ["Scott Brooks", 'PG', ''],
  ]),
  ...team('SAC', '1988-89', [
    ["Randy Allen", 'SG', ''],
    ["Ben Gillery", 'C', ''],
  ]),
  ...team('SEA', '1988-89', [
    ["Mike Champion", 'SF', ''],
    ["Avery Johnson", 'PG', ''],
  ]),
  ...team('UTA', '1988-89', [
    ["Jim Les", 'PG', ''],
    ["José Ortiz", 'PF', ''],
  ]),
  ...team('WAS', '1988-89', [
    ["Dominic Pressley", 'PG', ''],
  ]),
];

// ── 1988 DRAFT CLASS (listed with the team they played for in 1988–89) ───
export const MAGIC_DRAFTEES_1988: Player[] = [
  ...team('BOS', '1988-89', [
    ["Brian Shaw", 'SG', '', 0, "1988 #24 Pick"],
  ]),
  ...team('CHA', '1988-89', [
    ["Rex Chapman", 'SG', '', 0, "1988 #8 Pick"],
    ["Tom Tolbert", 'SF', '', 0, "1988 #34 Pick"],
  ]),
  ...team('CHI', '1988-89', [
    ["Will Perdue", 'C', '', 0, "1988 #11 Pick"],
  ]),
  ...team('CLE', '1988-89', [
    ["Randolph Keys", 'SF', '', 0, "1988 #22 Pick"],
  ]),
  ...team('DAL', '1988-89', [
    ["Morlon Wiley", 'PG', '', 0, "1988 #46 Pick"],
  ]),
  ...team('DEN', '1988-89', [
    ["Jerome Lane", 'PF', '', 0, "1988 #23 Pick"],
  ]),
  ...team('DET', '1988-89', [
    ["Fennis Dembo", 'SF', '', 0, "1988 #30 Pick"],
    ["Micheal Williams", 'PG', '', 0, "1988 #48 Pick"],
  ]),
  ...team('GSW', '1988-89', [
    ["Mitch Richmond", 'SG', '', 0, "1988 #5 Pick"],
  ]),
  ...team('HOU', '1988-89', [
    ["Derrick Chievous", 'SF', '', 0, "1988 #16 Pick"],
  ]),
  ...team('IND', '1988-89', [
    ["Rik Smits", 'C', '', 0, "1988 #2 Pick"],
    ["Everette Stephens", 'PG', '', 0, "1988 #31 Pick (PHI, traded to IND)"],
  ]),
  ...team('LAC', '1988-89', [
    ["Danny Manning", 'PF', '', 0, "1988 #1 Pick"],
    ["Charles Smith", 'PF', '', 0, "1988 #3 Pick (PHI, traded to LAC)"],
    ["Gary Grant", 'PG', '', 0, "1988 #15 Pick (SEA, traded to LAC)"],
    ["Rob Lock", 'PF', '', 0, "1988 #51 Pick"],
  ]),
  ...team('LAL', '1988-89', [
    ["David Rivers", 'PG', '', 0, "1988 #25 Pick"],
  ]),
  ...team('MIA', '1988-89', [
    ["Rony Seikaly", 'C', '', 0, "1988 #9 Pick"],
    ["Kevin Edwards", 'SG', '', 0, "1988 #20 Pick"],
    ["Grant Long", 'PF', '', 0, "1988 #33 Pick"],
    ["Sylvester Gray", 'SF', '', 0, "1988 #35 Pick"],
  ]),
  ...team('MIL', '1988-89', [
    ["Jeff Grayer", 'SG', '', 0, "1988 #13 Pick"],
    ["Tito Horford", 'C', '', 0, "1988 #39 Pick"],
  ]),
  ...team('NJN', '1988-89', [
    ["Chris Morris", 'SF', '', 0, "1988 #4 Pick"],
    ["Charles Shackleford", 'C', '', 0, "1988 #32 Pick"],
  ]),
  ...team('NYK', '1988-89', [
    ["Rod Strickland", 'PG', '', 0, "1988 #19 Pick"],
    ["Greg Butler", 'C', '', 0, "1988 #37 Pick"],
  ]),
  ...team('PHI', '1988-89', [
    ["Hersey Hawkins", 'SG', '', 0, "1988 #6 Pick (LAC, traded to PHI)"],
  ]),
  ...team('PHX', '1988-89', [
    ["Tim Perry", 'C', '', 0, "1988 #7 Pick"],
    ["Dan Majerle", 'SG', '', 0, "1988 #14 Pick"],
    ["Andrew Lang", 'C', '', 0, "1988 #28 Pick"],
    ["Steve Kerr", 'PG', '', 0, "1988 #50 Pick"],
  ]),
  ...team('POR', '1988-89', [
    ["Mark Bryant", 'PF', '', 0, "1988 #21 Pick"],
    ["Rolando Ferreira", 'C', '', 0, "1988 #26 Pick"],
    ["Craig Neal", 'PG', '', 0, "1988 #71 Pick"],
  ]),
  ...team('SAC', '1988-89', [
    ["Ricky Berry", 'SG', '', 0, "1988 #18 Pick"],
    ["Vinny Del Negro", 'SG', '', 0, "1988 #29 Pick"],
  ]),
  ...team('SAS', '1988-89', [
    ["Willie Anderson", 'SF', '', 0, "1988 #10 Pick"],
    ["Shelton Jones", 'SF', '', 0, "1988 #27 Pick"],
    ["Keith Smart", 'PG', '', 0, "1988 #41 Pick (GSW, traded to SAS)"],
    ["Vernon Maxwell", 'SG', '', 0, "1988 #47 Pick (DEN, traded to SAS)"],
  ]),
  ...team('UTA', '1988-89', [
    ["Eric Leckner", 'C', '', 0, "1988 #17 Pick"],
  ]),
  ...team('WAS', '1988-89', [
    ["Harvey Grant", 'PF', '', 0, "1988 #12 Pick"],
    ["Ledell Eackles", 'SG', '', 0, "1988 #36 Pick"],
  ]),
];

// ── PLAYERS WHO ARRIVE IN 1989–90 (returning, undrafted, older picks; FA = signed in-season) ───
export const MAGIC_ARRIVALS_1989: Player[] = [
  ...team('ATL', '1989-90', [
    ["Alexander Volkov", 'C', ''],
  ]),
  ...team('BOS', '1989-90', [
    ["Charles Smith", 'PG', '', 0, "(not the Clippers forward)", 'charles-smith-guard'],
  ]),
  ...team('CHA', '1989-90', [
    ["Terry Dozier", 'SF', ''],
  ]),
  ...team('CLE', '1989-90', [
    ["Winston Bennett", 'SF', ''],
    ["Gary Voce", 'PF', ''],
  ]),
  ...team('DAL', '1989-90', [
    ["Bob McCann", 'SF', ''],
  ]),
  ...team('DET', '1989-90', [
    ["Stan Kimbrough", 'PG', ''],
  ]),
  ...team('FA', '1989-90', [
    ["Nate Johnston", 'SF', ''],
    ["Clifford Lett", 'PG', ''],
    ["Dexter Shouse", 'PG', ''],
    ["Mike Williams", 'PF', ''],
  ]),
  ...team('GSW', '1989-90', [
    ["Šarūnas Marčiulionis", 'SG', ''],
    ["Leonard Taylor", 'PF', ''],
  ]),
  ...team('HOU', '1989-90', [
    ["Adrian Caldwell", 'PF', ''],
    ["Byron Dinkins", 'PG', ''],
  ]),
  ...team('LAC', '1989-90', [
    ["Torgeir Bryn", 'C', ''],
    ["Carlton McKinney", 'SG', ''],
  ]),
  ...team('LAL', '1989-90', [
    ["Steve Bucknall", 'SG', ''],
    ["Mike Higgins", 'SF', ''],
    ["Mel McCants", 'SF', ''],
  ]),
  ...team('MIA', '1989-90', [
    ["Terry Davis", 'PF', ''],
  ]),
  ...team('MIN', '1989-90', [
    ["Sam Mitchell", 'PF', ''],
    ["Donald Royal", 'SF', ''],
  ]),
  ...team('NJN', '1989-90', [
    ["Derrick Gervin", 'PF', ''],
    ["Jaren Jackson", 'SG', ''],
    ["Anthony Mason", 'PF', ''],
    ["Jay Taylor", 'SG', ''],
  ]),
  ...team('PHI', '1989-90', [
    ["Lanard Copeland", 'SG', ''],
  ]),
  ...team('PHX', '1989-90', [
    ["Tim Legler", 'SG', ''],
  ]),
  ...team('POR', '1989-90', [
    ["Dražen Petrović", 'SG', ''],
  ]),
  ...team('SAC', '1989-90', [
    ["Henry Turner", 'PF', ''],
  ]),
  ...team('SAS', '1989-90', [
    ["Jeff Lebo", 'SG', ''],
    ["Žarko Paspalj", 'SF', ''],
    ["David Robinson", 'C', ''],
  ]),
  ...team('SEA', '1989-90', [
    ["Scott Meents", 'PF', ''],
  ]),
  ...team('UTA', '1989-90', [
    ["Raymond Brown", 'PF', ''],
    ["Eric Johnson", 'PG', ''],
    ["Delaney Rudd", 'PG', ''],
  ]),
];

// ── 1989 DRAFT CLASS (listed with the team they played for in 1989–90) ───
export const MAGIC_DRAFTEES_1989: Player[] = [
  ...team('ATL', '1989-90', [
    ["Roy Marble", 'SG', '', 0, "1989 #23 Pick"],
    ["Haywoode Workman", 'PG', '', 0, "1989 #49 Pick"],
  ]),
  ...team('BOS', '1989-90', [
    ["Michael Smith", 'PF', '', 0, "1989 #13 Pick"],
  ]),
  ...team('CHA', '1989-90', [
    ["J.R. Reid", 'C', '', 0, "1989 #5 Pick"],
  ]),
  ...team('CHI', '1989-90', [
    ["Stacey King", 'PF', '', 0, "1989 #6 Pick"],
    ["B.J. Armstrong", 'PG', '', 0, "1989 #18 Pick"],
    ["Jeff Sanders", 'PF', '', 0, "1989 #20 Pick"],
  ]),
  ...team('CLE', '1989-90', [
    ["John Morton", 'SG', '', 0, "1989 #25 Pick"],
    ["Chucky Brown", 'SF', '', 0, "1989 #43 Pick"],
  ]),
  ...team('DAL', '1989-90', [
    ["Randy White", 'PF', '', 0, "1989 #8 Pick"],
  ]),
  ...team('DEN', '1989-90', [
    ["Todd Lichti", 'SG', '', 0, "1989 #15 Pick"],
  ]),
  ...team('GSW', '1989-90', [
    ["Tim Hardaway", 'PG', '', 0, "1989 #14 Pick"],
  ]),
  ...team('IND', '1989-90', [
    ["George McCloud", 'SF', '', 0, "1989 #7 Pick"],
    ["Dyron Nix", 'SF', '', 0, "1989 #29 Pick (CHA, traded to IND)"],
  ]),
  ...team('LAC', '1989-90', [
    ["Jeff Martin", 'SG', '', 0, "1989 #31 Pick"],
    ["Jay Edwards", 'SG', '', 0, "1989 #33 Pick"],
  ]),
  ...team('LAL', '1989-90', [
    ["Vlade Divac", 'C', '', 0, "1989 #26 Pick"],
  ]),
  ...team('MIA', '1989-90', [
    ["Glen Rice", 'SF', '', 0, "1989 #4 Pick"],
    ["Sherman Douglas", 'PG', '', 0, "1989 #28 Pick"],
    ["Scott Haffner", 'PG', '', 0, "1989 #45 Pick"],
  ]),
  ...team('MIL', '1989-90', [
    ["Frank Kornet", 'PF', '', 0, "1989 #30 Pick"],
  ]),
  ...team('MIN', '1989-90', [
    ["Pooh Richardson", 'PG', '', 0, "1989 #10 Pick"],
    ["Gary Leonard", 'C', '', 0, "1989 #34 Pick"],
    ["Doug West", 'SG', '', 0, "1989 #38 Pick"],
  ]),
  ...team('NJN', '1989-90', [
    ["Mookie Blaylock", 'PG', '', 0, "1989 #12 Pick"],
    ["Stanley Brundy", 'SF', '', 0, "1989 #32 Pick"],
  ]),
  ...team('NYK', '1989-90', [
    ["Brian Quinnett", 'SG', '', 0, "1989 #50 Pick"],
  ]),
  ...team('ORL', '1989-90', [
    ["Nick Anderson", 'SG', '', 0, "1989 #11 Pick"],
    ["Michael Ansley", 'SF', '', 0, "1989 #37 Pick"],
  ]),
  ...team('PHI', '1989-90', [
    ["Kenny Payne", 'SF', '', 0, "1989 #19 Pick"],
  ]),
  ...team('PHX', '1989-90', [
    ["Kenny Battle", 'SG', '', 0, "1989 #27 Pick (DET, traded to PHX)"],
    ["Mike Morrison", 'SG', '', 0, "1989 #51 Pick"],
    ["Greg Grant", 'PG', '', 0, "1989 #52 Pick"],
  ]),
  ...team('POR', '1989-90', [
    ["Byron Irvin", 'SG', '', 0, "1989 #22 Pick"],
    ["Clifford Robinson", 'PF', '', 0, "1989 #36 Pick"],
  ]),
  ...team('SAC', '1989-90', [
    ["Pervis Ellison", 'C', '', 0, "1989 #1 Pick"],
  ]),
  ...team('SAS', '1989-90', [
    ["Sean Elliott", 'SF', '', 0, "1989 #3 Pick"],
  ]),
  ...team('SEA', '1989-90', [
    ["Dana Barros", 'PG', '', 0, "1989 #16 Pick"],
    ["Shawn Kemp", 'PF', '', 0, "1989 #17 Pick"],
  ]),
  ...team('UTA', '1989-90', [
    ["Blue Edwards", 'SF', '', 0, "1989 #21 Pick"],
  ]),
  ...team('WAS', '1989-90', [
    ["Tom Hammonds", 'PF', '', 0, "1989 #9 Pick"],
    ["Ed Horton", 'PF', '', 0, "1989 #39 Pick"],
    ["Doug Roth", 'C', '', 0, "1989 #41 Pick"],
  ]),
];

// ── PLAYERS WHO ARRIVE IN 1990–91 (returning, undrafted, older picks; FA = signed in-season) ───
export const MAGIC_ARRIVALS_1990: Player[] = [
  ...team('ATL', '1990-91', [
    ["Howard Wright", 'PF', ''],
  ]),
  ...team('BOS', '1990-91', [
    ["Stojko Vranković", 'C', ''],
    ["A.J. Wynder", 'PG', ''],
  ]),
  ...team('CHI', '1990-91', [
    ["Scott Williams", 'PF', ''],
  ]),
  ...team('CLE', '1990-91', [
    ["Danny Ferry", 'PF', ''],
    ["Henry James", 'PF', ''],
    ["Gerald Paddio", 'SF', ''],
  ]),
  ...team('DAL', '1990-91', [
    ["Jim Grandholm", 'PF', ''],
  ]),
  ...team('DEN', '1990-91', [
    ["Anthony Cook", 'PF', ''],
  ]),
  ...team('FA', '1990-91', [
    ["Mario Elie", 'SG', ''],
    ["Dan Godfread", 'C', ''],
    ["Tony Harris", 'SG', ''],
    ["Dan O'Sullivan", 'C', ''],
  ]),
  ...team('GSW', '1990-91', [
    ["Larry Robinson", 'SG', ''],
  ]),
  ...team('HOU', '1990-91', [
    ["Matt Bullard", 'PF', ''],
    ["Kennard Winchester", 'SF', ''],
  ]),
  ...team('LAC', '1990-91', [
    ["Cedric Ball", 'PF', ''],
  ]),
  ...team('LAL', '1990-91', [
    ["Irving Thomas", 'PF', ''],
  ]),
  ...team('MIA', '1990-91', [
    ["Keith Askins", 'SF', ''],
    ["Alan Ogg", 'C', ''],
  ]),
  ...team('MIN', '1990-91', [
    ["Richard Coffey", 'SF', ''],
  ]),
  ...team('NJN', '1990-91', [
    ["Kurk Lee", 'PG', ''],
  ]),
  ...team('PHX', '1990-91', [
    ["Ian Lockhart", 'SF', ''],
  ]),
  ...team('SAC', '1990-91', [
    ["Rick Calloway", 'SG', ''],
    ["Tony Dawson", 'SF', ''],
  ]),
  ...team('UTA', '1990-91', [
    ["Chris Munk", 'PF', ''],
    ["Andy Toolson", 'SF', ''],
  ]),
];

// ── 1990 DRAFT CLASS (listed with the team they played for in 1990–91) ───
export const MAGIC_DRAFTEES_1990: Player[] = [
  ...team('ATL', '1990-91', [
    ["Rumeal Robinson", 'PG', '', 0, "1990 #10 Pick"],
    ["Trevor Wilson", 'PF', '', 0, "1990 #36 Pick"],
  ]),
  ...team('BOS', '1990-91', [
    ["Dee Brown", 'PG', '', 0, "1990 #19 Pick"],
  ]),
  ...team('CHA', '1990-91', [
    ["Kendall Gill", 'SG', '', 0, "1990 #5 Pick"],
    ["Steve Scheffler", 'C', '', 0, "1990 #39 Pick"],
  ]),
  ...team('CLE', '1990-91', [
    ["Miloš Babić", 'PF', '', 0, "1990 #50 Pick (PHX, traded to CLE)"],
  ]),
  ...team('DEN', '1990-91', [
    ["Mahmoud Abdul-Rauf", 'PG', '', 0, "1990 #3 Pick"],
    ["Terry Mills", 'PF', '', 0, "1990 #16 Pick (MIL, traded to DEN)"],
    ["Marcus Liberty", 'SF', '', 0, "1990 #42 Pick"],
  ]),
  ...team('DET', '1990-91', [
    ["Lance Blanks", 'SG', '', 0, "1990 #26 Pick"],
  ]),
  ...team('GSW', '1990-91', [
    ["Tyrone Hill", 'PF', '', 0, "1990 #11 Pick"],
    ["Les Jepsen", 'C', '', 0, "1990 #28 Pick"],
    ["Kevin Pritchard", 'PG', '', 0, "1990 #34 Pick"],
  ]),
  ...team('HOU', '1990-91', [
    ["Dave Jamerson", 'SG', '', 0, "1990 #15 Pick (MIA, traded to HOU)"],
  ]),
  ...team('IND', '1990-91', [
    ["Kenny Williams", 'PF', '', 0, "1990 #46 Pick"],
  ]),
  ...team('LAC', '1990-91', [
    ["Bo Kimble", 'SG', '', 0, "1990 #8 Pick"],
    ["Loy Vaught", 'PF', '', 0, "1990 #13 Pick"],
  ]),
  ...team('LAL', '1990-91', [
    ["Elden Campbell", 'PF', '', 0, "1990 #27 Pick"],
    ["Tony Smith", 'SG', '', 0, "1990 #51 Pick"],
  ]),
  ...team('MIA', '1990-91', [
    ["Willie Burton", 'SF', '', 0, "1990 #9 Pick"],
    ["Alec Kessler", 'C', '', 0, "1990 #12 Pick (HOU, traded to MIA)"],
    ["Bimbo Coles", 'PG', '', 0, "1990 #40 Pick (SAC, traded to MIA)"],
  ]),
  ...team('MIL', '1990-91', [
    ["Steve Henson", 'PG', '', 0, "1990 #44 Pick"],
  ]),
  ...team('MIN', '1990-91', [
    ["Felton Spencer", 'C', '', 0, "1990 #6 Pick"],
    ["Gerald Glass", 'SF', '', 0, "1990 #20 Pick"],
  ]),
  ...team('NJN', '1990-91', [
    ["Derrick Coleman", 'PF', '', 0, "1990 #1 Pick"],
    ["Tate George", 'PG', '', 0, "1990 #22 Pick"],
    ["Jud Buechler", 'SF', '', 0, "1990 #38 Pick (SEA, traded to NJN)"],
  ]),
  ...team('NYK', '1990-91', [
    ["Jerrod Mustaf", 'PF', '', 0, "1990 #17 Pick"],
  ]),
  ...team('ORL', '1990-91', [
    ["Dennis Scott", 'SG', '', 0, "1990 #4 Pick"],
  ]),
  ...team('PHI', '1990-91', [
    ["Jayson Williams", 'PF', '', 0, "1990 #21 Pick (PHX, traded to PHI)"],
    ["Brian Oliver", 'SG', '', 0, "1990 #32 Pick"],
  ]),
  ...team('PHX', '1990-91', [
    ["Negele Knight", 'PG', '', 0, "1990 #31 Pick"],
    ["Cedric Ceballos", 'SF', '', 0, "1990 #48 Pick"],
  ]),
  ...team('POR', '1990-91', [
    ["Alaa Abdelnaby", 'PF', '', 0, "1990 #25 Pick"],
  ]),
  ...team('SAC', '1990-91', [
    ["Lionel Simmons", 'SF', '', 0, "1990 #7 Pick"],
    ["Travis Mays", 'PG', '', 0, "1990 #14 Pick"],
    ["Duane Causwell", 'C', '', 0, "1990 #18 Pick"],
    ["Anthony Bonner", 'PF', '', 0, "1990 #23 Pick"],
  ]),
  ...team('SAS', '1990-91', [
    ["Dwayne Schintzius", 'C', '', 0, "1990 #24 Pick"],
    ["Tony Massenburg", 'PF', '', 0, "1990 #43 Pick"],
    ["Sean Higgins", 'SF', '', 0, "1990 #54 Pick"],
  ]),
  ...team('SEA', '1990-91', [
    ["Gary Payton", 'PG', '', 0, "1990 #2 Pick"],
  ]),
  ...team('UTA', '1990-91', [
    ["Walter Palmer", 'C', '', 0, "1990 #33 Pick"],
  ]),
  ...team('WAS', '1990-91', [
    ["Greg Foster", 'PF', '', 0, "1990 #35 Pick"],
    ["A.J. English", 'SG', '', 0, "1990 #37 Pick"],
  ]),
];

export const MAGIC_PLAYERS_DATABASE: Player[] = [...MAGIC_PLAYERS, ...MAGIC_ARRIVALS_1984, ...MAGIC_DRAFTEES_1984, ...MAGIC_ARRIVALS_1985, ...MAGIC_DRAFTEES_1985, ...MAGIC_ARRIVALS_1986, ...MAGIC_DRAFTEES_1986, ...MAGIC_ARRIVALS_1987, ...MAGIC_DRAFTEES_1987, ...MAGIC_ARRIVALS_1988, ...MAGIC_DRAFTEES_1988, ...MAGIC_ARRIVALS_1989, ...MAGIC_DRAFTEES_1989, ...MAGIC_ARRIVALS_1990, ...MAGIC_DRAFTEES_1990];

export const MAGIC_PLAYER_MAP: Record<string, Player> = Object.fromEntries(
  MAGIC_PLAYERS_DATABASE.map((p) => [p.id, p])
);
