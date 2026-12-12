import { Player, SeasonId } from '../../types/nba';

/**
 * NBA 2K Kobe Era — Opening Night rosters (Oct 29, 2002) for all 29 teams (plus the free agents
 * who signed during 2002–03), the players who arrive in 2003–04 (2003 draft class and players
 * returning to the NBA) and the later draft classes. Source: Basketball-Reference season totals
 * and transaction logs. Players who changed teams later are listed with their Opening Night 2002
 * team; trade and signing cards move them. One jersey per player (the one worn in most of the era).
 */

type Row = [name: string, pos: Player['pos'], jersey: string, starter?: 1 | 0, role?: string];

export const slugify = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function team(teamId: string, entrySeason: SeasonId, rows: Row[]): Player[] {
  return rows.map(([name, pos, jersey, starter, role]) => ({
    id: slugify(name),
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

export const KOBE_PLAYERS: Player[] = [
  ...team('BOS', '2002-03', [
    ["Tony Delk", 'SG', '7', S, "Starting Shooting Guard"],
    ["Paul Pierce", 'SF', '34', S, "All-Star Franchise Forward"],
    ["Eric Williams", 'SF', '55', S, "Starting Small Forward"],
    ["Antoine Walker", 'PF', '8', S, "All-Star Forward"],
    ["Tony Battie", 'C', '4', S, "Starting Center"],
    ["Walter McCarty", 'PF', '0'],
    ["Vin Baker", 'PF', '42'],
    ["Kedrick Brown", 'SF', '5'],
  ]),
  ...team('MIA', '2002-03', [
    ["Travis Best", 'PG', '3', S, "Starting Point Guard"],
    ["Eddie Jones", 'SG', '6', S, "Starting Shooting Guard"],
    ["Caron Butler", 'SF', '4', S, "2002 #10 Pick (Rookie)"],
    ["Malik Allen", 'PF', '35', S, "Starting Power Forward"],
    ["Brian Grant", 'C', '44', S, "Starting Center"],
    ["Mike James", 'PG', '13'],
    ["Vladimir Stepania", 'C', '11'],
    ["Rasual Butler", 'SF', '45'],
    ["Eddie House", 'SG', '5'],
    ["LaPhonso Ellis", 'PF', '', 0, "Veteran Forward (Final Season)"],
    ["Alonzo Mourning", 'C', '33', 0, "All-Star Center (Kidney Condition, Out for Season)"],
  ]),
  ...team('NJN', '2002-03', [
    ["Jason Kidd", 'PG', '5', S, "All-Star Point Guard"],
    ["Kerry Kittles", 'SG', '30', S, "Starting Shooting Guard"],
    ["Richard Jefferson", 'SF', '24', S, "Starting Small Forward"],
    ["Kenyon Martin", 'PF', '6', S, "Starting Power Forward"],
    ["Jason Collins", 'C', '35', S, "Starting Center"],
    ["Lucious Harris", 'SG', '12'],
    ["Aaron Williams", 'C', '34'],
    ["Rodney Rogers", 'PF', '54'],
    ["Anthony Johnson", 'PG', '8'],
    ["Brian Scalabrine", 'PF', '21'],
    ["Dikembe Mutombo", 'C', '55', 0, "Veteran Starting Center"],
    ["Tamar Slay", 'SG', '8'],
  ]),
  ...team('NYK', '2002-03', [
    ["Howard Eisley", 'PG', '4', S, "Starting Point Guard"],
    ["Allan Houston", 'SG', '20', S, "Franchise Shooting Guard"],
    ["Latrell Sprewell", 'SF', '8', S, "Starting Small Forward"],
    ["Kurt Thomas", 'PF', '40', S, "Starting Power Forward"],
    ["Othella Harrington", 'PF', '32', S, "Starting Power Forward"],
    ["Clarence Weatherspoon", 'PF', '35'],
    ["Shandon Anderson", 'SG', '49'],
    ["Charlie Ward", 'PG', '21'],
    ["Michael Doleac", 'C', '51'],
    ["Frank Williams", 'PG', '30'],
    ["Antonio McDyess", 'PF', '34', 0, "All-Star Forward (Knee Injury, Out for Season)"],
  ]),
  ...team('ORL', '2002-03', [
    ["Jacque Vaughn", 'PG', '11', S, "Starting Point Guard"],
    ["Tracy McGrady", 'SG', '1', S, "All-Star Superstar"],
    ["Mike Miller", 'SF', '33', S, "Starting Small Forward"],
    ["Grant Hill", 'SF', '33', S, "All-Star Forward (Ankle Injuries)"],
    ["Shawn Kemp", 'C', '40', S, "Veteran Big (Final Season)"],
    ["Darrell Armstrong", 'PG', '3'],
    ["Andrew DeClercq", 'C', '55'],
    ["Steven Hunter", 'C', '34'],
    ["Horace Grant", 'PF', '54', 0, "Veteran Big"],
  ]),
  ...team('PHI', '2002-03', [
    ["Eric Snow", 'PG', '20', S, "Starting Point Guard"],
    ["Allen Iverson", 'SG', '3', S, "Former MVP Superstar"],
    ["Keith Van Horn", 'SF', '2', S, "Starting Small Forward"],
    ["Aaron McKie", 'SF', '8', S, "Starting Small Forward"],
    ["Derrick Coleman", 'C', '44', S, "Veteran Starting Big"],
    ["Greg Buckner", 'SG', '21'],
    ["Brian Skinner", 'C', '54'],
    ["Todd MacCulloch", 'C', '', 0, "Starting Center (Final Season)"],
    ["John Salmons", 'SG', '7'],
    ["Samuel Dalembert", 'C', '1', 0, "(Knee Injury, Out for Season)"],
  ]),
  ...team('WAS', '2002-03', [
    ["Larry Hughes", 'SG', '20', S, "Starting Shooting Guard"],
    ["Jerry Stackhouse", 'SF', '42', S, "All-Star Wing"],
    ["Michael Jordan", 'SF', '23', S, "Final Season · Six-Time Champion"],
    ["Christian Laettner", 'PF', '44', S, "Starting Power Forward"],
    ["Brendan Haywood", 'C', '33', S, "Starting Center"],
    ["Tyronn Lue", 'PG', '10'],
    ["Kwame Brown", 'PF', '5'],
    ["Bryon Russell", 'SF', '9'],
    ["Juan Dixon", 'SG', '3'],
    ["Etan Thomas", 'C', '36'],
    ["Jared Jeffries", 'PF', '1'],
    ["Jahidi White", 'C', '55'],
    ["Brian Cardinal", 'PF', '35'],
  ]),
  ...team('ATL', '2002-03', [
    ["Jason Terry", 'PG', '31', S, "Starting Point Guard"],
    ["Glenn Robinson", 'SF', '31', S, "Starting Small Forward"],
    ["Ira Newble", 'SF', '14', S, "Starting Small Forward"],
    ["Shareef Abdur-Rahim", 'PF', '3', S, "Franchise Power Forward"],
    ["Theo Ratliff", 'C', '42', S, "Shot-Blocking Center"],
    ["Dion Glover", 'SG', '5'],
    ["Alan Henderson", 'PF', '44'],
    ["Darvin Ham", 'SF', '8'],
    ["Dan Dickau", 'PG', '12'],
    ["Nazr Mohammed", 'C', '2'],
    ["Amal McCaskill", 'C', '00'],
    ["Chris Crawford", 'PF', '4'],
  ]),
  ...team('CHI', '2002-03', [
    ["Jay Williams", 'PG', '22', S, "2002 #2 Pick (Rookie)"],
    ["Trenton Hassell", 'SG', '23', S, "Defensive Wing"],
    ["Jalen Rose", 'SF', '5', S, "Leading Scorer"],
    ["Tyson Chandler", 'PF', '3', S, "Starting Power Forward"],
    ["Donyell Marshall", 'PF', '42', S, "Starting Power Forward"],
    ["Jamal Crawford", 'SG', '1'],
    ["Eddy Curry", 'C', '2'],
    ["Eddie Robinson", 'SF', '32'],
    ["Corie Blount", 'PF', '43'],
    ["Marcus Fizer", 'PF', '21'],
    ["Fred Hoiberg", 'SG', '32'],
    ["Lonny Baxter", 'PF', '35'],
  ]),
  ...team('CLE', '2002-03', [
    ["Milt Palacio", 'PG', '10', S, "Starting Point Guard"],
    ["Ricky Davis", 'SG', '31', S, "Starting Shooting Guard"],
    ["Darius Miles", 'SF', '21', S, "Starting Small Forward"],
    ["Carlos Boozer", 'PF', '1', S, "2002 2nd-Round Rookie"],
    ["Zydrunas Ilgauskas", 'C', '11', S, "All-Star Center"],
    ["Jumaine Jones", 'SF', '20'],
    ["Dajuan Wagner", 'SG', '2'],
    ["DeSagana Diop", 'C', '52'],
    ["Chris Mihm", 'C', '4'],
    ["Michael Stewart", 'C', '13'],
  ]),
  ...team('DET', '2002-03', [
    ["Chauncey Billups", 'PG', '1', S, "Starting Point Guard"],
    ["Richard Hamilton", 'SG', '32', S, "Leading Scorer"],
    ["Michael Curry", 'SF', '12', S, "Starting Small Forward"],
    ["Clifford Robinson", 'PF', '3', S, "Veteran Starting Forward"],
    ["Ben Wallace", 'C', '3', S, "Defensive Player of the Year"],
    ["Corliss Williamson", 'PF', '34'],
    ["Jon Barry", 'SG', '20'],
    ["Chucky Atkins", 'PG', '7'],
    ["Mehmet Okur", 'PF', '13'],
    ["Željko Rebrača", 'C', '39'],
    ["Tayshaun Prince", 'SF', '22', 0, "2002 #23 Pick (Rookie)"],
  ]),
  ...team('IND', '2002-03', [
    ["Jamaal Tinsley", 'PG', '11', S, "Starting Point Guard"],
    ["Reggie Miller", 'SG', '31', S, "Hall of Fame Shooter"],
    ["Ron Artest", 'SF', '23', S, "All-Defensive Forward"],
    ["Jermaine O'Neal", 'PF', '7', S, "All-Star Franchise Forward"],
    ["Brad Miller", 'PF', '52', S, "All-Star Big"],
    ["Al Harrington", 'PF', '3'],
    ["Ron Mercer", 'SG', '33'],
    ["Erick Strickland", 'PG', '20'],
    ["Jonathan Bender", 'SF', '24'],
    ["Jeff Foster", 'C', '10'],
    ["Austin Croshere", 'PF', '44'],
    ["Fred Jones", 'SG', '20'],
    ["Primož Brezec", 'C', '27'],
  ]),
  ...team('MIL', '2002-03', [
    ["Sam Cassell", 'PG', '19', S, "All-Star Point Guard"],
    ["Ray Allen", 'SG', '34', S, "All-Star Shooting Guard"],
    ["Tim Thomas", 'SF', '5', S, "Starting Small Forward"],
    ["Anthony Mason", 'C', '14', S, "Veteran Forward (Final Season)"],
    ["Dan Gadzuric", 'C', '50', S, "Starting Center"],
    ["Michael Redd", 'SG', '22', 0, "Sixth Man Scorer"],
    ["Toni Kukoč", 'PF', '7', 0, "Veteran Sixth Man"],
    ["Ervin Johnson", 'C', '40'],
    ["Kevin Ollie", 'PG', '12'],
    ["Joel Przybilla", 'C', '6'],
    ["Ronald Murray", 'SG', '22'],
    ["Jamal Sampson", 'C', '31'],
  ]),
  ...team('NOH', '2002-03', [
    ["Baron Davis", 'PG', '1', S, "All-Star Point Guard"],
    ["David Wesley", 'SG', '4', S, "Starting Shooting Guard"],
    ["Jamal Mashburn", 'SF', '24', S, "All-Star Forward"],
    ["P.J. Brown", 'PF', '42', S, "Starting Power Forward"],
    ["Jamaal Magloire", 'C', '21', S, "Starting Center"],
    ["George Lynch", 'SF', '9'],
    ["Stacey Augmon", 'SF', '2'],
    ["Robert Traylor", 'C', '34'],
    ["Elden Campbell", 'C', '41'],
    ["Jérôme Moïso", 'PF', '6'],
  ]),
  ...team('TOR', '2002-03', [
    ["Alvin Williams", 'PG', '20', S, "Starting Point Guard"],
    ["Vince Carter", 'SG', '15', S, "All-Star Franchise Wing"],
    ["Morris Peterson", 'SF', '24', S, "Starting Small Forward"],
    ["Jerome Williams", 'PF', '13', S, "Starting Power Forward"],
    ["Antonio Davis", 'C', '33', S, "Veteran Starting Center"],
    ["Voshon Lenard", 'SG', '1'],
    ["Lindsey Hunter", 'SG', '10'],
    ["Chris Jefferies", 'SG', '32'],
    ["Lamond Murray", 'SF', '21', 0, "(Foot Injury, Out for Season)"],
  ]),
  ...team('DAL', '2002-03', [
    ["Steve Nash", 'PG', '13', S, "All-Star Point Guard"],
    ["Michael Finley", 'SG', '4', S, "Starting Shooting Guard"],
    ["Adrian Griffin", 'SG', '7', S, "Starting Shooting Guard"],
    ["Dirk Nowitzki", 'C', '41', S, "All-Star Franchise Big"],
    ["Raef LaFrentz", 'C', '45', S, "Starting Center"],
    ["Nick Van Exel", 'PG', '37'],
    ["Shawn Bradley", 'C', '44'],
    ["Raja Bell", 'SG', '19'],
    ["Walt Williams", 'SF', '42', 0, "Veteran Forward (Final Season)"],
    ["Eduardo Nájera", 'SF', '14'],
    ["Avery Johnson", 'PG', '6', 0, "Veteran Point Guard"],
  ]),
  ...team('DEN', '2002-03', [
    ["James Posey", 'SG', '41', S, "Starting Shooting Guard"],
    ["Juwan Howard", 'PF', '5', S, "Starting Power Forward"],
    ["Nenê", 'PF', '31', S, "2002 #7 Pick (Rookie)"],
    ["Ryan Bowen", 'PF', '32', S, "Starting Power Forward"],
    ["Mark Blount", 'C', '30', S, "Starting Center"],
    ["Rodney White", 'SF', '5'],
    ["Nikoloz Tskitishvili", 'PF', '22'],
    ["Chris Andersen", 'PF', '12'],
    ["Chris Whitney", 'PG', '12'],
    ["Marcus Camby", 'C', '23'],
    ["Jeff Trepagnier", 'SG', '4'],
  ]),
  ...team('HOU', '2002-03', [
    ["Steve Francis", 'PG', '3', S, "All-Star Point Guard"],
    ["Cuttino Mobley", 'SG', '5', S, "Starting Shooting Guard"],
    ["Glen Rice", 'SF', '41', S, "Veteran Shooter"],
    ["Kenny Thomas", 'PF', '9', S, "Starting Power Forward"],
    ["Yao Ming", 'C', '11', S, "2002 #1 Overall Pick (Rookie)"],
    ["Maurice Taylor", 'PF', '2'],
    ["Moochie Norris", 'PG', '12'],
    ["Kelvin Cato", 'PF', '13'],
    ["Jason Collier", 'C', '40'],
    ["Boštjan Nachbar", 'SF', '9'],
  ]),
  ...team('MEM', '2002-03', [
    ["Jason Williams", 'PG', '2', S, "Starting Point Guard"],
    ["Wesley Person", 'SG', '1', S, "Starting Shooting Guard"],
    ["Shane Battier", 'SF', '31', S, "Starting Small Forward"],
    ["Pau Gasol", 'PF', '16', S, "Franchise Forward"],
    ["Lorenzen Wright", 'C', '42', S, "Starting Center"],
    ["Stromile Swift", 'PF', '4'],
    ["Earl Watson", 'PG', '25'],
    ["Drew Gooden", 'PF', '0', 0, "2002 #4 Pick (Rookie)"],
    ["Gordan Giriček", 'SF', '7'],
    ["Cezary Trybański", 'C', '15'],
  ]),
  ...team('MIN', '2002-03', [
    ["Troy Hudson", 'PG', '16', S, "Starting Point Guard"],
    ["Anthony Peeler", 'SG', '8', S, "Starting Shooting Guard"],
    ["Wally Szczerbiak", 'SF', '10', S, "Starting Small Forward"],
    ["Kevin Garnett", 'PF', '21', S, "All-Star Franchise Forward"],
    ["Rasho Nesterović", 'C', '8', S, "Starting Center"],
    ["Kendall Gill", 'SG', '13'],
    ["Gary Trent", 'PF', '20'],
    ["Joe Smith", 'PF', '8'],
    ["Marc Jackson", 'PF', '25'],
    ["Rod Strickland", 'PG', '31', 0, "Veteran Backup Point Guard"],
    ["Loren Woods", 'C', '1'],
  ]),
  ...team('SAS', '2002-03', [
    ["Tony Parker", 'PG', '9', S, "Starting Point Guard"],
    ["Bruce Bowen", 'SF', '12', S, "Defensive Stopper"],
    ["Stephen Jackson", 'SF', '1', S, "Starting Small Forward"],
    ["Tim Duncan", 'PF', '21', S, "Reigning MVP Franchise Big"],
    ["David Robinson", 'C', '50', S, "Hall of Fame Center (Final Season)"],
    ["Malik Rose", 'PF', '31'],
    ["Manu Ginóbili", 'SG', '20', 0, "Rookie From Italy (1999 2nd-Round Pick)"],
    ["Steve Smith", 'SG', '8', 0, "Veteran Shooter"],
    ["Steve Kerr", 'PG', '25', 0, "Veteran Shooter (Final Season)"],
    ["Kevin Willis", 'C', '42'],
    ["Speedy Claxton", 'PG', '10'],
  ]),
  ...team('UTA', '2002-03', [
    ["John Stockton", 'PG', '12', S, "Hall of Fame Point Guard (Final Season)"],
    ["Calbert Cheaney", 'SF', '40', S, "Starting Small Forward"],
    ["Matt Harpring", 'SF', '15', S, "Starting Small Forward"],
    ["Karl Malone", 'PF', '11', S, "Hall of Fame Power Forward"],
    ["Greg Ostertag", 'C', '00', S, "Starting Center"],
    ["Andrei Kirilenko", 'PF', '47'],
    ["Scott Padgett", 'PF', '35'],
    ["DeShawn Stevenson", 'SG', '2'],
    ["Jarron Collins", 'C', '31'],
    ["Carlos Arroyo", 'PG', '30'],
    ["Raül López", 'PG', '24', 0, "(Knee Injury, Out for Season)"],
  ]),
  ...team('GSW', '2002-03', [
    ["Gilbert Arenas", 'PG', '0', S, "Most Improved Player"],
    ["Jason Richardson", 'SG', '23', S, "Starting Shooting Guard"],
    ["Antawn Jamison", 'SF', '33', S, "Franchise Forward"],
    ["Troy Murphy", 'PF', '1', S, "Starting Power Forward"],
    ["Erick Dampier", 'C', '25', S, "Starting Center"],
    ["Adonal Foyle", 'C', '31'],
    ["Mike Dunleavy", 'SF', '34', 0, "2002 #3 Pick (Rookie)"],
    ["Bob Sura", 'SG', '5'],
    ["Jiří Welsch", 'SG', '44'],
    ["Danny Fortson", 'C', '21'],
  ]),
  ...team('LAC', '2002-03', [
    ["Andre Miller", 'PG', '24', S, "Starting Point Guard"],
    ["Corey Maggette", 'SF', '50', S, "Leading Scorer"],
    ["Elton Brand", 'PF', '42', S, "All-Star Franchise Forward"],
    ["Lamar Odom", 'PF', '7', S, "Starting Power Forward"],
    ["Michael Olowokandi", 'C', '34', S, "Starting Center"],
    ["Marko Jarić", 'PG', '20'],
    ["Quentin Richardson", 'SG', '3'],
    ["Eric Piatkowski", 'SF', '52'],
    ["Keyon Dooling", 'PG', '1'],
    ["Melvin Ely", 'PF', '2'],
    ["Chris Wilcox", 'PF', '54'],
  ]),
  ...team('LAL', '2002-03', [
    ["Derek Fisher", 'PG', '2', S, "Starting Point Guard"],
    ["Kobe Bryant", 'SG', '8', S, "Era Cover Superstar"],
    ["Rick Fox", 'SF', '17', S, "Starting Small Forward"],
    ["Samaki Walker", 'PF', '52', S, "Starting Power Forward"],
    ["Shaquille O'Neal", 'C', '34', S, "Three-Time Finals MVP"],
    ["Robert Horry", 'PF', '5'],
    ["Devean George", 'SF', '3'],
    ["Brian Shaw", 'PG', '20', 0, "Veteran Guard (Final Season)"],
    ["Kareem Rush", 'SG', '21'],
    ["Mark Madsen", 'PF', '35'],
    ["Stanislav Medvedenko", 'PF', '14'],
  ]),
  ...team('PHX', '2002-03', [
    ["Stephon Marbury", 'PG', '3', S, "All-Star Point Guard"],
    ["Anfernee Hardaway", 'SG', '1', S, "Veteran Wing"],
    ["Joe Johnson", 'SG', '2', S, "Starting Shooting Guard"],
    ["Shawn Marion", 'SF', '31', S, "All-Star Forward"],
    ["Amar'e Stoudemire", 'PF', '32', S, "2002 #9 Pick (Rookie)"],
    ["Bo Outlaw", 'PF', '45'],
    ["Casey Jacobsen", 'SF', '23'],
    ["Jake Voskuhl", 'C', '43'],
    ["Scott Williams", 'C', '42'],
    ["Jake Tsakalidis", 'C', '12'],
    ["Tom Gugliotta", 'PF', '24'],
  ]),
  ...team('POR', '2002-03', [
    ["Derek Anderson", 'SG', '1', S, "Starting Shooting Guard"],
    ["Bonzi Wells", 'SG', '6', S, "Starting Shooting Guard"],
    ["Rasheed Wallace", 'SF', '30', S, "All-Star Forward"],
    ["Scottie Pippen", 'SF', '33', S, "Hall of Fame Forward"],
    ["Dale Davis", 'C', '34', S, "Starting Center"],
    ["Ruben Patterson", 'SF', '21'],
    ["Damon Stoudamire", 'PG', '3'],
    ["Jeff McInnis", 'PG', '5'],
    ["Zach Randolph", 'PF', '50'],
    ["Arvydas Sabonis", 'C', '11', 0, "Veteran Center (Final Season)"],
    ["Antonio Daniels", 'PG', '33'],
    ["Qyntel Woods", 'SF', '24'],
    ["Ruben Boumtje-Boumtje", 'C', '44'],
  ]),
  ...team('SAC', '2002-03', [
    ["Mike Bibby", 'PG', '10', S, "Starting Point Guard"],
    ["Doug Christie", 'SG', '13', S, "All-Defensive Guard"],
    ["Peja Stojaković", 'SF', '16', S, "All-Star Sharpshooter"],
    ["Chris Webber", 'PF', '4', S, "All-Star Forward"],
    ["Vlade Divac", 'C', '21', S, "Veteran Passing Center"],
    ["Keon Clark", 'PF', '13'],
    ["Bobby Jackson", 'SG', '24'],
    ["Hedo Türkoğlu", 'SF', '14'],
    ["Damon Jones", 'PG', '19'],
    ["Gerald Wallace", 'SF', '3'],
    ["Scot Pollard", 'C', '62'],
  ]),
  ...team('SEA', '2002-03', [
    ["Brent Barry", 'PG', '31', S, "Starting Point Guard"],
    ["Gary Payton", 'PG', '20', S, "Hall of Fame Point Guard"],
    ["Rashard Lewis", 'SF', '7', S, "Starting Small Forward"],
    ["Reggie Evans", 'PF', '30', S, "Starting Power Forward"],
    ["Predrag Drobnjak", 'C', '14', S, "Starting Center"],
    ["Vladimir Radmanović", 'PF', '77', 0, "Stretch Forward"],
    ["Desmond Mason", 'SF', '24'],
    ["Jerome James", 'C', '13'],
    ["Kenny Anderson", 'PG', '13'],
    ["Calvin Booth", 'C', '52'],
    ["Vitaly Potapenko", 'C', '9'],
  ]),
  ...team('FA', '2002-03', [
    ["Grant Long", 'PF', '', 0, "Veteran Forward (Final Season)"],
    ["Rafer Alston", 'PG', '11'],
    ["Earl Boykins", 'PG', '11'],
    ["Jim Jackson", 'SF', '21'],
    ["Devin Brown", 'SG', '23'],
    ["Bobby Simmons", 'SF', '21'],
    ["Tony Massenburg", 'PF', '34'],
  ]),
];

// ── NEW FOR 2003–04: 2003 DRAFT CLASS AND PLAYERS RETURNING TO THE NBA ──────
// Listed with their Opening Night 2003 team. Everyone else reaches the 2003–04 rosters through
// the 2002–03 and summer 2003 trade/signing cards.
export const KOBE_ARRIVALS_2003: Player[] = [
  ...team('BOS', '2003-04', [
    ["Marcus Banks", 'PG', '11', 0, "2003 #13 Pick (Rookie)"],
    ["Kendrick Perkins", 'C', '43', 0, "2003 #27 Pick (Rookie)"],
    ["Brandon Hunter", 'PF', '56', 0, "2003 2nd-Round Rookie"],
  ]),
  ...team('MIA', '2003-04', [
    ["Dwyane Wade", 'PG', '3', S, "2003 #5 Pick (Rookie)"],
    ["Udonis Haslem", 'PF', '40', 0],
    ["John Wallace", 'SF', '22', 0],
  ]),
  ...team('NJN', '2003-04', [
    ["Zoran Planinić", 'SG', '10', 0, "2003 #22 Pick (Rookie)"],
  ]),
  ...team('NYK', '2003-04', [
    ["Mike Sweetney", 'PF', '50', 0, "2003 #9 Pick (Rookie)"],
  ]),
  ...team('ORL', '2003-04', [
    ["Keith Bogans", 'SF', '3', 0, "2003 2nd-Round Rookie"],
    ["Reece Gaines", 'PG', '22', 0, "2003 #15 Pick (Rookie)"],
    ["Zaza Pachulia", 'C', '27', 0, "2003 2nd-Round Rookie"],
  ]),
  ...team('PHI', '2003-04', [
    ["Kyle Korver", 'SF', '26', 0, "2003 2nd-Round Rookie"],
    ["Willie Green", 'SG', '33', 0, "2003 2nd-Round Rookie"],
  ]),
  ...team('WAS', '2003-04', [
    ["Jarvis Hayes", 'SF', '24', 0, "2003 #10 Pick (Rookie)"],
    ["Steve Blake", 'PG', '2', 0, "2003 2nd-Round Rookie"],
  ]),
  ...team('ATL', '2003-04', [
    ["Boris Diaw", 'SF', '32', 0, "2003 #21 Pick (Rookie)"],
    ["Travis Hansen", 'SF', '6', 0, "2003 2nd-Round Rookie"],
  ]),
  ...team('CHI', '2003-04', [
    ["Kirk Hinrich", 'PG', '12', S, "2003 #7 Pick (Rookie)"],
  ]),
  ...team('CLE', '2003-04', [
    ["LeBron James", 'PG', '23', S, "2003 #1 Overall Pick (Rookie)"],
    ["Jason Kapono", 'SF', '24', 0, "2003 2nd-Round Rookie"],
  ]),
  ...team('DET', '2003-04', [
    ["Darko Miličić", 'C', '31', 0, "2003 #2 Overall Pick (Rookie)"],
  ]),
  ...team('MIL', '2003-04', [
    ["T.J. Ford", 'PG', '11', S, "2003 #8 Pick (Rookie)"],
    ["Daniel Santiago", 'C', '15', 0],
  ]),
  ...team('NOH', '2003-04', [
    ["David West", 'PF', '30', 0, "2003 #18 Pick (Rookie)"],
  ]),
  ...team('TOR', '2003-04', [
    ["Chris Bosh", 'PF', '4', S, "2003 #4 Pick (Rookie)"],
  ]),
  ...team('DAL', '2003-04', [
    ["Josh Howard", 'SF', '5', S, "2003 #29 Pick (Rookie)"],
    ["Marquis Daniels", 'SG', '6', 0, "Undrafted Rookie"],
  ]),
  ...team('DEN', '2003-04', [
    ["Carmelo Anthony", 'SF', '15', S, "2003 #3 Pick (Rookie)"],
    ["Francisco Elson", 'C', '56', 0],
  ]),
  ...team('MEM', '2003-04', [
    ["Theron Smith", 'SF', '0', 0],
    ["Dahntay Jones", 'SG', '30', 0, "2003 #20 Pick (Rookie)"],
  ]),
  ...team('MIN', '2003-04', [
    ["Oliver Miller", 'C', '3', 0],
    ["Ndudi Ebi", 'SF', '44', 0, "2003 #26 Pick (Rookie)"],
  ]),
  ...team('SAS', '2003-04', [
    ["Jason Hart", 'PG', '1', 0],
  ]),
  ...team('UTA', '2003-04', [
    ["Sasha Pavlović", 'SF', '11', 0, "2003 #19 Pick (Rookie)"],
    ["Michael Ruffin", 'PF', '51', 0],
    ["Mo Williams", 'SG', '25', 0, "2003 2nd-Round Rookie"],
  ]),
  ...team('GSW', '2003-04', [
    ["Mickaël Piétrus", 'SG', '2', 0, "2003 #11 Pick (Rookie)"],
  ]),
  ...team('LAC', '2003-04', [
    ["Chris Kaman", 'C', '35', S, "2003 #6 Pick (Rookie)"],
  ]),
  ...team('LAL', '2003-04', [
    ["Luke Walton", 'SF', '4', 0, "2003 2nd-Round Rookie"],
    ["Brian Cook", 'PF', '7', 0, "2003 #24 Pick (Rookie)"],
  ]),
  ...team('PHX', '2003-04', [
    ["Leandro Barbosa", 'PG', '10', 0, "2003 #28 Pick (Rookie)"],
    ["Žarko Čabarkapa", 'PF', '11', 0, "2003 #17 Pick (Rookie)"],
  ]),
  ...team('POR', '2003-04', [
    ["Travis Outlaw", 'PF', '25', 0, "2003 #23 Pick (Rookie)"],
  ]),
  ...team('SAC', '2003-04', [
    ["Darius Songaila", 'PF', '25', 0],
    ["Jabari Smith", 'C', '55', 0],
  ]),
  ...team('SEA', '2003-04', [
    ["Luke Ridnour", 'PG', '8', 0, "2003 #14 Pick (Rookie)"],
    ["Richie Frahm", 'SF', '24', 0],
  ]),
];

// ── FREE AGENTS NOT ON AN OPENING-NIGHT ROSTER (signed later; see Fichajes) ───
export const KOBE_FREE_AGENTS: Player[] = [
  ...team('FA', '2003-04', [
    ['Mark Jackson', 'PG', '31', 0, 'Veteran Point Guard (Unsigned)'],
    ['Matt Barnes', 'SF', '22', 0, 'Undrafted Forward'],
  ]),
  ...team('FA', '2004-05', [['Andrés Nocioni', 'SF', '5', 0, 'Argentine Olympic Champion (from Spain)']]),
];

// ── 2004 NBA DRAFT CLASS (enters in 2004–05) ────────────────────────────────
export const KOBE_DRAFTEES: Player[] = [
  ...team('ORL', '2004-05', [
    ['Dwight Howard', 'C', '12', 0, '2004 #1 Overall Pick'],
    ['Anderson Varejão', 'PF', '17', 0, '2004 #30 Pick (ORL)'],
  ]),
  ...team('CHA', '2004-05', [
    ['Emeka Okafor', 'PF', '50', 0, '2004 #2 Overall Pick'],
    ['Bernard Robinson', 'SG', '21', 0, '2004 2nd-Round Pick'],
  ]),
  ...team('CHI', '2004-05', [
    ['Ben Gordon', 'SG', '7', 0, '2004 #3 Overall Pick'],
    ['Chris Duhon', 'PG', '21', 0, '2004 2nd-Round Pick'],
  ]),
  ...team('LAC', '2004-05', [['Shaun Livingston', 'PG', '14', 0, '2004 #4 Overall Pick']]),
  ...team('WAS', '2004-05', [['Devin Harris', 'PG', '34', 0, '2004 #5 Pick (WAS)']]),
  ...team('ATL', '2004-05', [
    ['Josh Childress', 'SF', '1', 0, '2004 #6 Pick'],
    ['Josh Smith', 'PF', '5', 0, '2004 #17 Pick'],
  ]),
  ...team('PHX', '2004-05', [['Luol Deng', 'SF', '9', 0, '2004 #7 Pick (PHX)']]),
  ...team('PHI', '2004-05', [['Andre Iguodala', 'SF', '9', 0, '2004 #9 Pick']]),
  ...team('GSW', '2004-05', [['Andris Biedriņš', 'C', '15', 0, '2004 #11 Pick']]),
  ...team('POR', '2004-05', [['Sebastian Telfair', 'PG', '31', 0, '2004 #13 Pick (from HS)']]),
  ...team('BOS', '2004-05', [
    ['Al Jefferson', 'PF', '7', 0, '2004 #15 Pick (from HS)'],
    ['Delonte West', 'SG', '13', 0, '2004 #24 Pick'],
    ['Tony Allen', 'SG', '42', 0, '2004 #25 Pick'],
  ]),
  ...team('NOH', '2004-05', [['J.R. Smith', 'SG', '5', 0, '2004 #18 Pick (from HS)']]),
  ...team('DEN', '2004-05', [['Jameer Nelson', 'PG', '14', 0, '2004 #20 Pick (DEN)']]),
  ...team('SAC', '2004-05', [['Kevin Martin', 'SG', '23', 0, '2004 #26 Pick']]),
  ...team('LAL', '2004-05', [['Sasha Vujačić', 'SG', '18', 0, '2004 #27 Pick']]),
  ...team('NYK', '2004-05', [['Trevor Ariza', 'SF', '21', 0, '2004 2nd-Round Pick']]),
];

// ── 2005 NBA DRAFT CLASS (enters in 2005–06) ────────────────────────────────
// Listed with the team that made the pick; draft-night deals (Nate Robinson, Jarrett Jack,
// Linas Kleiza) are trade cards. Jersey left blank where it could not be verified.
export const KOBE_DRAFTEES_2005: Player[] = [
  ...team('MIL', '2005-06', [['Andrew Bogut', 'C', '6', 0, '2005 #1 Overall Pick']]),
  ...team('ATL', '2005-06', [
    ['Marvin Williams', 'SF', '24', 0, '2005 #2 Overall Pick'],
    ['Salim Stoudamire', 'SG', '', 0, '2005 #31 Pick'],
  ]),
  ...team('UTA', '2005-06', [
    ['Deron Williams', 'PG', '8', 0, '2005 #3 Overall Pick'],
    ['C.J. Miles', 'SF', '', 0, '2005 #34 Pick (from HS)'],
  ]),
  ...team('NOH', '2005-06', [
    ['Chris Paul', 'PG', '3', 0, '2005 #4 Overall Pick'],
    ['Brandon Bass', 'PF', '', 0, '2005 #33 Pick'],
  ]),
  ...team('CHA', '2005-06', [
    ['Raymond Felton', 'PG', '2', 0, '2005 #5 Pick'],
    ['Sean May', 'PF', '42', 0, '2005 #13 Pick'],
  ]),
  ...team('POR', '2005-06', [
    ['Martell Webster', 'SG', '23', 0, '2005 #6 Pick (from HS)'],
    ['Linas Kleiza', 'SF', '', 0, '2005 #27 Pick (POR)'],
  ]),
  ...team('TOR', '2005-06', [
    ['Charlie Villanueva', 'PF', '31', 0, '2005 #7 Pick'],
    ['Joey Graham', 'SF', '', 0, '2005 #16 Pick'],
  ]),
  ...team('NYK', '2005-06', [
    ['Channing Frye', 'C', '7', 0, '2005 #8 Pick'],
    ['David Lee', 'PF', '42', 0, '2005 #30 Pick'],
  ]),
  ...team('GSW', '2005-06', [
    ['Ike Diogu', 'PF', '', 0, '2005 #9 Pick'],
    ['Monta Ellis', 'SG', '8', 0, '2005 #40 Pick (from HS)'],
  ]),
  ...team('LAL', '2005-06', [
    ['Andrew Bynum', 'C', '17', 0, '2005 #10 Pick (from HS)'],
    ['Ronny Turiaf', 'PF', '21', 0, '2005 #37 Pick'],
  ]),
  ...team('MIN', '2005-06', [['Rashad McCants', 'SG', '', 0, '2005 #14 Pick']]),
  ...team('NJN', '2005-06', [['Antoine Wright', 'SF', '', 0, '2005 #15 Pick']]),
  ...team('IND', '2005-06', [['Danny Granger', 'SF', '33', 0, '2005 #17 Pick']]),
  ...team('BOS', '2005-06', [
    ['Gerald Green', 'SG', '', 0, '2005 #18 Pick (from HS)'],
    ['Ryan Gomes', 'SF', '', 0, '2005 #50 Pick'],
  ]),
  ...team('MEM', '2005-06', [['Hakim Warrick', 'PF', '21', 0, '2005 #19 Pick']]),
  ...team('PHX', '2005-06', [['Nate Robinson', 'PG', '4', 0, '2005 #21 Pick (PHX)']]),
  ...team('DEN', '2005-06', [['Jarrett Jack', 'PG', '', 0, '2005 #22 Pick (DEN)']]),
  ...team('SAC', '2005-06', [['Francisco García', 'SF', '', 0, '2005 #23 Pick']]),
  ...team('HOU', '2005-06', [['Luther Head', 'SG', '4', 0, '2005 #24 Pick']]),
  ...team('SEA', '2005-06', [['Johan Petro', 'C', '', 0, '2005 #25 Pick']]),
  ...team('DET', '2005-06', [
    ['Jason Maxiell', 'PF', '54', 0, '2005 #26 Pick'],
    ['Amir Johnson', 'PF', '', 0, '2005 #56 Pick (from HS)'],
  ]),
  ...team('LAC', '2005-06', [['Daniel Ewing', 'PG', '', 0, '2005 #32 Pick']]),
  ...team('PHI', '2005-06', [['Lou Williams', 'SG', '23', 0, '2005 #45 Pick (from HS)']]),
  ...team('WAS', '2005-06', [['Andray Blatche', 'PF', '', 0, '2005 #49 Pick (from HS)']]),
  // Drafted in 2005 but stayed overseas one more year.
  ...team('MIL', '2006-07', [['Ersan İlyasova', 'PF', '', 0, '2005 #36 Pick (arrives from Europe)']]),
  ...team('SEA', '2006-07', [['Mickaël Gelabale', 'SF', '', 0, '2005 #48 Pick (arrives from Spain)']]),
];

// ── 2006 NBA DRAFT CLASS (enters in 2006–07) ────────────────────────────────
export const KOBE_DRAFTEES_2006: Player[] = [
  ...team('TOR', '2006-07', [['Andrea Bargnani', 'PF', '7', 0, '2006 #1 Overall Pick']]),
  ...team('CHI', '2006-07', [
    ['LaMarcus Aldridge', 'PF', '12', 0, '2006 #2 Pick (CHI)'],
    ['Rodney Carney', 'SF', '', 0, '2006 #16 Pick (CHI)'],
  ]),
  ...team('CHA', '2006-07', [['Adam Morrison', 'SF', '3', 0, '2006 #3 Pick']]),
  ...team('POR', '2006-07', [['Tyrus Thomas', 'PF', '', 0, '2006 #4 Pick (POR)']]),
  ...team('ATL', '2006-07', [['Shelden Williams', 'PF', '', 0, '2006 #5 Pick']]),
  ...team('MIN', '2006-07', [
    ['Brandon Roy', 'SG', '7', 0, '2006 #6 Pick (MIN)'],
    ['Craig Smith', 'PF', '', 0, '2006 #36 Pick'],
  ]),
  ...team('BOS', '2006-07', [['Randy Foye', 'SG', '', 0, '2006 #7 Pick (BOS)']]),
  ...team('HOU', '2006-07', [['Rudy Gay', 'SF', '22', 0, '2006 #8 Pick (HOU)']]),
  ...team('ORL', '2006-07', [['JJ Redick', 'SG', '7', 0, '2006 #11 Pick']]),
  ...team('PHI', '2006-07', [['Thabo Sefolosha', 'SG', '', 0, '2006 #13 Pick (PHI)']]),
  ...team('UTA', '2006-07', [
    ['Ronnie Brewer', 'SG', '', 0, '2006 #14 Pick'],
    ['Paul Millsap', 'PF', '24', 0, '2006 #47 Pick'],
  ]),
  ...team('PHX', '2006-07', [
    ['Rajon Rondo', 'PG', '9', 0, '2006 #21 Pick (PHX)'],
    ['Sergio Rodríguez', 'PG', '', 0, '2006 #27 Pick (PHX)'],
  ]),
  ...team('NYK', '2006-07', [['Renaldo Balkman', 'SF', '', 0, '2006 #20 Pick']]),
  ...team('NJN', '2006-07', [
    ['Marcus Williams', 'PG', '', 0, '2006 #22 Pick'],
    ['Josh Boone', 'PF', '', 0, '2006 #23 Pick'],
  ]),
  ...team('MEM', '2006-07', [['Kyle Lowry', 'PG', '', 0, '2006 #24 Pick']]),
  ...team('LAL', '2006-07', [['Jordan Farmar', 'PG', '1', 0, '2006 #26 Pick']]),
  ...team('CLE', '2006-07', [['Daniel Gibson', 'PG', '1', 0, '2006 #42 Pick']]),
  ...team('DEN', '2006-07', [['Leon Powe', 'PF', '', 0, '2006 #49 Pick (DEN)']]),
];

// ── 2007 NBA DRAFT CLASS (enters in 2007–08) ────────────────────────────────
export const KOBE_DRAFTEES_2007: Player[] = [
  ...team('POR', '2007-08', [
    ['Greg Oden', 'C', '52', 0, '2007 #1 Overall Pick (misses 2007–08 after knee surgery)'],
    ['Josh McRoberts', 'PF', '', 0, '2007 #37 Pick'],
  ]),
  ...team('SEA', '2007-08', [
    ['Kevin Durant', 'SF', '35', 0, '2007 #2 Overall Pick'],
    ['Carl Landry', 'PF', '', 0, '2007 #31 Pick (SEA)'],
    ['Glen Davis', 'PF', '11', 0, '2007 #35 Pick (SEA)'],
  ]),
  ...team('ATL', '2007-08', [
    ['Al Horford', 'C', '15', 0, '2007 #3 Pick'],
    ['Acie Law', 'PG', '', 0, '2007 #11 Pick'],
  ]),
  ...team('MEM', '2007-08', [['Mike Conley', 'PG', '11', 0, '2007 #4 Pick']]),
  ...team('BOS', '2007-08', [['Jeff Green', 'SF', '22', 0, '2007 #5 Pick (BOS)']]),
  ...team('MIL', '2007-08', [
    ['Yi Jianlian', 'PF', '9', 0, '2007 #6 Pick'],
    ['Ramon Sessions', 'PG', '', 0, '2007 #56 Pick'],
  ]),
  ...team('MIN', '2007-08', [['Corey Brewer', 'SF', '22', 0, '2007 #7 Pick']]),
  ...team('CHA', '2007-08', [
    ['Brandan Wright', 'PF', '', 0, '2007 #8 Pick (CHA)'],
    ['Jared Dudley', 'SF', '', 0, '2007 #22 Pick'],
  ]),
  ...team('CHI', '2007-08', [
    ['Joakim Noah', 'C', '13', 0, '2007 #9 Pick'],
    ['Aaron Gray', 'C', '', 0, '2007 #49 Pick'],
  ]),
  ...team('SAC', '2007-08', [['Spencer Hawes', 'C', '31', 0, '2007 #10 Pick']]),
  ...team('PHI', '2007-08', [
    ['Thaddeus Young', 'SF', '21', 0, '2007 #12 Pick'],
    ['Daequan Cook', 'SG', '', 0, '2007 #21 Pick (PHI)'],
  ]),
  ...team('NOH', '2007-08', [['Julian Wright', 'SF', '', 0, '2007 #13 Pick']]),
  ...team('LAC', '2007-08', [['Al Thornton', 'SF', '', 0, '2007 #14 Pick']]),
  ...team('DET', '2007-08', [
    ['Rodney Stuckey', 'SG', '3', 0, '2007 #15 Pick'],
    ['Arron Afflalo', 'SG', '', 0, '2007 #27 Pick'],
  ]),
  ...team('WAS', '2007-08', [
    ['Nick Young', 'SG', '', 0, '2007 #16 Pick'],
    ['Dominic McGuire', 'SF', '', 0, '2007 #47 Pick'],
  ]),
  ...team('NJN', '2007-08', [['Sean Williams', 'PF', '', 0, '2007 #17 Pick']]),
  ...team('GSW', '2007-08', [['Marco Belinelli', 'SG', '', 0, '2007 #18 Pick']]),
  ...team('LAL', '2007-08', [['Javaris Crittenton', 'PG', '', 0, '2007 #19 Pick']]),
  ...team('MIA', '2007-08', [['Jason Smith', 'PF', '', 0, '2007 #20 Pick (MIA)']]),
  ...team('NYK', '2007-08', [['Wilson Chandler', 'SF', '21', 0, '2007 #23 Pick']]),
  ...team('HOU', '2007-08', [['Aaron Brooks', 'PG', '0', 0, '2007 #26 Pick']]),
  // Drafted in 2007 but arrive a year later from Europe.
  ...team('POR', '2008-09', [['Rudy Fernández', 'SG', '5', 0, '2007 #24 Pick (rights traded PHX → POR, arrives from Spain)']]),
  ...team('LAL', '2008-09', [['Marc Gasol', 'C', '33', 0, '2007 #48 Pick (LAL, arrives from Spain)']]),
];

// ── 2008 NBA DRAFT CLASS (enters in 2008–09) ────────────────────────────────
export const KOBE_DRAFTEES_2008: Player[] = [
  ...team('CHI', '2008-09', [['Derrick Rose', 'PG', '1', 0, '2008 #1 Overall Pick']]),
  ...team('MIA', '2008-09', [['Michael Beasley', 'PF', '30', 0, '2008 #2 Pick']]),
  ...team('MIN', '2008-09', [
    ['O.J. Mayo', 'SG', '32', 0, '2008 #3 Pick (MIN)'],
    ['Mario Chalmers', 'PG', '', 0, '2008 #34 Pick (MIN)'],
  ]),
  ...team('SEA', '2008-09', [['Russell Westbrook', 'PG', '0', 0, '2008 #4 Pick']]),
  ...team('MEM', '2008-09', [
    ['Kevin Love', 'PF', '42', 0, '2008 #5 Pick (MEM)'],
    ['Donté Greene', 'SF', '', 0, '2008 #28 Pick (MEM)'],
  ]),
  ...team('NYK', '2008-09', [['Danilo Gallinari', 'SF', '8', 0, '2008 #6 Pick']]),
  ...team('LAC', '2008-09', [
    ['Eric Gordon', 'SG', '10', 0, '2008 #7 Pick'],
    ['DeAndre Jordan', 'C', '', 0, '2008 #35 Pick'],
  ]),
  ...team('CHA', '2008-09', [['D.J. Augustin', 'PG', '14', 0, '2008 #9 Pick']]),
  ...team('NJN', '2008-09', [
    ['Brook Lopez', 'C', '11', 0, '2008 #10 Pick'],
    ['Ryan Anderson', 'PF', '', 0, '2008 #21 Pick'],
    ['Chris Douglas-Roberts', 'SG', '', 0, '2008 #40 Pick'],
  ]),
  ...team('IND', '2008-09', [['Jerryd Bayless', 'PG', '', 0, '2008 #11 Pick (IND)']]),
  ...team('SAC', '2008-09', [['Jason Thompson', 'PF', '34', 0, '2008 #12 Pick']]),
  ...team('POR', '2008-09', [['Brandon Rush', 'SG', '', 0, '2008 #13 Pick (POR)']]),
  ...team('GSW', '2008-09', [['Anthony Randolph', 'PF', '', 0, '2008 #14 Pick']]),
  ...team('PHX', '2008-09', [['Robin Lopez', 'C', '15', 0, '2008 #15 Pick']]),
  ...team('PHI', '2008-09', [['Marreese Speights', 'PF', '', 0, '2008 #16 Pick']]),
  ...team('TOR', '2008-09', [['Roy Hibbert', 'C', '55', 0, '2008 #17 Pick (TOR)']]),
  ...team('WAS', '2008-09', [['JaVale McGee', 'C', '34', 0, '2008 #18 Pick']]),
  ...team('CLE', '2008-09', [['J.J. Hickson', 'PF', '21', 0, '2008 #19 Pick']]),
  ...team('ORL', '2008-09', [['Courtney Lee', 'SG', '', 0, '2008 #22 Pick']]),
  ...team('HOU', '2008-09', [['Nicolas Batum', 'SF', '88', 0, '2008 #25 Pick (HOU)']]),
  ...team('SAS', '2008-09', [
    ['George Hill', 'PG', '3', 0, '2008 #26 Pick'],
    ['Goran Dragić', 'PG', '', 0, '2008 #45 Pick (SAS)'],
  ]),
  ...team('NOH', '2008-09', [['Darrell Arthur', 'PF', '', 0, '2008 #27 Pick (NOH)']]),
  ...team('MIL', '2008-09', [
    ['Joe Alexander', 'SF', '', 0, '2008 #8 Pick'],
    ['Luc Mbah a Moute', 'PF', '', 0, '2008 #37 Pick'],
  ]),
];

// ── 2009 NBA DRAFT CLASS (enters in 2009–10) ────────────────────────────────
// Listed with the team they played for as rookies; draft-night deals are noted in the role.
export const KOBE_DRAFTEES_2009: Player[] = [
  ...team('LAC', '2009-10', [
    ["Blake Griffin", 'PF', '32', 0, "2009 #1 Overall Pick (misses 2009–10 after knee surgery)"],
  ]),
  ...team('MEM', '2009-10', [
    ["Hasheem Thabeet", 'C', '34', 0, "2009 #2 Pick"],
    ["DeMarre Carroll", 'SF', '', 0, "2009 #27 Pick"],
    ["Sam Young", 'SF', '', 0, "2009 #36 Pick"],
  ]),
  ...team('SEA', '2009-10', [
    ["James Harden", 'SG', '13', 0, "2009 #3 Pick"],
    ["Byron Mullens", 'C', '', 0, "2009 #24 Pick (DAL, traded to OKC)"],
  ]),
  ...team('SAC', '2009-10', [
    ["Tyreke Evans", 'SG', '13', 0, "2009 #4 Pick"],
    ["Omri Casspi", 'SF', '18', 0, "2009 #23 Pick"],
  ]),
  ...team('MIN', '2009-10', [
    ["Jonny Flynn", 'PG', '10', 0, "2009 #6 Pick"],
    ["Wayne Ellington", 'SG', '', 0, "2009 #28 Pick"],
  ]),
  ...team('GSW', '2009-10', [
    ["Stephen Curry", 'PG', '30', 0, "2009 #7 Pick"],
  ]),
  ...team('NYK', '2009-10', [
    ["Jordan Hill", 'PF', '', 0, "2009 #8 Pick"],
    ["Toney Douglas", 'PG', '', 0, "2009 #29 Pick (LAL, traded to NYK)"],
  ]),
  ...team('TOR', '2009-10', [
    ["DeMar DeRozan", 'SG', '10', 0, "2009 #9 Pick"],
  ]),
  ...team('MIL', '2009-10', [
    ["Brandon Jennings", 'PG', '3', 0, "2009 #10 Pick"],
    ["Jodie Meeks", 'SG', '', 0, "2009 #41 Pick"],
  ]),
  ...team('NJN', '2009-10', [
    ["Terrence Williams", 'SF', '', 0, "2009 #11 Pick"],
  ]),
  ...team('CHA', '2009-10', [
    ["Gerald Henderson", 'SG', '', 0, "2009 #12 Pick"],
  ]),
  ...team('IND', '2009-10', [
    ["Tyler Hansbrough", 'PF', '50', 0, "2009 #13 Pick"],
  ]),
  ...team('PHX', '2009-10', [
    ["Earl Clark", 'SF', '', 0, "2009 #14 Pick"],
  ]),
  ...team('DET', '2009-10', [
    ["Austin Daye", 'SF', '', 0, "2009 #15 Pick"],
    ["Jonas Jerebko", 'PF', '33', 0, "2009 #39 Pick"],
  ]),
  ...team('CHI', '2009-10', [
    ["James Johnson", 'SF', '', 0, "2009 #16 Pick"],
    ["Taj Gibson", 'PF', '22', 0, "2009 #26 Pick"],
  ]),
  ...team('PHI', '2009-10', [
    ["Jrue Holiday", 'PG', '11', 0, "2009 #17 Pick"],
  ]),
  ...team('DEN', '2009-10', [
    ["Ty Lawson", 'PG', '3', 0, "2009 #18 Pick (MIN, traded to DEN)"],
  ]),
  ...team('ATL', '2009-10', [
    ["Jeff Teague", 'PG', '0', 0, "2009 #19 Pick"],
  ]),
  ...team('UTA', '2009-10', [
    ["Eric Maynor", 'PG', '', 0, "2009 #20 Pick"],
  ]),
  ...team('NOH', '2009-10', [
    ["Darren Collison", 'PG', '2', 0, "2009 #21 Pick"],
    ["Marcus Thornton", 'SG', '', 0, "2009 #43 Pick (MIA, traded to NOH)"],
  ]),
  ...team('DAL', '2009-10', [
    ["Rodrigue Beaubois", 'PG', '', 0, "2009 #25 Pick (OKC, traded to DAL)"],
  ]),
  ...team('SAS', '2009-10', [
    ["DeJuan Blair", 'PF', '45', 0, "2009 #37 Pick"],
  ]),
  ...team('HOU', '2009-10', [
    ["Chase Budinger", 'SF', '', 0, "2009 #44 Pick (DET, traded to HOU)"],
    ["Jermaine Taylor", 'SG', '', 0, "2009 #32 Pick (WAS, rights sold to HOU)"],
  ]),
  ...team('POR', '2009-10', [
    ["Dante Cunningham", 'PF', '', 0, "2009 #33 Pick"],
  ]),
];

export const KOBE_PLAYERS_DATABASE: Player[] = [
  ...KOBE_PLAYERS,
  ...KOBE_ARRIVALS_2003,
  ...KOBE_FREE_AGENTS,
  ...KOBE_DRAFTEES,
  ...KOBE_DRAFTEES_2005,
  ...KOBE_DRAFTEES_2006,
  ...KOBE_DRAFTEES_2007,
  ...KOBE_DRAFTEES_2008,
  ...KOBE_DRAFTEES_2009,
];

export const KOBE_PLAYER_MAP: Record<string, Player> = Object.fromEntries(
  KOBE_PLAYERS_DATABASE.map((p) => [p.id, p])
);
