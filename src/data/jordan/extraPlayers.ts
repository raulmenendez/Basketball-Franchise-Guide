import { Player, SeasonId } from '../../types/nba';

/**
 * Generated to complete the Jordan Era with the moves the original cards left out (Basketball-Reference
 * transaction logs and season totals). Summer moves (draft night, July–September) belong to the season that follows.
 * Players the original Jordan Era rosters did not track: returning veterans, undrafted players and draft picks,
 * listed with the team they first played for that season (FA = signed during the season).
 */
type Row = [id: string, name: string, pos: Player['pos'], role?: string];

const team = (originTeamId: string, entrySeason: SeasonId, rows: Row[]): Player[] =>
  rows.map(([id, name, pos, role]) => ({ id, name, pos, jersey: '', originTeamId, entrySeason, ...(role ? { roleNote: role } : {}) }));

export const JORDAN_EXTRA_PLAYERS: Player[] = [
  // ===== Arrive in 1991–92 =====
  ...team('ATL', '1991-92', [
    ["gary-leonard", "Gary Leonard", 'C'],
    ["rodney-monroe", "Rodney Monroe", 'SG', "1991 #30 Pick"],
    ["alexander-volkov", "Alexander Volkov", 'C'],
  ]),
  ...team('BOS', '1991-92', [
    ["kevin-pritchard", "Kevin Pritchard", 'PG'],
    ["larry-robinson", "Larry Robinson", 'SG'],
    ["stojko-vrankovic", "Stojko Vranković", 'C'],
  ]),
  ...team('CHA', '1991-92', [
    ["anthony-frederick", "Anthony Frederick", 'SF'],
    ["eric-leckner", "Eric Leckner", 'C'],
    ["kevin-lynch", "Kevin Lynch", 'SG', "1991 #28 Pick"],
  ]),
  ...team('CHI', '1991-92', [
    ["chuck-nevitt", "Chuck Nevitt", 'C'],
    ["mark-randall", "Mark Randall", 'PF', "1991 #26 Pick"],
  ]),
  ...team('CLE', '1991-92', [
    ["john-battle", "John Battle", 'SG'],
    ["chucky-brown", "Chucky Brown", 'SF'],
    ["henry-james", "Henry James", 'SF'],
    ["john-morton", "John Morton", 'SG'],
    ["jimmy-oliver", "Jimmy Oliver", 'SG', "1991 #39 Pick"],
  ]),
  ...team('DAL', '1991-92', [
    ["brad-davis", "Brad Davis", 'PG'],
    ["joao-vianna", "João Vianna", 'SF'],
  ]),
  ...team('DEN', '1991-92', [
    ["kevin-brooks", "Kevin Brooks", 'SF', "1991 #18 Pick (MIL, traded to DEN)"],
    ["anthony-cook", "Anthony Cook", 'PF'],
    ["jerome-lane", "Jerome Lane", 'PF'],
    ["joe-wolf", "Joe Wolf", 'C'],
  ]),
  ...team('DET', '1991-92', [
    ["lance-blanks", "Lance Blanks", 'SG'],
    ["charles-thomas", "Charles Thomas", 'SG'],
  ]),
  ...team('FA', '1991-92', [
    ["michael-ansley", "Michael Ansley", 'SF'],
    ["steve-bardo", "Steve Bardo", 'SG'],
    ["kenny-battle", "Kenny Battle", 'SG'],
    ["steve-burtt", "Steve Burtt", 'SG'],
    ["dan-godfread", "Dan Godfread", 'C'],
    ["ron-grandison", "Ron Grandison", 'PF'],
    ["rickey-green", "Rickey Green", 'PG'],
    ["brian-howard", "Brian Howard", 'SF'],
    ["cedric-hunter", "Cedric Hunter", 'PG'],
    ["jaren-jackson", "Jaren Jackson", 'SG'],
    ["bob-mccann", "Bob McCann", 'SF'],
    ["tracy-moore", "Tracy Moore", 'SF'],
    ["dave-popson", "Dave Popson", 'PF'],
    ["david-rivers", "David Rivers", 'PG'],
    ["cliff-robinson-01", "Cliff Robinson", 'PF'],
    ["donald-royal", "Donald Royal", 'SF'],
    ["ralph-sampson", "Ralph Sampson", 'C'],
    ["jeff-sanders", "Jeff Sanders", 'SF'],
    ["steve-scheffler", "Steve Scheffler", 'C'],
    ["mike-smrek", "Mike Smrek", 'C'],
    ["rory-sparrow", "Rory Sparrow", 'PG'],
    ["derek-strong", "Derek Strong", 'PF'],
    ["billy-thompson", "Billy Thompson", 'SF'],
    ["stephen-thompson", "Stephen Thompson", 'SG'],
    ["bob-thornton", "Bob Thornton", 'PF'],
    ["trent-tucker", "Trent Tucker", 'SG'],
  ]),
  ...team('GSW', '1991-92', [
    ["rod-higgins", "Rod Higgins", 'SF'],
    ["jim-petersen", "Jim Petersen", 'PF'],
    ["tom-tolbert", "Tom Tolbert", 'PF'],
  ]),
  ...team('HOU', '1991-92', [
    ["gerald-henderson", "Gerald Henderson", 'PG'],
    ["dave-jamerson", "Dave Jamerson", 'SG'],
    ["john-turner", "John Turner", 'SF', "1991 #20 Pick"],
    ["kennard-winchester", "Kennard Winchester", 'SG'],
  ]),
  ...team('IND', '1991-92', [
    ["greg-dreiling", "Greg Dreiling", 'C'],
    ["sean-green", "Sean Green", 'SG', "1991 #41 Pick"],
    ["randy-wittman", "Randy Wittman", 'SG'],
  ]),
  ...team('LAC', '1991-92', [
    ["tony-brown", "Tony Brown", 'SF'],
    ["lanard-copeland", "Lanard Copeland", 'SG'],
    ["leron-ellis", "LeRon Ellis", 'C', "1991 #22 Pick"],
  ]),
  ...team('LAL', '1991-92', [
    ["demetrius-calip", "Demetrius Calip", 'PG'],
    ["jack-haley", "Jack Haley", 'C'],
    ["keith-owens", "Keith Owens", 'SF'],
  ]),
  ...team('MIA', '1991-92', [
    ["milos-babic", "Miloš Babić", 'C'],
    ["alan-ogg", "Alan Ogg", 'C'],
    ["jon-sundvold", "Jon Sundvold", 'PG'],
  ]),
  ...team('MIL', '1991-92', [
    ["lester-conner", "Lester Conner", 'PG'],
    ["steve-henson", "Steve Henson", 'PG'],
  ]),
  ...team('MIN', '1991-92', [
    ["myron-brown", "Myron Brown", 'PG', "1991 #34 Pick"],
    ["tellis-frank", "Tellis Frank", 'PF'],
    ["tod-murphy", "Tod Murphy", 'PF'],
  ]),
  ...team('NJN', '1991-92', [
    ["jud-buechler", "Jud Buechler", 'SF'],
    ["dave-feitl", "Dave Feitl", 'C'],
    ["doug-lee", "Doug Lee", 'SG'],
  ]),
  ...team('NYK', '1991-92', [
    ["patrick-eddie", "Patrick Eddie", 'C'],
    ["carlton-mckinney", "Carlton McKinney", 'SG'],
  ]),
  ...team('ORL', '1991-92', [
    ["mark-acres", "Mark Acres", 'C'],
    ["chris-corchiani", "Chris Corchiani", 'PG', "1991 #36 Pick"],
    ["bison-dele", "Bison Dele", 'PF', "1991 #10 Pick"],
    ["otis-smith", "Otis Smith", 'SG'],
  ]),
  ...team('PHI', '1991-92', [
    ["dave-hoppen", "Dave Hoppen", 'C'],
    ["tharon-mayes", "Tharon Mayes", 'SG'],
    ["brian-oliver", "Brian Oliver", 'SG'],
    ["jeff-ruland", "Jeff Ruland", 'C'],
    ["mitchell-wiggins", "Mitchell Wiggins", 'SG'],
  ]),
  ...team('PHX', '1991-92', [
    ["ed-nealy", "Ed Nealy", 'PF'],
    ["kurt-rambis", "Kurt Rambis", 'PF'],
  ]),
  ...team('POR', '1991-92', [
    ["wayne-cooper", "Wayne Cooper", 'C'],
    ["robert-pack", "Robert Pack", 'PG'],
    ["lamont-strothers", "Lamont Strothers", 'SG', "1991 #43 Pick (GSW, traded to POR)"],
    ["danny-young", "Danny Young", 'PG'],
  ]),
  ...team('SAC', '1991-92', [
    ["les-jepsen", "Les Jepsen", 'C'],
    ["dwayne-schintzius", "Dwayne Schintzius", 'C'],
    ["carl-thomas", "Carl Thomas", 'SG'],
  ]),
  ...team('SAS', '1991-92', [
    ["tom-copa", "Tom Copa", 'C'],
    ["tom-garrick", "Tom Garrick", 'SG'],
    ["sean-higgins", "Sean Higgins", 'SF'],
    ["tony-massenburg", "Tony Massenburg", 'PF'],
    ["greg-sutton", "Greg Sutton", 'PG', "1991 #49 Pick"],
  ]),
  ...team('SEA', '1991-92', [
    ["marty-conlon", "Marty Conlon", 'C'],
    ["quintin-dailey", "Quintin Dailey", 'SG'],
    ["bart-kofoed", "Bart Kofoed", 'SG'],
  ]),
  ...team('UTA', '1991-92', [
    ["corey-crowder", "Corey Crowder", 'SF'],
    ["delaney-rudd", "Delaney Rudd", 'SG'],
  ]),
  ...team('WAS', '1991-92', [
    ["greg-foster", "Greg Foster", 'PF'],
    ["albert-king", "Albert King", 'SF'],
    ["labradford-smith", "LaBradford Smith", 'SG', "1991 #19 Pick"],
    ["andre-turner", "Andre Turner", 'PG'],
  ]),
  // ===== Arrive in 1992–93 =====
  ...team('BOS', '1992-93', [
    ["marcus-webb", "Marcus Webb", 'PF'],
  ]),
  ...team('CHA', '1992-93', [
    ["tony-bennett", "Tony Bennett", 'PG', "1992 #35 Pick"],
    ["lorenzo-williams", "Lorenzo Williams", 'C'],
  ]),
  ...team('CHI', '1992-93', [
    ["ricky-blanton", "Ricky Blanton", 'SF'],
    ["joe-courtney", "Joe Courtney", 'PF'],
    ["jo-jo-english", "Jo Jo English", 'SG'],
    ["corey-williams", "Corey Williams", 'PG', "1992 #33 Pick"],
  ]),
  ...team('CLE', '1992-93', [
    ["jay-guidinger", "Jay Guidinger", 'C'],
  ]),
  ...team('DAL', '1992-93', [
    ["walter-bond", "Walter Bond", 'SG'],
    ["dexter-cambridge", "Dexter Cambridge", 'SF'],
    ["radisav-curcic", "Radisav Ćurčić", 'C'],
    ["walter-palmer", "Walter Palmer", 'C'],
    ["sean-rooks", "Sean Rooks", 'C', "1992 #30 Pick"],
  ]),
  ...team('DEN', '1992-93', [
    ["laphonso-ellis", "LaPhonso Ellis", 'PF', "1992 #5 Pick"],
    ["gary-plummer", "Gary Plummer", 'PF'],
    ["bryant-stith", "Bryant Stith", 'SG', "1992 #13 Pick"],
    ["robert-werdann", "Robert Werdann", 'C', "1992 #46 Pick"],
  ]),
  ...team('FA', '1992-93', [
    ["pat-durham", "Pat Durham", 'SF'],
    ["thomas-jordan", "Thomas Jordan", 'PF'],
    ["rick-mahorn", "Rick Mahorn", 'PF'],
    ["melvin-newbern", "Melvin Newbern", 'SG'],
    ["andre-spencer", "Andre Spencer", 'SF'],
    ["barry-stevens", "Barry Stevens", 'SF'],
    ["duane-washington", "Duane Washington", 'SG'],
  ]),
  ...team('GSW', '1992-93', [
    ["byron-houston", "Byron Houston", 'PF', "1992 #27 Pick (CHI, traded to GSW)"],
    ["keith-jennings", "Keith Jennings", 'PG'],
  ]),
  ...team('LAC', '1992-93', [
    ["elmore-spencer", "Elmore Spencer", 'C', "1992 #25 Pick"],
    ["john-williams", "John Williams", 'SF'],
  ]),
  ...team('LAL', '1992-93', [
    ["alex-blackwell", "Alex Blackwell", 'SF'],
    ["duane-cooper", "Duane Cooper", 'PG', "1992 #36 Pick"],
  ]),
  ...team('MIL', '1992-93', [
    ["anthony-avent", "Anthony Avent", 'PF'],
    ["jon-barry", "Jon Barry", 'SG', "1992 #21 Pick (BOS, traded to MIL)"],
    ["lee-mayberry", "Lee Mayberry", 'PG', "1992 #23 Pick"],
    ["anthony-pullard", "Anthony Pullard", 'PF'],
  ]),
  ...team('MIN', '1992-93', [
    ["marlon-maxey", "Marlon Maxey", 'PF', "1992 #28 Pick"],
    ["chris-smith", "Chris Smith", 'SG', "1992 #34 Pick"],
    ["gundars-vetra", "Gundars Vētra", 'SF'],
  ]),
  ...team('NJN', '1992-93', [
    ["dan-o-sullivan", "Dan O'Sullivan", 'C'],
  ]),
  ...team('NYK', '1992-93', [
    ["eric-anderson", "Eric Anderson", 'PF'],
  ]),
  ...team('ORL', '1992-93', [
    ["litterial-green", "Litterial Green", 'PG', "1992 #39 Pick (CHI, traded to ORL)"],
    ["howard-wright", "Howard Wright", 'PF'],
  ]),
  ...team('PHI', '1992-93', [
    ["eddie-lee-wilkins", "Eddie Lee Wilkins", 'PF'],
  ]),
  ...team('PHX', '1992-93', [
    ["richard-dumas", "Richard Dumas", 'SF'],
    ["frank-johnson", "Frank Johnson", 'PG'],
    ["tim-kempton", "Tim Kempton", 'PF'],
    ["alex-stivrins", "Alex Stivrins", 'PF'],
  ]),
  ...team('POR', '1992-93', [
    ["dave-johnson", "Dave Johnson", 'SG', "1992 #26 Pick"],
    ["reggie-smith", "Reggie Smith", 'C', "1992 #31 Pick"],
  ]),
  ...team('SAC', '1992-93', [
    ["stan-kimbrough", "Stan Kimbrough", 'PG'],
  ]),
  ...team('SAS', '1992-93', [
    ["lloyd-daniels", "Lloyd Daniels", 'SG'],
    ["vinny-del-negro", "Vinny Del Negro", 'PG'],
    ["sam-mack", "Sam Mack", 'SF'],
    ["matt-othick", "Matt Othick", 'PG'],
    ["david-wood", "David Wood", 'PF'],
  ]),
  ...team('SEA', '1992-93', [
    ["gerald-paddio", "Gerald Paddio", 'SF'],
  ]),
  ...team('UTA', '1992-93', [
    ["john-crotty", "John Crotty", 'PG'],
    ["stephen-howard", "Stephen Howard", 'SF'],
    ["tim-legler", "Tim Legler", 'SG'],
  ]),
  ...team('WAS', '1992-93', [
    ["byron-irvin", "Byron Irvin", 'SG'],
    ["doug-overton", "Doug Overton", 'PG'],
  ]),
  // ===== Arrive in 1993–94 =====
  ...team('ATL', '1993-94', [
    ["doug-edwards", "Doug Edwards", 'PF', "1993 #15 Pick"],
  ]),
  ...team('BOS', '1993-94', [
    ["acie-earl", "Acie Earl", 'C', "1993 #19 Pick"],
    ["dino-radja", "Dino Radja", 'PF'],
    ["matt-wenstrom", "Matt Wenstrom", 'C'],
  ]),
  ...team('CHA', '1993-94', [
    ["scott-burrell", "Scott Burrell", 'SF', "1993 #20 Pick"],
  ]),
  ...team('CHI', '1993-94', [
    ["corie-blount", "Corie Blount", 'PF', "1993 #25 Pick"],
    ["pete-myers", "Pete Myers", 'SG'],
    ["bill-wennington", "Bill Wennington", 'C'],
  ]),
  ...team('CLE', '1993-94', [
    ["gerald-madkins", "Gerald Madkins", 'SG'],
  ]),
  ...team('DAL', '1993-94', [
    ["lucious-harris", "Lucious Harris", 'SG', "1993 #28 Pick"],
    ["popeye-jones", "Popeye Jones", 'PF'],
    ["darren-morningstar", "Darren Morningstar", 'C'],
  ]),
  ...team('DEN', '1993-94', [
    ["darnell-mee", "Darnell Mee", 'SG', "1993 #34 Pick (GSW, traded to DEN)"],
  ]),
  ...team('DET', '1993-94', [
    ["lindsey-hunter", "Lindsey Hunter", 'PG', "1993 #10 Pick"],
  ]),
  ...team('FA', '1993-94', [
    ["ben-coleman", "Ben Coleman", 'PF'],
    ["earl-cureton", "Earl Cureton", 'PF'],
    ["dell-demps", "Dell Demps", 'PG'],
    ["bill-edwards", "Bill Edwards", 'PF'],
    ["harold-ellis", "Harold Ellis", 'SF'],
    ["jim-farmer", "Jim Farmer", 'SG'],
    ["alphonso-ford", "Alphonso Ford", 'PG'],
    ["corey-gaines", "Corey Gaines", 'SG'],
    ["chad-gallagher", "Chad Gallagher", 'C'],
    ["andrew-gaze", "Andrew Gaze", 'SG'],
    ["ricky-grace", "Ricky Grace", 'PG'],
    ["andres-guibert", "Andrés Guibert", 'C'],
    ["tony-harris", "Tony Harris", 'SG'],
    ["skeeter-henry", "Skeeter Henry", 'SG'],
    ["chris-jent", "Chris Jent", 'SF'],
    ["adonis-jordan", "Adonis Jordan", 'PG'],
    ["reggie-jordan", "Reggie Jordan", 'SG'],
    ["roy-marble", "Roy Marble", 'SF'],
    ["bo-outlaw", "Bo Outlaw", 'SF'],
    ["sedric-toney", "Sedric Toney", 'PG'],
    ["aaron-williams", "Aaron Williams", 'PF'],
  ]),
  ...team('GSW', '1993-94', [
    ["josh-grant", "Josh Grant", 'PF', "1993 #43 Pick (DEN, traded to GSW)"],
  ]),
  ...team('HOU', '1993-94', [
    ["richard-petruska", "Richard Petruška", 'C', "1993 #46 Pick"],
    ["eric-riley", "Eric Riley", 'C', "1993 #33 Pick (DAL, traded to HOU)"],
  ]),
  ...team('IND', '1993-94', [
    ["antonio-davis", "Antonio Davis", 'PF'],
    ["scott-haskin", "Scott Haskin", 'C', "1993 #14 Pick"],
    ["haywoode-workman", "Haywoode Workman", 'PG'],
  ]),
  ...team('LAC', '1993-94', [
    ["terry-dehere", "Terry Dehere", 'PG', "1993 #13 Pick"],
    ["bob-martin", "Bob Martin", 'C'],
  ]),
  ...team('LAL', '1993-94', [
    ["antonio-harvey", "Antonio Harvey", 'PF'],
    ["george-lynch", "George Lynch", 'SF', "1993 #12 Pick"],
    ["trevor-wilson", "Trevor Wilson", 'PF'],
  ]),
  ...team('MIA', '1993-94', [
    ["gary-alexander", "Gary Alexander", 'PF'],
  ]),
  ...team('MIN', '1993-94', [
    ["brian-davis", "Brian Davis", 'SF'],
    ["stanley-jackson", "Stanley Jackson", 'SG'],
  ]),
  ...team('ORL', '1993-94', [
    ["geert-hammink", "Geert Hammink", 'C', "1993 #26 Pick"],
    ["keith-tower", "Keith Tower", 'C'],
  ]),
  ...team('PHI', '1993-94', [
    ["michael-curry", "Michael Curry", 'SG'],
    ["greg-graham", "Greg Graham", 'SG', "1993 #17 Pick (CHA, traded to PHI)"],
    ["warren-kidd", "Warren Kidd", 'PF'],
  ]),
  ...team('PHX', '1993-94', [
    ["malcolm-mackey", "Malcolm Mackey", 'C', "1993 #27 Pick"],
  ]),
  ...team('POR', '1993-94', [
    ["james-robinson", "James Robinson", 'PG', "1993 #21 Pick"],
    ["kevin-thompson", "Kevin Thompson", 'C', "1993 #48 Pick"],
  ]),
  ...team('SAC', '1993-94', [
    ["evers-burns", "Evers Burns", 'PF', "1993 #31 Pick"],
    ["bobby-hurley", "Bobby Hurley", 'PG', "1993 #7 Pick"],
    ["mike-peplowski", "Mike Peplowski", 'C', "1993 #52 Pick"],
  ]),
  ...team('SAS', '1993-94', [
    ["chris-whitney", "Chris Whitney", 'PG', "1993 #47 Pick"],
  ]),
  ...team('SEA', '1993-94', [
    ["ervin-johnson", "Ervin Johnson", 'C', "1993 #23 Pick"],
    ["chris-king", "Chris King", 'SF'],
  ]),
  ...team('UTA', '1993-94', [
    ["bryon-russell", "Bryon Russell", 'SF', "1993 #45 Pick"],
    ["luther-wright", "Luther Wright", 'C', "1993 #18 Pick"],
  ]),
  ...team('WAS', '1993-94', [
    ["mitchell-butler", "Mitchell Butler", 'SG'],
    ["calbert-cheaney", "Calbert Cheaney", 'SG', "1993 #6 Pick"],
    ["tito-horford", "Tito Horford", 'C'],
    ["gheorghe-muresan", "Gheorghe Mureșan", 'C', "1993 #30 Pick"],
    ["kenny-walker", "Kenny Walker", 'SF'],
  ]),
  // ===== Arrive in 1994–95 =====
  ...team('ATL', '1994-95', [
    ["sergei-bazarevich", "Sergei Bazarevich", 'PG'],
    ["tom-hovasse", "Tom Hovasse", 'SF'],
    ["fred-vinson", "Fred Vinson", 'SG'],
  ]),
  ...team('BOS', '1994-95', [
    ["greg-minor", "Greg Minor", 'SG', "1994 #25 Pick (LAC, traded to BOS)"],
  ]),
  ...team('CHA', '1994-95', [
    ["james-blackwell", "James Blackwell", 'PG'],
    ["darrin-hancock", "Darrin Hancock", 'SF', "1994 #38 Pick"],
  ]),
  ...team('CHI', '1994-95', [
    ["dickey-simpkins", "Dickey Simpkins", 'PF', "1994 #21 Pick"],
  ]),
  ...team('CLE', '1994-95', [
    ["steve-colter", "Steve Colter", 'PG'],
  ]),
  ...team('DAL', '1994-95', [
    ["roy-tarpley", "Roy Tarpley", 'C'],
  ]),
  ...team('DEN', '1994-95', [
    ["reggie-slater", "Reggie Slater", 'PF'],
  ]),
  ...team('DET', '1994-95', [
    ["bill-curley", "Bill Curley", 'PF', "1994 #22 Pick (SAS, traded to DET)"],
    ["ivano-newbill", "Ivano Newbill", 'SF'],
  ]),
  ...team('FA', '1994-95', [
    ["darrell-armstrong", "Darrell Armstrong", 'PG'],
    ["elmer-bennett", "Elmer Bennett", 'PG'],
    ["tony-dawson", "Tony Dawson", 'SF'],
    ["jerome-harmon", "Jerome Harmon", 'SG'],
    ["randolph-keys", "Randolph Keys", 'SF'],
    ["ryan-lorthridge", "Ryan Lorthridge", 'SG'],
    ["darrick-martin", "Darrick Martin", 'PG'],
    ["derrick-phelps", "Derrick Phelps", 'PG'],
    ["eldridge-recasner", "Eldridge Recasner", 'SG'],
    ["trevor-ruffin", "Trevor Ruffin", 'PG'],
    ["michael-smith", "Michael Smith", 'PF'],
    ["mark-strickland", "Mark Strickland", 'PF'],
  ]),
  ...team('GSW', '1994-95', [
    ["dwayne-morton", "Dwayne Morton", 'PG', "1994 #45 Pick"],
    ["clifford-rozier", "Clifford Rozier", 'C', "1994 #16 Pick"],
  ]),
  ...team('HOU', '1994-95', [
    ["tim-breaux", "Tim Breaux", 'SF'],
    ["adrian-caldwell", "Adrian Caldwell", 'PF'],
    ["zan-tabak", "Žan Tabak", 'C'],
  ]),
  ...team('LAC', '1994-95', [
    ["matt-fish", "Matt Fish", 'C'],
    ["lamond-murray", "Lamond Murray", 'SF', "1994 #7 Pick"],
  ]),
  ...team('LAL', '1994-95', [
    ["anthony-miller", "Anthony Miller", 'PF', "1994 #39 Pick (GSW, traded to LAL)"],
  ]),
  ...team('MIL', '1994-95', [
    ["eric-mobley", "Eric Mobley", 'C', "1994 #18 Pick"],
  ]),
  ...team('MIN', '1994-95', [
    ["howard-eisley", "Howard Eisley", 'PG', "1994 #30 Pick"],
    ["askia-jones", "Askia Jones", 'SG'],
  ]),
  ...team('NJN', '1994-95', [
    ["yinka-dare", "Yinka Dare", 'C', "1994 #14 Pick"],
  ]),
  ...team('NYK', '1994-95', [
    ["charlie-ward", "Charlie Ward", 'PG', "1994 #26 Pick"],
    ["monty-williams", "Monty Williams", 'SF', "1994 #24 Pick"],
  ]),
  ...team('ORL', '1994-95', [
    ["brooks-thompson", "Brooks Thompson", 'PG', "1994 #27 Pick"],
  ]),
  ...team('PHI', '1994-95', [
    ["derrick-alston", "Derrick Alston", 'C', "1994 #33 Pick"],
    ["b-j-tyler", "B.J. Tyler", 'PG', "1994 #20 Pick"],
    ["sharone-wright", "Sharone Wright", 'C', "1994 #6 Pick"],
  ]),
  ...team('PHX', '1994-95', [
    ["antonio-lang", "Antonio Lang", 'SF', "1994 #29 Pick"],
    ["aaron-swinson", "Aaron Swinson", 'SF'],
  ]),
  ...team('SAC', '1994-95', [
    ["michael-smith-02", "Michael Smith", 'PF', "1994 #35 Pick"],
    ["henry-turner", "Henry Turner", 'PF'],
  ]),
  ...team('SAS', '1994-95', [
    ["julius-nwosu", "Julius Nwosu", 'C'],
  ]),
  ...team('SEA', '1994-95', [
    ["dontonio-wingfield", "Dontonio Wingfield", 'SF', "1994 #37 Pick"],
  ]),
  ...team('UTA', '1994-95', [
    ["jamie-watson", "Jamie Watson", 'SF', "1994 #47 Pick"],
  ]),
  ...team('WAS', '1994-95', [
    ["jim-mcilvaine", "Jim McIlvaine", 'C', "1994 #32 Pick"],
    ["anthony-tucker", "Anthony Tucker", 'SF'],
  ]),
  // ===== Arrive in 1995–96 =====
  ...team('ATL', '1995-96', [
    ["donnie-boyce", "Donnie Boyce", 'SG', "1995 #42 Pick"],
    ["alan-henderson", "Alan Henderson", 'PF', "1995 #16 Pick"],
    ["todd-mundt", "Todd Mundt", 'C'],
    ["howard-nathan", "Howard Nathan", 'PG'],
  ]),
  ...team('BOS', '1995-96', [
    ["junior-burrough", "Junior Burrough", 'PF', "1995 #33 Pick"],
    ["charles-claxton", "Charles Claxton", 'C'],
    ["eric-williams", "Eric Williams", 'SF', "1995 #14 Pick"],
  ]),
  ...team('CHA', '1995-96', [
    ["corey-beck", "Corey Beck", 'PG'],
    ["george-zidek", "George Zídek", 'C', "1995 #22 Pick"],
  ]),
  ...team('CHI', '1995-96', [
    ["jason-caffey", "Jason Caffey", 'PF', "1995 #20 Pick"],
  ]),
  ...team('CLE', '1995-96', [
    ["john-amaechi", "John Amaechi", 'PF'],
    ["donny-marshall", "Donny Marshall", 'SF', "1995 #39 Pick"],
    ["bob-sura", "Bob Sura", 'SG', "1995 #17 Pick"],
  ]),
  ...team('DAL', '1995-96', [
    ["loren-meyer", "Loren Meyer", 'C', "1995 #24 Pick"],
    ["cherokee-parks", "Cherokee Parks", 'C', "1995 #12 Pick"],
  ]),
  ...team('DEN', '1995-96', [
    ["rastko-cvetkovic", "Rastko Cvetković", 'C'],
  ]),
  ...team('DET', '1995-96', [
    ["don-reid", "Don Reid", 'PF', "1995 #58 Pick"],
    ["lou-roe", "Lou Roe", 'SF', "1995 #30 Pick"],
  ]),
  ...team('FA', '1995-96', [
    ["melvin-booker", "Melvin Booker", 'PG'],
    ["robert-churchwell", "Robert Churchwell", 'SG'],
    ["anthony-goldwire", "Anthony Goldwire", 'PG'],
    ["thomas-hamilton", "Thomas Hamilton", 'C'],
    ["darryl-johnson", "Darryl Johnson", 'PG'],
    ["voshon-lenard", "Voshon Lenard", 'SG'],
    ["cedric-lewis", "Cedric Lewis", 'C'],
    ["cuonzo-martin", "Cuonzo Martin", 'SG'],
    ["charles-smith-02", "Charles Smith", 'PG'],
    ["larry-sykes", "Larry Sykes", 'PF'],
    ["dwayne-whitfield", "Dwayne Whitfield", 'PF'],
  ]),
  ...team('GSW', '1995-96', [
    ["andrew-declercq", "Andrew DeClercq", 'C', "1995 #34 Pick"],
  ]),
  ...team('HOU', '1995-96', [
    ["alvin-heggs", "Alvin Heggs", 'SF'],
  ]),
  ...team('IND', '1995-96', [
    ["fred-hoiberg", "Fred Hoiberg", 'SG', "1995 #52 Pick"],
  ]),
  ...team('LAC', '1995-96', [
    ["logan-vander-velden", "Logan Vander Velden", 'SF'],
  ]),
  ...team('LAL', '1995-96', [
    ["frankie-king", "Frankie King", 'PG', "1995 #37 Pick"],
  ]),
  ...team('MIA', '1995-96', [
    ["sasha-danilovic", "Sasha Danilović", 'SG'],
    ["terrence-rencher", "Terrence Rencher", 'PG', "1995 #32 Pick (WAS, traded to MIA)"],
    ["kurt-thomas", "Kurt Thomas", 'PF', "1995 #10 Pick"],
  ]),
  ...team('MIL', '1995-96', [
    ["shawn-respert", "Shawn Respert", 'SG', "1995 #8 Pick (POR, traded to MIL)"],
  ]),
  ...team('MIN', '1995-96', [
    ["jerome-allen", "Jerome Allen", 'SG', "1995 #49 Pick"],
    ["marques-bragg", "Marques Bragg", 'PF'],
    ["mark-davis", "Mark Davis", 'SF', "1995 #48 Pick"],
    ["kevin-garnett", "Kevin Garnett", 'SF', "1995 #5 Pick"],
  ]),
  ...team('ORL', '1995-96', [
    ["david-vaughn", "David Vaughn", 'PF', "1995 #25 Pick"],
  ]),
  ...team('PHX', '1995-96', [
    ["mario-bennett", "Mario Bennett", 'SF', "1995 #27 Pick"],
    ["chris-carr", "Chris Carr", 'SG', "1995 #56 Pick"],
    ["john-coker", "John Coker", 'C'],
    ["stefano-rusconi", "Stefano Rusconi", 'PF'],
  ]),
  ...team('POR', '1995-96', [
    ["randolph-childress", "Randolph Childress", 'PG', "1995 #19 Pick (DET, traded to POR)"],
  ]),
  ...team('SAC', '1995-96', [
    ["tyus-edney", "Tyus Edney", 'PG', "1995 #47 Pick"],
    ["clint-mcdaniel", "Clint McDaniel", 'SG'],
    ["corliss-williamson", "Corliss Williamson", 'SF', "1995 #13 Pick"],
  ]),
  ...team('SAS', '1995-96', [
    ["cory-alexander", "Cory Alexander", 'PG', "1995 #29 Pick"],
  ]),
  ...team('SEA', '1995-96', [
    ["sherell-ford", "Sherell Ford", 'SF', "1995 #26 Pick"],
  ]),
  ...team('TOR', '1995-96', [
    ["vincenzo-esposito", "Vincenzo Esposito", 'PG'],
    ["jimmy-king", "Jimmy King", 'SG', "1995 #35 Pick"],
    ["martin-lewis", "Martin Lewis", 'SF', "1995 #50 Pick (GSW, traded to TOR)"],
  ]),
  ...team('UTA', '1995-96', [
    ["greg-ostertag", "Greg Ostertag", 'C', "1995 #28 Pick"],
    ["andy-toolson", "Andy Toolson", 'SF'],
  ]),
  ...team('VAN', '1995-96', [
    ["ashraf-amaya", "Ashraf Amaya", 'PF'],
    ["rich-manning", "Rich Manning", 'PF'],
    ["lawrence-moten", "Lawrence Moten", 'SG', "1995 #36 Pick"],
  ]),
  ...team('WAS', '1995-96', [
    ["jeff-webster", "Jeff Webster", 'SF'],
  ]),
  // ===== Arrive in 1996–97 =====
  ...team('ATL', '1996-97', [
    ["priest-lauderdale", "Priest Lauderdale", 'C', "1996 #28 Pick"],
  ]),
  ...team('BOS', '1996-97', [
    ["nate-driggers", "Nate Driggers", 'SG'],
    ["steve-hamer", "Steve Hamer", 'C', "1996 #38 Pick"],
    ["brett-szabo", "Brett Szabo", 'C'],
    ["antoine-walker", "Antoine Walker", 'PF', "1996 #6 Pick"],
  ]),
  ...team('CHA', '1996-97', [
    ["tony-delk", "Tony Delk", 'PG', "1996 #16 Pick"],
    ["malik-rose", "Malik Rose", 'PF', "1996 #44 Pick"],
  ]),
  ...team('CHI', '1996-97', [
    ["matt-steigenga", "Matt Steigenga", 'SF'],
  ]),
  ...team('CLE', '1996-97', [
    ["reggie-geary", "Reggie Geary", 'PG', "1996 #56 Pick"],
    ["vitaly-potapenko", "Vitaly Potapenko", 'C', "1996 #12 Pick"],
    ["shawnelle-scott", "Shawnelle Scott", 'C'],
  ]),
  ...team('DAL', '1996-97', [
    ["erick-strickland", "Erick Strickland", 'SG'],
    ["samaki-walker", "Samaki Walker", 'PF', "1996 #9 Pick"],
  ]),
  ...team('DEN', '1996-97', [
    ["darvin-ham", "Darvin Ham", 'SF'],
    ["jeff-mcinnis", "Jeff McInnis", 'PG', "1996 #37 Pick"],
  ]),
  ...team('DET', '1996-97', [
    ["jerome-williams", "Jerome Williams", 'PF', "1996 #26 Pick"],
  ]),
  ...team('FA', '1996-97', [
    ["dexter-boney", "Dexter Boney", 'SG'],
    ["jimmy-carruth", "Jimmy Carruth", 'PF'],
    ["jamie-feick", "Jamie Feick", 'C'],
    ["devin-gray", "Devin Gray", 'PF'],
    ["evric-gray", "Evric Gray", 'SF'],
    ["michael-hawkins", "Michael Hawkins", 'PG'],
    ["john-long", "John Long", 'SG'],
    ["gaylon-nickerson", "Gaylon Nickerson", 'SG'],
    ["moochie-norris", "Moochie Norris", 'PG'],
    ["jason-sasser", "Jason Sasser", 'SF'],
    ["stevin-smith", "Stevin Smith", 'SG'],
  ]),
  ...team('GSW', '1996-97', [
    ["todd-fuller", "Todd Fuller", 'C', "1996 #11 Pick"],
    ["ray-owes", "Ray Owes", 'PF'],
  ]),
  ...team('HOU', '1996-97', [
    ["emanual-davis", "Emanual Davis", 'PG'],
    ["randy-livingston", "Randy Livingston", 'PG', "1996 #42 Pick"],
    ["matt-maloney", "Matt Maloney", 'PG'],
    ["joe-stephens", "Joe Stephens", 'PF'],
  ]),
  ...team('IND', '1996-97', [
    ["erick-dampier", "Erick Dampier", 'C', "1996 #10 Pick"],
    ["brent-scott", "Brent Scott", 'PF'],
  ]),
  ...team('LAL', '1996-97', [
    ["derek-fisher", "Derek Fisher", 'PG', "1996 #24 Pick"],
  ]),
  ...team('MIA', '1996-97', [
    ["martin-muursepp", "Martin Müürsepp", 'PF', "1996 #25 Pick (UTA, traded to MIA)"],
    ["james-scott", "James Scott", 'SF'],
  ]),
  ...team('MIN', '1996-97', [
    ["dean-garrett", "Dean Garrett", 'C'],
    ["shane-heal", "Shane Heal", 'PG'],
  ]),
  ...team('NJN', '1996-97', [
    ["kerry-kittles", "Kerry Kittles", 'SG', "1996 #8 Pick"],
  ]),
  ...team('NYK', '1996-97', [
    ["walter-mccarty", "Walter McCarty", 'PF', "1996 #19 Pick"],
    ["john-wallace", "John Wallace", 'SF', "1996 #18 Pick"],
  ]),
  ...team('ORL', '1996-97', [
    ["brian-evans", "Brian Evans", 'SF', "1996 #27 Pick"],
    ["amal-mccaskill", "Amal McCaskill", 'C', "1996 #49 Pick"],
  ]),
  ...team('PHI', '1996-97', [
    ["mark-bradtke", "Mark Bradtke", 'C'],
    ["mark-hendrickson", "Mark Hendrickson", 'PF', "1996 #31 Pick"],
    ["allen-iverson", "Allen Iverson", 'PG', "1996 #1 Pick"],
  ]),
  ...team('PHX', '1996-97', [
    ["ben-davis", "Ben Davis", 'PF', "1996 #43 Pick"],
    ["horacio-llamas", "Horacio Llamas", 'C'],
  ]),
  ...team('POR', '1996-97', [
    ["marcus-brown", "Marcus Brown", 'PG', "1996 #46 Pick"],
    ["aleksandar-djordjevic", "Aleksandar Djordjevic", 'SG'],
  ]),
  ...team('SAC', '1996-97', [
    ["kevin-salvadori", "Kevin Salvadori", 'C'],
  ]),
  ...team('TOR', '1996-97', [
    ["marcus-camby", "Marcus Camby", 'C', "1996 #2 Pick"],
    ["donald-whiteside", "Donald Whiteside", 'PG'],
  ]),
  ...team('UTA', '1996-97', [
    ["shandon-anderson", "Shandon Anderson", 'SG', "1996 #54 Pick"],
    ["ruben-nembhard", "Ruben Nembhard", 'SG'],
  ]),
  ...team('VAN', '1996-97', [
    ["chris-robinson", "Chris Robinson", 'SG', "1996 #51 Pick"],
    ["roy-rogers", "Roy Rogers", 'PF', "1996 #22 Pick"],
  ]),
  // ===== Arrive in 1997–98 =====
  ...team('ATL', '1997-98', [
    ["drew-barry", "Drew Barry", 'PG'],
    ["chris-crawford", "Chris Crawford", 'PF', "1997 #51 Pick"],
    ["ed-gray", "Ed Gray", 'SG', "1997 #22 Pick"],
  ]),
  ...team('BOS', '1997-98', [
    ["dontae-jones", "Dontae' Jones", 'SF'],
    ["john-thomas", "John Thomas", 'PF', "1997 #25 Pick (NYK, traded to BOS)"],
  ]),
  ...team('CHA', '1997-98', [
    ["tony-farmer", "Tony Farmer", 'C'],
    ["travis-williams", "Travis Williams", 'SF'],
  ]),
  ...team('CHI', '1997-98', [
    ["keith-booth", "Keith Booth", 'SF', "1997 #28 Pick"],
    ["rusty-larue", "Rusty LaRue", 'PG'],
  ]),
  ...team('CLE', '1997-98', [
    ["cedric-henderson", "Cedric Henderson", 'SF', "1997 #45 Pick"],
    ["zydrunas-ilgauskas", "Zydrunas Ilgauskas", 'C'],
  ]),
  ...team('DAL', '1997-98', [
    ["chris-anstey", "Chris Anstey", 'C', "1997 #18 Pick (POR, traded to DAL)"],
    ["kevin-ollie", "Kevin Ollie", 'PG'],
    ["bubba-wells", "Bubba Wells", 'SG', "1997 #35 Pick"],
  ]),
  ...team('DEN', '1997-98', [
    ["danny-fortson", "Danny Fortson", 'PF', "1997 #10 Pick (MIL, traded to DEN)"],
    ["bobby-jackson", "Bobby Jackson", 'PG', "1997 #23 Pick (SEA, traded to DEN)"],
    ["eric-washington", "Eric Washington", 'SG', "1997 #47 Pick (ORL, traded to DEN)"],
  ]),
  ...team('DET', '1997-98', [
    ["charles-o-bannon", "Charles O'Bannon", 'SG', "1997 #32 Pick"],
    ["scot-pollard", "Scot Pollard", 'C', "1997 #19 Pick"],
  ]),
  ...team('FA', '1997-98', [
    ["rick-brunson", "Rick Brunson", 'PG'],
    ["william-cunningham", "William Cunningham", 'C'],
    ["kiwane-lemorris-garris", "Kiwane Garris", 'SG'],
    ["reggie-hanson", "Reggie Hanson", 'SF'],
    ["michael-mcdonald", "Michael McDonald", 'C'],
    ["brandon-williams", "Brandon Williams", 'SG'],
  ]),
  ...team('GSW', '1997-98', [
    ["adonal-foyle", "Adonal Foyle", 'C', "1997 #8 Pick"],
  ]),
  ...team('HOU', '1997-98', [
    ["rodrick-rhodes", "Rodrick Rhodes", 'SF', "1997 #24 Pick"],
  ]),
  ...team('IND', '1997-98', [
    ["etdrick-bohannon", "Etdrick Bohannon", 'PF'],
    ["austin-croshere", "Austin Croshere", 'PF', "1997 #12 Pick"],
    ["mark-pope", "Mark Pope", 'SF'],
  ]),
  ...team('LAC', '1997-98', [
    ["keith-closs", "Keith Closs", 'C'],
    ["james-collins", "James Collins", 'SG', "1997 #37 Pick (PHI, traded to LAC)"],
    ["maurice-taylor", "Maurice Taylor", 'PF', "1997 #14 Pick"],
  ]),
  ...team('LAL', '1997-98', [
    ["shea-seals", "Shea Seals", 'SG'],
  ]),
  ...team('MIA', '1997-98', [
    ["charles-smith-04", "Charles Smith", 'SG', "1997 #26 Pick"],
  ]),
  ...team('MIL', '1997-98', [
    ["jerald-honeycutt", "Jerald Honeycutt", 'PF', "1997 #39 Pick"],
    ["jeff-nordgaard", "Jeff Nordgaard", 'PF'],
  ]),
  ...team('MIN', '1997-98', [
    ["dejuan-wheat", "DeJuan Wheat", 'PG', "1997 #52 Pick (LAL, traded to MIN)"],
  ]),
  ...team('NJN', '1997-98', [
    ["keith-van-horn", "Keith Van Horn", 'PF', "1997 #2 Pick (PHI, traded to NJN)"],
  ]),
  ...team('ORL', '1997-98', [
    ["jason-lawson", "Jason Lawson", 'C', "1997 #42 Pick (DEN, traded to ORL)"],
    ["johnny-taylor", "Johnny Taylor", 'SF', "1997 #17 Pick"],
  ]),
  ...team('PHI', '1997-98', [
    ["anthony-parker", "Anthony Parker", 'SG', "1997 #21 Pick (NJN, traded to PHI)"],
    ["kebu-stewart", "Kebu Stewart", 'PF', "1997 #36 Pick"],
    ["tim-thomas", "Tim Thomas", 'SF', "1997 #7 Pick (NJN, traded to PHI)"],
  ]),
  ...team('PHX', '1997-98', [
    ["marko-milic", "Marko Milič", 'SF', "1997 #34 Pick (PHI, traded to PHX)"],
  ]),
  ...team('SAC', '1997-98', [
    ["tariq-abdul-wahad", "Tariq Abdul-Wahad", 'SG', "1997 #11 Pick"],
    ["lawrence-funderburke", "Lawrence Funderburke", 'PF'],
    ["derek-grimm", "Derek Grimm", 'SF'],
    ["anthony-johnson", "Anthony Johnson", 'PG', "1997 #40 Pick"],
    ["michael-stewart", "Michael Stewart", 'C'],
  ]),
  ...team('SAS', '1997-98', [
    ["tim-duncan", "Tim Duncan", 'PF', "1997 #1 Pick"],
  ]),
  ...team('SEA', '1997-98', [
    ["james-cotton", "James Cotton", 'SG', "1997 #33 Pick (DEN, traded to SEA)"],
  ]),
  ...team('TOR', '1997-98', [
    ["chris-garner", "Chris Garner", 'PG'],
    ["ed-stokes", "Ed Stokes", 'C'],
  ]),
  ...team('UTA', '1997-98', [
    ["troy-hudson", "Troy Hudson", 'PG'],
    ["jacque-vaughn", "Jacque Vaughn", 'PG', "1997 #27 Pick"],
  ]),
  ...team('VAN', '1997-98', [
    ["antonio-daniels", "Antonio Daniels", 'SG', "1997 #4 Pick"],
  ]),
  ...team('WAS', '1997-98', [
    ["god-shammgod", "God Shammgod", 'PG', "1997 #46 Pick"],
  ]),
  // ===== Arrive in 1998–99 =====
  ...team('ATL', '1998-99', [
    ["roshown-mcleod", "Roshown McLeod", 'SF', "1998 #20 Pick"],
    ["jeff-sheppard", "Jeff Sheppard", 'SG'],
    ["shammond-williams", "Shammond Williams", 'PG', "1998 #34 Pick (CHI, traded to ATL)"],
  ]),
  ...team('BOS', '1998-99', [
    ["paul-pierce", "Paul Pierce", 'SF', "1998 #10 Pick"],
  ]),
  ...team('CHI', '1998-99', [
    ["corey-benjamin", "Corey Benjamin", 'PG', "1998 #28 Pick"],
    ["cory-carr", "Cory Carr", 'SG', "1998 #49 Pick (ATL, traded to CHI)"],
    ["kornel-david", "Kornél Dávid", 'SF'],
    ["charles-jones-03", "Charles Jones", 'SG'],
  ]),
  ...team('CLE', '1998-99', [
    ["ryan-stack", "Ryan Stack", 'PF', "1998 #48 Pick"],
  ]),
  ...team('DAL', '1998-99', [
    ["bruno-sundov", "Bruno Šundov", 'C', "1998 #35 Pick"],
  ]),
  ...team('DEN', '1998-99', [
    ["keon-clark", "Keon Clark", 'C', "1998 #13 Pick (ORL, traded to DEN)"],
    ["kelly-mccarty", "Kelly McCarty", 'SG'],
    ["tyson-wheeler", "Tyson Wheeler", 'PG', "1998 #47 Pick (TOR, traded to DEN)"],
  ]),
  ...team('DET', '1998-99', [
    ["mikki-moore", "Mikki Moore", 'C'],
    ["korleone-young", "Korleone Young", 'SF', "1998 #40 Pick"],
  ]),
  ...team('FA', '1998-99', [
    ["marlon-garnett", "Marlon Garnett", 'PG'],
    ["damon-jones", "Damon Jones", 'PG'],
    ["alvin-sims", "Alvin Sims", 'SG'],
  ]),
  ...team('HOU', '1998-99', [
    ["bryce-drew", "Bryce Drew", 'PG', "1998 #16 Pick"],
    ["cuttino-mobley", "Cuttino Mobley", 'PG', "1998 #41 Pick"],
  ]),
  ...team('IND', '1998-99', [
    ["al-harrington", "Al Harrington", 'PF', "1998 #25 Pick"],
  ]),
  ...team('LAC', '1998-99', [
    ["tyrone-nesby", "Tyrone Nesby", 'SF'],
    ["michael-olowokandi", "Michael Olowokandi", 'C', "1998 #1 Pick"],
    ["brian-skinner", "Brian Skinner", 'PF', "1998 #22 Pick"],
  ]),
  ...team('LAL', '1998-99', [
    ["sam-jacobson", "Sam Jacobson", 'PG', "1998 #26 Pick"],
    ["ruben-patterson", "Ruben Patterson", 'SF', "1998 #31 Pick"],
  ]),
  ...team('MIN', '1998-99', [
    ["paul-grant", "Paul Grant", 'C'],
    ["rasho-nesterovic", "Rasho Nesterović", 'C', "1998 #17 Pick"],
    ["andrae-patterson", "Andrae Patterson", 'PF', "1998 #46 Pick"],
    ["trevor-winter", "Trevor Winter", 'C'],
  ]),
  ...team('NJN', '1998-99', [
    ["earl-boykins", "Earl Boykins", 'PG'],
  ]),
  ...team('ORL', '1998-99', [
    ["michael-doleac", "Michael Doleac", 'C', "1998 #12 Pick"],
    ["matt-harpring", "Matt Harpring", 'SF', "1998 #15 Pick"],
    ["jonathan-kerner", "Jonathan Kerner", 'C'],
    ["miles-simon", "Miles Simon", 'SG', "1998 #42 Pick"],
  ]),
  ...team('PHI', '1998-99', [
    ["casey-shaw", "Casey Shaw", 'C', "1998 #37 Pick"],
  ]),
  ...team('PHX', '1998-99', [
    ["toby-bailey", "Toby Bailey", 'SG', "1998 #45 Pick (LAL, traded to PHX)"],
    ["gerald-brown", "Gerald Brown", 'SG'],
  ]),
  ...team('POR', '1998-99', [
    ["bonzi-wells", "Bonzi Wells", 'SF', "1998 #11 Pick (DET, traded to POR)"],
  ]),
  ...team('SAC', '1998-99', [
    ["peter-aluma", "Peter Aluma", 'C'],
    ["jerome-james", "Jerome James", 'C', "1998 #36 Pick"],
    ["peja-stojakovic", "Peja Stojaković", 'SF'],
  ]),
  ...team('SAS', '1998-99', [
    ["gerard-king", "Gerard King", 'SF'],
  ]),
  ...team('SEA', '1998-99', [
    ["rashard-lewis", "Rashard Lewis", 'SF', "1998 #32 Pick"],
    ["jelani-mccoy", "Jelani McCoy", 'C', "1998 #33 Pick"],
    ["vladimir-stepania", "Vladimir Stepania", 'C', "1998 #27 Pick"],
  ]),
  ...team('TOR', '1998-99', [
    ["mark-baker", "Mark Baker", 'PG'],
    ["sean-marks", "Sean Marks", 'PF', "1998 #44 Pick (NYK, traded to TOR)"],
  ]),
  ...team('VAN', '1998-99', [
    ["j-r-henderson", "J.R. Henderson", 'SF', "1998 #56 Pick"],
    ["felipe-lopez", "Felipe López", 'SG', "1998 #24 Pick (SAS, traded to VAN)"],
    ["makhtar-n-diaye", "Makhtar N'Diaye", 'PF'],
  ]),
  ...team('WAS', '1998-99', [
    ["randell-jackson", "Randell Jackson", 'PF'],
    ["jahidi-white", "Jahidi White", 'PF', "1998 #43 Pick"],
  ]),
  // ===== Arrive in 1999–00 =====
  ...team('ATL', '1999-00', [
    ["cal-bowdler", "Cal Bowdler", 'SF', "1999 #17 Pick"],
    ["dion-glover", "Dion Glover", 'SG', "1999 #20 Pick"],
    ["jason-terry", "Jason Terry", 'PG', "1999 #10 Pick"],
  ]),
  ...team('BOS', '1999-00', [
    ["adrian-griffin", "Adrian Griffin", 'SG'],
    ["wayne-turner", "Wayne Turner", 'PG'],
  ]),
  ...team('CHA', '1999-00', [
    ["baron-davis", "Baron Davis", 'PG', "1999 #3 Pick"],
    ["derek-hood", "Derek Hood", 'PF'],
    ["jason-miskiri", "Jason Miskiri", 'PG'],
    ["eddie-robinson", "Eddie Robinson", 'SF'],
  ]),
  ...team('CHI', '1999-00', [
    ["lari-ketner", "Lari Ketner", 'PF', "1999 #49 Pick"],
    ["michael-ruffin", "Michael Ruffin", 'PF', "1999 #32 Pick"],
    ["dedric-willoughby", "Dedric Willoughby", 'PG'],
  ]),
  ...team('CLE', '1999-00', [
    ["a-j-bramlett", "A.J. Bramlett", 'C', "1999 #39 Pick"],
    ["trajan-langdon", "Trajan Langdon", 'SG', "1999 #11 Pick"],
  ]),
  ...team('DAL', '1999-00', [
    ["greg-buckner", "Greg Buckner", 'SG'],
  ]),
  ...team('DEN', '1999-00', [
    ["ryan-bowen", "Ryan Bowen", 'SF'],
    ["chris-herren", "Chris Herren", 'PG', "1999 #33 Pick"],
    ["james-posey", "James Posey", 'SF', "1999 #18 Pick"],
  ]),
  ...team('DET', '1999-00', [
    ["jermaine-jackson", "Jermaine Jackson", 'SG'],
  ]),
  ...team('FA', '1999-00', [
    ["ira-bowman", "Ira Bowman", 'SG'],
    ["rick-hughes", "Rick Hughes", 'PF'],
    ["jamel-thomas", "Jamel Thomas", 'SF'],
  ]),
  ...team('GSW', '1999-00', [
    ["vonteego-cummings", "Vonteego Cummings", 'PG', "1999 #26 Pick (IND, traded to GSW)"],
    ["tim-young", "Tim Young", 'C', "1999 #56 Pick"],
  ]),
  ...team('HOU', '1999-00', [
    ["kenny-thomas", "Kenny Thomas", 'PF', "1999 #22 Pick"],
  ]),
  ...team('IND', '1999-00', [
    ["jonathan-bender", "Jonathan Bender", 'SF', "1999 #5 Pick (TOR, traded to IND)"],
    ["jeff-foster", "Jeff Foster", 'C', "1999 #21 Pick (GSW, traded to IND)"],
  ]),
  ...team('LAC', '1999-00', [
    ["lamar-odom", "Lamar Odom", 'SF', "1999 #4 Pick"],
  ]),
  ...team('LAL', '1999-00', [
    ["john-celestand", "John Celestand", 'PG', "1999 #30 Pick"],
    ["devean-george", "Devean George", 'SF', "1999 #23 Pick"],
  ]),
  ...team('MIA', '1999-00', [
    ["rodney-buford", "Rodney Buford", 'SG', "1999 #53 Pick"],
    ["anthony-carter", "Anthony Carter", 'PG'],
    ["tim-james", "Tim James", 'SF', "1999 #25 Pick"],
    ["harold-jamison", "Harold Jamison", 'PF'],
  ]),
  ...team('MIL', '1999-00', [
    ["rafer-alston", "Rafer Alston", 'PG'],
  ]),
  ...team('MIN', '1999-00', [
    ["william-avery", "William Avery", 'PG', "1999 #14 Pick"],
    ["wally-szczerbiak", "Wally Szczerbiak", 'SF', "1999 #6 Pick"],
  ]),
  ...team('NJN', '1999-00', [
    ["evan-eschmeyer", "Evan Eschmeyer", 'C', "1999 #34 Pick"],
  ]),
  ...team('NYK', '1999-00', [
    ["demarco-johnson", "DeMarco Johnson", 'PF'],
    ["mirsad-turkcan", "Mirsad Türkcan", 'PF'],
  ]),
  ...team('ORL', '1999-00', [
    ["corey-maggette", "Corey Maggette", 'SF', "1999 #13 Pick (SEA, traded to ORL)"],
  ]),
  ...team('PHI', '1999-00', [
    ["jumaine-jones", "Jumaine Jones", 'SF', "1999 #27 Pick (ATL, traded to PHI)"],
    ["todd-macculloch", "Todd MacCulloch", 'C', "1999 #47 Pick"],
  ]),
  ...team('PHX', '1999-00', [
    ["shawn-marion", "Shawn Marion", 'SF', "1999 #9 Pick"],
  ]),
  ...team('SAC', '1999-00', [
    ["ryan-robertson", "Ryan Robertson", 'SG', "1999 #45 Pick"],
  ]),
  ...team('SAS', '1999-00', [
    ["derrick-dial", "Derrick Dial", 'SG'],
  ]),
  ...team('SEA', '1999-00', [
    ["lazaro-borrell", "Lazaro Borrell", 'SF'],
  ]),
  ...team('TOR', '1999-00', [
    ["aleksandar-radojevic", "Aleksandar Radojević", 'C', "1999 #12 Pick"],
  ]),
  ...team('UTA', '1999-00', [
    ["quincy-lewis", "Quincy Lewis", 'SG', "1999 #19 Pick"],
    ["scott-padgett", "Scott Padgett", 'PF', "1999 #28 Pick"],
  ]),
  ...team('VAN', '1999-00', [
    ["obinna-ekezie", "Obinna Ekezie", 'PF', "1999 #37 Pick"],
    ["milt-palacio", "Milt Palacio", 'PG'],
  ]),
  ...team('WAS', '1999-00', [
    ["calvin-booth", "Calvin Booth", 'C', "1999 #35 Pick"],
    ["richard-hamilton", "Richard Hamilton", 'SG', "1999 #7 Pick"],
    ["laron-profit", "Laron Profit", 'SG', "1999 #38 Pick (ORL, traded to WAS)"],
  ]),
  // ===== Arrive in 2000–01 =====
  ...team('ATL', '2000-01', [
    ["dermarr-johnson", "DerMarr Johnson", 'SF', "2000 #6 Pick"],
    ["hanno-mottola", "Hanno Möttölä", 'SF', "2000 #40 Pick"],
    ["pepe-sanchez", "Pepe Sánchez", 'PG'],
  ]),
  ...team('BOS', '2000-01', [
    ["mark-blount", "Mark Blount", 'C'],
    ["jerome-moiso", "Jérôme Moïso", 'C', "2000 #11 Pick"],
  ]),
  ...team('CHA', '2000-01', [
    ["jamaal-magloire", "Jamaal Magloire", 'C', "2000 #19 Pick"],
    ["lee-nailon", "Lee Nailon", 'SF'],
    ["terrance-roberson", "Terrance Roberson", 'SF'],
  ]),
  ...team('CHI', '2000-01', [
    ["dalibor-bagaric", "Dalibor Bagarić", 'C', "2000 #24 Pick"],
    ["jamal-crawford", "Jamal Crawford", 'PG', "2000 #8 Pick (CLE, traded to CHI)"],
    ["khalid-el-amin", "Khalid El-Amin", 'PG', "2000 #34 Pick"],
    ["marcus-fizer", "Marcus Fizer", 'PF', "2000 #4 Pick"],
    ["steve-goodrich", "Steve Goodrich", 'PF'],
    ["a-j-guyton", "A.J. Guyton", 'PG', "2000 #32 Pick"],
    ["dragan-tarlac", "Dragan Tarlać", 'C'],
    ["jake-voskuhl", "Jake Voskuhl", 'C', "2000 #33 Pick"],
  ]),
  ...team('CLE', '2000-01', [
    ["chris-mihm", "Chris Mihm", 'C', "2000 #7 Pick (CHI, traded to CLE)"],
  ]),
  ...team('DAL', '2000-01', [
    ["courtney-alexander", "Courtney Alexander", 'PG', "2000 #13 Pick (ORL, traded to DAL)"],
    ["donnell-harvey", "Donnell Harvey", 'PF', "2000 #22 Pick (NYK, traded to DAL)"],
    ["eduardo-najera", "Eduardo Nájera", 'PF', "2000 #38 Pick (HOU, traded to DAL)"],
    ["wang-zhizhi", "Wang Zhizhi", 'C'],
  ]),
  ...team('DEN', '2000-01', [
    ["dan-mcclintock", "Dan McClintock", 'C', "2000 #53 Pick"],
  ]),
  ...team('DET', '2000-01', [
    ["brian-cardinal", "Brian Cardinal", 'PF', "2000 #44 Pick"],
    ["mateen-cleaves", "Mateen Cleaves", 'PG', "2000 #14 Pick"],
  ]),
  ...team('FA', '2000-01', [
    ["raja-bell", "Raja Bell", 'SG'],
    ["sean-colson", "Sean Colson", 'PG'],
    ["eddie-gill", "Eddie Gill", 'PG'],
    ["art-long", "Art Long", 'PF'],
    ["andy-panko", "Andy Panko", 'SF'],
    ["david-vanterpool", "David Vanterpool", 'PG'],
  ]),
  ...team('GSW', '2000-01', [
    ["marc-jackson", "Marc Jackson", 'C'],
    ["chris-porter", "Chris Porter", 'SF', "2000 #55 Pick"],
  ]),
  ...team('HOU', '2000-01', [
    ["jason-collier", "Jason Collier", 'C', "2000 #15 Pick (MIL, traded to HOU)"],
    ["dan-langhi", "Dan Langhi", 'SF', "2000 #31 Pick (DAL, traded to HOU)"],
  ]),
  ...team('LAC', '2000-01', [
    ["keyon-dooling", "Keyon Dooling", 'PG', "2000 #10 Pick (ORL, traded to LAC)"],
    ["zendon-hamilton", "Zendon Hamilton", 'C'],
    ["quentin-richardson", "Quentin Richardson", 'SG', "2000 #18 Pick"],
  ]),
  ...team('LAL', '2000-01', [
    ["mark-madsen", "Mark Madsen", 'PF', "2000 #29 Pick"],
    ["stanislav-medvedenko", "Stanislav Medvedenko", 'PF'],
    ["mike-penberthy", "Mike Penberthy", 'PG'],
  ]),
  ...team('MIA', '2000-01', [
    ["eddie-house", "Eddie House", 'PG', "2000 #37 Pick"],
    ["jamal-robinson", "Jamal Robinson", 'SF'],
  ]),
  ...team('MIL', '2000-01', [
    ["jason-hart", "Jason Hart", 'PG', "2000 #49 Pick"],
    ["joel-przybilla", "Joel Przybilla", 'C', "2000 #9 Pick (HOU, traded to MIL)"],
    ["michael-redd", "Michael Redd", 'SG', "2000 #43 Pick"],
  ]),
  ...team('NJN', '2000-01', [
    ["stephen-jackson", "Stephen Jackson", 'SF'],
    ["kenyon-martin", "Kenyon Martin", 'PF', "2000 #1 Pick"],
    ["soumaila-samake", "Soumaila Samake", 'C', "2000 #36 Pick"],
  ]),
  ...team('NYK', '2000-01', [
    ["lavor-postell", "Lavor Postell", 'SG', "2000 #39 Pick"],
  ]),
  ...team('ORL', '2000-01', [
    ["mike-miller", "Mike Miller", 'SF', "2000 #5 Pick"],
  ]),
  ...team('PHX', '2000-01', [
    ["ruben-garces", "Rubén Garcés", 'PF'],
    ["paul-mcpherson", "Paul McPherson", 'PG'],
    ["daniel-santiago", "Daniel Santiago", 'C'],
    ["jake-tsakalidis", "Jake Tsakalidis", 'C', "2000 #25 Pick"],
  ]),
  ...team('POR', '2000-01', [
    ["erick-barkley", "Erick Barkley", 'PG', "2000 #28 Pick"],
  ]),
  ...team('SAC', '2000-01', [
    ["jabari-smith", "Jabari Smith", 'C', "2000 #45 Pick"],
    ["hedo-turkoglu", "Hedo Türkoğlu", 'SF', "2000 #16 Pick"],
  ]),
  ...team('SAS', '2000-01', [
    ["ira-newble", "Ira Newble", 'SF'],
  ]),
  ...team('SEA', '2000-01', [
    ["desmond-mason", "Desmond Mason", 'SF', "2000 #17 Pick"],
    ["olumide-oyedeji", "Olumide Oyedeji", 'C', "2000 #42 Pick"],
    ["ruben-wolkowyski", "Rubén Wolkowyski", 'PF'],
  ]),
  ...team('TOR', '2000-01', [
    ["garth-joseph", "Garth Joseph", 'C'],
    ["mamadou-n-diaye", "Mamadou N'Diaye", 'C', "2000 #26 Pick (DEN, traded to TOR)"],
    ["morris-peterson", "Morris Peterson", 'SG', "2000 #21 Pick"],
  ]),
  ...team('UTA', '2000-01', [
    ["deshawn-stevenson", "DeShawn Stevenson", 'SG', "2000 #23 Pick"],
  ]),
  ...team('VAN', '2000-01', [
    ["stromile-swift", "Stromile Swift", 'PF', "2000 #2 Pick"],
  ]),
  ...team('WAS', '2000-01', [
    ["mike-smith", "Mike Smith", 'SF', "2000 #35 Pick"],
  ]),
  // ===== Arrive in 2001–02 =====
  ...team('BOS', '2001-02', [
    ["kedrick-brown", "Kedrick Brown", 'SF', "2001 #11 Pick"],
    ["joseph-forte", "Joseph Forte", 'SG', "2001 #21 Pick"],
    ["joe-johnson", "Joe Johnson", 'SG', "2001 #10 Pick"],
  ]),
  ...team('CHA', '2001-02', [
    ["kirk-haston", "Kirk Haston", 'PF', "2001 #16 Pick"],
  ]),
  ...team('CHI', '2001-02', [
    ["eddy-curry", "Eddy Curry", 'C', "2001 #4 Pick"],
    ["trenton-hassell", "Trenton Hassell", 'SG', "2001 #30 Pick"],
  ]),
  ...team('CLE', '2001-02', [
    ["desagana-diop", "DeSagana Diop", 'C', "2001 #8 Pick"],
    ["jeff-trepagnier", "Jeff Trepagnier", 'SG', "2001 #36 Pick"],
  ]),
  ...team('DEN', '2001-02', [
    ["mengke-bateer", "Mengke Bateer", 'C'],
    ["kenny-satterfield", "Kenny Satterfield", 'PG', "2001 #54 Pick (DAL, traded to DEN)"],
  ]),
  ...team('DET', '2001-02', [
    ["zeljko-rebraca", "Željko Rebrača", 'C'],
    ["ratko-varda", "Ratko Varda", 'C'],
    ["rodney-white", "Rodney White", 'SF', "2001 #9 Pick"],
  ]),
  ...team('FA', '2001-02', [
    ["chris-andersen", "Chris Andersen", 'C'],
    ["isaac-fontaine", "Isaac Fontaine", 'SG'],
    ["tremaine-fowlkes", "Tremaine Fowlkes", 'SF'],
    ["ansu-sesay", "Ansu Sesay", 'SF'],
    ["leon-smith", "Leon Smith", 'C'],
  ]),
  ...team('GSW', '2001-02', [
    ["gilbert-arenas", "Gilbert Arenas", 'PG', "2001 #31 Pick"],
    ["troy-murphy", "Troy Murphy", 'PF', "2001 #14 Pick"],
    ["dean-oliver", "Dean Oliver", 'PG'],
    ["jason-richardson", "Jason Richardson", 'SG', "2001 #5 Pick"],
  ]),
  ...team('HOU', '2001-02', [
    ["tierre-brown", "Tierre Brown", 'SG'],
    ["eddie-griffin", "Eddie Griffin", 'PF', "2001 #7 Pick (NJN, traded to HOU)"],
    ["terence-morris", "Terence Morris", 'SF', "2001 #34 Pick (ATL, traded to HOU)"],
    ["oscar-torres", "Óscar Torres", 'SG'],
  ]),
  ...team('IND', '2001-02', [
    ["jamison-brewer", "Jamison Brewer", 'SG', "2001 #41 Pick"],
    ["primoz-brezec", "Primož Brezec", 'C'],
    ["norm-richardson", "Norm Richardson", 'SG'],
    ["jamaal-tinsley", "Jamaal Tinsley", 'PG', "2001 #27 Pick (VAN, traded to IND)"],
  ]),
  ...team('LAL', '2001-02', [
    ["joe-crispin", "Joe Crispin", 'PG'],
  ]),
  ...team('MIA', '2001-02', [
    ["malik-allen", "Malik Allen", 'PF'],
    ["ernest-brown", "Ernest Brown", 'C'],
    ["tang-hamilton", "Tang Hamilton", 'SF'],
    ["mike-james", "Mike James", 'PG'],
  ]),
  ...team('MIN', '2001-02', [
    ["maurice-evans", "Maurice Evans", 'SG'],
    ["loren-woods", "Loren Woods", 'C', "2001 #46 Pick"],
  ]),
  ...team('NJN', '2001-02', [
    ["brandon-armstrong", "Brandon Armstrong", 'SG', "2001 #23 Pick (HOU, traded to NJN)"],
    ["jason-collins", "Jason Collins", 'C', "2001 #18 Pick (HOU, traded to NJN)"],
    ["richard-jefferson", "Richard Jefferson", 'SF', "2001 #13 Pick (HOU, traded to NJN)"],
    ["brian-scalabrine", "Brian Scalabrine", 'PF', "2001 #35 Pick"],
  ]),
  ...team('ORL', '2001-02', [
    ["steven-hunter", "Steven Hunter", 'C', "2001 #15 Pick"],
    ["jeryl-sasser", "Jeryl Sasser", 'SG', "2001 #22 Pick"],
  ]),
  ...team('PHI', '2001-02', [
    ["damone-brown", "Damone Brown", 'SF', "2001 #37 Pick"],
    ["speedy-claxton", "Speedy Claxton", 'PG'],
    ["samuel-dalembert", "Samuel Dalembert", 'C', "2001 #26 Pick"],
    ["alvin-jones", "Alvin Jones", 'C', "2001 #57 Pick"],
  ]),
  ...team('PHX', '2001-02', [
    ["charlie-bell", "Charlie Bell", 'SG'],
    ["alton-ford", "Alton Ford", 'PF', "2001 #51 Pick"],
  ]),
  ...team('POR', '2001-02', [
    ["ruben-boumtje-boumtje", "Ruben Boumtje-Boumtje", 'C', "2001 #50 Pick"],
    ["zach-randolph", "Zach Randolph", 'PF', "2001 #19 Pick"],
  ]),
  ...team('SAC', '2001-02', [
    ["gerald-wallace", "Gerald Wallace", 'SF', "2001 #25 Pick"],
  ]),
  ...team('SAS', '2001-02', [
    ["tony-parker", "Tony Parker", 'PG', "2001 #28 Pick"],
  ]),
  ...team('SEA', '2001-02', [
    ["predrag-drobnjak", "Predrag Drobnjak", 'C'],
    ["vladimir-radmanovic", "Vladimir Radmanović", 'PF', "2001 #12 Pick"],
    ["earl-watson", "Earl Watson", 'PG', "2001 #40 Pick"],
  ]),
  ...team('TOR', '2001-02', [
    ["carlos-arroyo", "Carlos Arroyo", 'PG'],
    ["michael-bradley", "Michael Bradley", 'PF', "2001 #17 Pick"],
  ]),
  ...team('UTA', '2001-02', [
    ["jarron-collins", "Jarron Collins", 'C', "2001 #53 Pick"],
    ["andrei-kirilenko", "Andrei Kirilenko", 'SF'],
  ]),
  ...team('VAN', '2001-02', [
    ["shane-battier", "Shane Battier", 'SF', "2001 #6 Pick"],
    ["antonis-fotsis", "Antonis Fotsis", 'PF', "2001 #48 Pick"],
    ["will-solomon", "Will Solomon", 'SG', "2001 #33 Pick"],
  ]),
  ...team('WAS', '2001-02', [
    ["kwame-brown", "Kwame Brown", 'PF', "2001 #1 Pick"],
    ["brendan-haywood", "Brendan Haywood", 'C', "2001 #20 Pick (CLE, traded to WAS)"],
    ["bobby-simmons", "Bobby Simmons", 'SF', "2001 #42 Pick (SEA, traded to WAS)"],
  ]),
];

/** Corrections to the original rosters: team and season a player first appears with. */
export const JORDAN_PLAYER_FIXES: Record<string, { originTeamId: string; entrySeason: SeasonId }> = {
  "steve-kerr": { originTeamId: 'CLE', entrySeason: '1992-93' },
  "carlos-rogers": { originTeamId: 'GSW', entrySeason: '1994-95' },
  "matt-geiger": { originTeamId: 'MIA', entrySeason: '1992-93' },
  "rex-walters": { originTeamId: 'NJN', entrySeason: '1993-94' },
  "pj-brown": { originTeamId: 'NJN', entrySeason: '1993-94' },
  "chris-childs": { originTeamId: 'NJN', entrySeason: '1994-95' },
  "brian-grant": { originTeamId: 'SAC', entrySeason: '1994-95' },
  "ben-wallace": { originTeamId: 'WAS', entrySeason: '1996-97' },
  "bruce-bowen": { originTeamId: 'MIA', entrySeason: '1996-97' },
  "travis-knight": { originTeamId: 'LAL', entrySeason: '1996-97' },
  "lorenzen-wright": { originTeamId: 'LAC', entrySeason: '1996-97' },
  "derek-anderson": { originTeamId: 'CLE', entrySeason: '1997-98' },
  "brad-miller": { originTeamId: 'CHA', entrySeason: '1998-99' },
  "ron-mercer": { originTeamId: 'BOS', entrySeason: '1997-98' },
  "brevin-knight": { originTeamId: 'CLE', entrySeason: '1997-98' },
};
