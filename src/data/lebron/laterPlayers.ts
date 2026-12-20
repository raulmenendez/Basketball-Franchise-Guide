import { Player, SeasonId } from '../../types/nba';

/**
 * Generated for 2011–12 to 2015–16 from Basketball-Reference season totals (public
 * sumitrodatta/bball-reference-datasets) and Wikipedia's "List of YYYY–YY NBA season transactions".
 * Every team change in the season totals is covered by a trade or a signing card; players who left the
 * NBA get a retirement card. Summer moves (draft night, July–September) belong to the season that follows.
 * Players who join the league from 2011–12 on (draft picks, players returning from overseas, undrafted rookies),
 * listed with the team they open that season with (FA = signed during the season).
 */
type Row = [id: string, name: string, pos: Player['pos'], role?: string];

const team = (originTeamId: string, entrySeason: SeasonId, rows: Row[]): Player[] =>
  rows.map(([id, name, pos, role]) => ({ id, name, pos, jersey: '', originTeamId, entrySeason, ...(role ? { roleNote: role } : {}) }));

export const LEBRON_LATER_PLAYERS: Player[] = [
  // ===== Join in 2011–12 =====
  ...team('ATL', '2011-12', [
    ["ivan-johnson", "Ivan Johnson", 'PF'],
    ["jannero-pargo", "Jannero Pargo", 'PG'],
    ["donald-sloan", "Donald Sloan", 'PG'],
  ]),
  ...team('BOS', '2011-12', [
    ["jajuan-johnson", "JaJuan Johnson", 'PF', "2011 #27 Pick (New Jersey, traded to Boston)"],
    ["e-twaun-moore", "E'Twaun Moore", 'PG', "2011 #55 Pick"],
    ["greg-stiemsma", "Greg Stiemsma", 'C'],
  ]),
  ...team('CHA', '2011-12', [
    ["bismack-biyombo", "Bismack Biyombo", 'C', "2011 #7 Pick (Sacramento, traded to Charlotte)"],
    ["kemba-walker", "Kemba Walker", 'PG', "2011 #9 Pick"],
    ["cory-higgins", "Cory Higgins", 'PG'],
  ]),
  ...team('CHI', '2011-12', [
    ["jimmy-butler", "Jimmy Butler", 'SG', "2011 #30 Pick"],
  ]),
  ...team('CLE', '2011-12', [
    ["kyrie-irving", "Kyrie Irving", 'PG', "2011 #1 Pick"],
    ["tristan-thompson", "Tristan Thompson", 'PF', "2011 #4 Pick"],
    ["mychel-thompson", "Mychel Thompson", 'SG'],
    ["d-j-kennedy", "D.J. Kennedy", 'SF'],
  ]),
  ...team('DAL', '2011-12', [
    ["sean-williams", "Sean Williams", 'C'],
  ]),
  ...team('DEN', '2011-12', [
    ["kenneth-faried", "Kenneth Faried", 'PF', "2011 #22 Pick"],
    ["jordan-hamilton", "Jordan Hamilton", 'SF', "2011 #26 Pick (Dallas, traded to Denver)"],
    ["julyan-stone", "Julyan Stone", 'SG'],
  ]),
  ...team('DET', '2011-12', [
    ["brandon-knight", "Brandon Knight", 'PG', "2011 #8 Pick"],
    ["vernon-macklin", "Vernon Macklin", 'C', "2011 #52 Pick"],
  ]),
  ...team('GSW', '2011-12', [
    ["klay-thompson", "Klay Thompson", 'SG', "2011 #11 Pick"],
    ["jeremy-tyler", "Jeremy Tyler", 'C', "2011 #39 Pick (Charlotte, traded to Golden State)"],
    ["charles-jenkins", "Charles Jenkins", 'PG', "2011 #44 Pick"],
    ["chris-wright", "Chris Wright", 'SF'],
  ]),
  ...team('HOU', '2011-12', [
    ["marcus-morris", "Marcus Morris", 'PF', "2011 #14 Pick"],
    ["chandler-parsons", "Chandler Parsons", 'SF', "2011 #38 Pick"],
  ]),
  ...team('LAC', '2011-12', [
    ["trey-thompkins", "Trey Thompkins", 'C', "2011 #37 Pick"],
    ["travis-leslie", "Travis Leslie", 'SG', "2011 #47 Pick"],
  ]),
  ...team('LAL', '2011-12', [
    ["darius-morris", "Darius Morris", 'PG', "2011 #41 Pick"],
    ["andrew-goudelock", "Andrew Goudelock", 'SG', "2011 #46 Pick"],
  ]),
  ...team('MEM', '2011-12', [
    ["josh-selby", "Josh Selby", 'PG', "2011 #49 Pick"],
    ["jeremy-pargo", "Jeremy Pargo", 'PG'],
    ["josh-davis", "Josh Davis", 'PF'],
  ]),
  ...team('MIA', '2011-12', [
    ["norris-cole", "Norris Cole", 'PG', "2011 #28 Pick (Chicago, traded to Miami)"],
    ["terrel-harris", "Terrel Harris", 'SG'],
    ["mickell-gladness", "Mickell Gladness", 'PF'],
  ]),
  ...team('MIL', '2011-12', [
    ["tobias-harris", "Tobias Harris", 'SF', "2011 #19 Pick (Charlotte, traded to Milwaukee)"],
    ["jon-leuer", "Jon Leuer", 'PF', "2011 #40 Pick"],
    ["darington-hobson", "Darington Hobson", 'SG'],
  ]),
  ...team('MIN', '2011-12', [
    ["derrick-williams", "Derrick Williams", 'PF', "2011 #2 Pick"],
    ["malcolm-lee", "Malcolm Lee", 'SG', "2011 #43 Pick (Chicago, traded to Minnesota)"],
    ["ricky-rubio", "Ricky Rubio", 'PG'],
  ]),
  ...team('NJN', '2011-12', [
    ["marshon-brooks", "MarShon Brooks", 'SG', "2011 #25 Pick (Boston, traded to New Jersey)"],
    ["jordan-williams", "Jordan Williams", 'C', "2011 #36 Pick"],
    ["dennis-horner", "Dennis Horner", 'PF'],
  ]),
  ...team('NOH', '2011-12', [
    ["gustavo-ayon", "Gustavo Ayón", 'PF'],
    ["lance-thomas", "Lance Thomas", 'PF'],
    ["jerome-dyson", "Jerome Dyson", 'PG'],
    ["carldell-johnson", "Carldell Johnson", 'PG'],
    ["darryl-watkins", "Darryl Watkins", 'C'],
  ]),
  ...team('NYK', '2011-12', [
    ["iman-shumpert", "Iman Shumpert", 'PG', "2011 #17 Pick"],
    ["josh-harrellson", "Josh Harrellson", 'PF', "2011 #45 Pick (New Orleans, traded to New York)"],
    ["jerome-jordan", "Jerome Jordan", 'C'],
  ]),
  ...team('OKC', '2011-12', [
    ["reggie-jackson", "Reggie Jackson", 'PG', "2011 #24 Pick"],
    ["ryan-reid", "Ryan Reid", 'PF'],
  ]),
  ...team('ORL', '2011-12', [
    ["justin-harper", "Justin Harper", 'PF', "2011 #32 Pick (Cleveland, traded to Orlando)"],
    ["deandre-liggins", "DeAndre Liggins", 'SF', "2011 #53 Pick"],
    ["daniel-orton", "Daniel Orton", 'PF'],
    ["larry-hughes", "Larry Hughes", 'PG'],
  ]),
  ...team('PHI', '2011-12', [
    ["nikola-vucevic", "Nikola Vučević", 'C', "2011 #16 Pick"],
    ["lavoy-allen", "Lavoy Allen", 'PF', "2011 #50 Pick"],
  ]),
  ...team('PHX', '2011-12', [
    ["markieff-morris", "Markieff Morris", 'PF', "2011 #13 Pick"],
  ]),
  ...team('POR', '2011-12', [
    ["nolan-smith", "Nolan Smith", 'PG', "2011 #21 Pick"],
    ["elliot-williams", "Elliot Williams", 'SG'],
  ]),
  ...team('SAC', '2011-12', [
    ["jimmer-fredette", "Jimmer Fredette", 'PG', "2011 #10 Pick (Milwaukee, traded to Sacramento)"],
    ["tyler-honeycutt", "Tyler Honeycutt", 'SF', "2011 #35 Pick"],
    ["isaiah-thomas", "Isaiah Thomas", 'PG', "2011 #60 Pick"],
  ]),
  ...team('SAS', '2011-12', [
    ["kawhi-leonard", "Kawhi Leonard", 'SF', "2011 #15 Pick (Indiana, traded to San Antonio)"],
    ["cory-joseph", "Cory Joseph", 'PG', "2011 #29 Pick"],
    ["derrick-byars", "Derrick Byars", 'PF'],
  ]),
  ...team('UTA', '2011-12', [
    ["enes-kanter", "Enes Kanter", 'C', "2011 #3 Pick"],
    ["alec-burks", "Alec Burks", 'SG', "2011 #12 Pick"],
    ["jamaal-tinsley", "Jamaal Tinsley", 'PG'],
    ["blake-ahearn", "Blake Ahearn", 'PG'],
  ]),
  ...team('WAS', '2011-12', [
    ["jan-vesely", "Jan Veselý", 'PF', "2011 #6 Pick"],
    ["chris-singleton", "Chris Singleton", 'SF', "2011 #18 Pick"],
    ["shelvin-mack", "Shelvin Mack", 'PG', "2011 #34 Pick"],
  ]),
  ...team('FA', '2011-12', [
    ["keith-benson", "Keith Benson", 'C', "2011 #48 Pick"],
    ["gerald-green", "Gerald Green", 'SF'],
    ["alan-anderson", "Alan Anderson", 'SF'],
    ["walker-russell", "Walker Russell", 'PG'],
    ["james-singleton", "James Singleton", 'PF'],
    ["mike-james", "Mike James", 'PG'],
    ["mikki-moore", "Mikki Moore", 'C'],
    ["courtney-fortson", "Courtney Fortson", 'PG'],
    ["justin-dentmon", "Justin Dentmon", 'PG'],
    ["greg-smith", "Greg Smith", 'C'],
    ["morris-almond", "Morris Almond", 'SG'],
    ["edwin-ubiles", "Edwin Ubiles", 'SF'],
    ["jerry-smith", "Jerry Smith", 'PG'],
    ["andre-emmett", "Andre Emmett", 'SF'],
    ["eric-dawson", "Eric Dawson", 'C'],
    ["jeff-foote", "Jeff Foote", 'C'],
    ["xavier-silas", "Xavier Silas", 'SG'],
    ["kelenna-azubuike", "Kelenna Azubuike", 'SG'],
    ["malcolm-thomas", "Malcolm Thomas", 'PF'],
  ]),
  // ===== Join in 2012–13 =====
  ...team('ATL', '2012-13', [
    ["john-jenkins", "John Jenkins", 'SG', "2012 #23 Pick"],
    ["mike-scott", "Mike Scott", 'PF', "2012 #43 Pick"],
  ]),
  ...team('BOS', '2012-13', [
    ["jared-sullinger", "Jared Sullinger", 'PF', "2012 #21 Pick"],
    ["fab-melo", "Fab Melo", 'C', "2012 #22 Pick"],
    ["kris-joseph", "Kris Joseph", 'SF', "2012 #51 Pick"],
  ]),
  ...team('CHA', '2012-13', [
    ["michael-kidd-gilchrist", "Michael Kidd-Gilchrist", 'SF', "2012 #2 Pick"],
    ["jeffery-taylor", "Jeffery Taylor", 'SF', "2012 #31 Pick"],
  ]),
  ...team('CHI', '2012-13', [
    ["marquis-teague", "Marquis Teague", 'PG', "2012 #29 Pick"],
  ]),
  ...team('CLE', '2012-13', [
    ["dion-waiters", "Dion Waiters", 'SG', "2012 #4 Pick"],
    ["tyler-zeller", "Tyler Zeller", 'C', "2012 #17 Pick (Dallas, traded to Cleveland)"],
    ["kevin-jones", "Kevin Jones", 'PF'],
  ]),
  ...team('DAL', '2012-13', [
    ["jared-cunningham", "Jared Cunningham", 'SG', "2012 #24 Pick (Cleveland, traded to Dallas)"],
    ["bernard-james", "Bernard James", 'C', "2012 #33 Pick (Cleveland, traded to Dallas)"],
    ["jae-crowder", "Jae Crowder", 'SF', "2012 #34 Pick (Cleveland, traded to Dallas)"],
    ["josh-akognon", "Josh Akognon", 'PG'],
  ]),
  ...team('DEN', '2012-13', [
    ["evan-fournier", "Evan Fournier", 'SG', "2012 #20 Pick"],
    ["quincy-miller", "Quincy Miller", 'PF', "2012 #38 Pick"],
  ]),
  ...team('DET', '2012-13', [
    ["andre-drummond", "Andre Drummond", 'C', "2012 #9 Pick"],
    ["khris-middleton", "Khris Middleton", 'SG', "2012 #39 Pick"],
    ["kim-english", "Kim English", 'SG', "2012 #44 Pick"],
    ["kyle-singler", "Kyle Singler", 'SF'],
    ["viacheslav-kravtsov", "Viacheslav Kravtsov", 'C'],
  ]),
  ...team('GSW', '2012-13', [
    ["harrison-barnes", "Harrison Barnes", 'SF', "2012 #7 Pick"],
    ["festus-ezeli", "Festus Ezeli", 'C', "2012 #30 Pick"],
    ["draymond-green", "Draymond Green", 'SF', "2012 #35 Pick"],
    ["kent-bazemore", "Kent Bazemore", 'SG'],
  ]),
  ...team('HOU', '2012-13', [
    ["terrence-jones", "Terrence Jones", 'PF', "2012 #18 Pick"],
    ["donatas-motiejunas", "Donatas Motiejūnas", 'PF'],
    ["scott-machado", "Scott Machado", 'PG'],
  ]),
  ...team('IND', '2012-13', [
    ["miles-plumlee", "Miles Plumlee", 'C', "2012 #26 Pick"],
    ["orlando-johnson", "Orlando Johnson", 'SG', "2012 #36 Pick (Sacramento, traded to Indiana)"],
    ["ben-hansbrough", "Ben Hansbrough", 'PG'],
  ]),
  ...team('LAL', '2012-13', [
    ["darius-johnson-odom", "Darius Johnson-Odom", 'SG', "2012 #55 Pick (Dallas, traded to the Lakers)"],
    ["robert-sacre", "Robert Sacre", 'C', "2012 #60 Pick"],
  ]),
  ...team('MEM', '2012-13', [
    ["tony-wroten", "Tony Wroten", 'SG', "2012 #25 Pick"],
  ]),
  ...team('MIL', '2012-13', [
    ["john-henson", "John Henson", 'PF', "2012 #14 Pick"],
    ["doron-lamb", "Doron Lamb", 'SG', "2012 #42 Pick"],
  ]),
  ...team('MIN', '2012-13', [
    ["alexey-shved", "Alexey Shved", 'SG'],
    ["will-conroy", "Will Conroy", 'PG'],
  ]),
  ...team('NJN', '2012-13', [
    ["tyshawn-taylor", "Tyshawn Taylor", 'PG', "2012 #41 Pick (Portland, traded to Brooklyn)"],
    ["tornike-shengelia", "Tornike Shengelia", 'SF', "2012 #54 Pick (Philadelphia, traded to Brooklyn)"],
    ["mirza-teletovic", "Mirza Teletović", 'PF'],
  ]),
  ...team('NOH', '2012-13', [
    ["anthony-davis", "Anthony Davis", 'PF', "2012 #1 Pick"],
    ["austin-rivers", "Austin Rivers", 'SG', "2012 #10 Pick"],
    ["darius-miller", "Darius Miller", 'SF', "2012 #46 Pick"],
    ["brian-roberts", "Brian Roberts", 'PG'],
  ]),
  ...team('NYK', '2012-13', [
    ["pablo-prigioni", "Pablo Prigioni", 'PG'],
    ["chris-copeland", "Chris Copeland", 'PF'],
    ["james-white", "James White", 'SF'],
    ["rasheed-wallace", "Rasheed Wallace", 'C'],
  ]),
  ...team('OKC', '2012-13', [
    ["jeremy-lamb", "Jeremy Lamb", 'SF', "2012 #12 Pick (Houston, traded to Oklahoma City)"],
    ["perry-jones", "Perry Jones", 'SF', "2012 #28 Pick"],
  ]),
  ...team('ORL', '2012-13', [
    ["maurice-harkless", "Maurice Harkless", 'SF', "2012 #15 Pick (Philadelphia, traded to Orlando)"],
    ["andrew-nicholson", "Andrew Nicholson", 'PF', "2012 #19 Pick"],
    ["kyle-o-quinn", "Kyle O'Quinn", 'C', "2012 #49 Pick"],
    ["dequan-jones", "DeQuan Jones", 'SF'],
  ]),
  ...team('PHI', '2012-13', [
    ["arnett-moultrie", "Arnett Moultrie", 'PF', "2012 #27 Pick (Miami, traded to Philadelphia)"],
    ["maalik-wayns", "Maalik Wayns", 'PG'],
  ]),
  ...team('PHX', '2012-13', [
    ["kendall-marshall", "Kendall Marshall", 'PG', "2012 #13 Pick"],
    ["p-j-tucker", "P.J. Tucker", 'SG'],
    ["diante-garrett", "Diante Garrett", 'PG'],
    ["luke-zeller", "Luke Zeller", 'C'],
  ]),
  ...team('POR', '2012-13', [
    ["damian-lillard", "Damian Lillard", 'PG', "2012 #6 Pick"],
    ["meyers-leonard", "Meyers Leonard", 'C', "2012 #11 Pick"],
    ["will-barton", "Will Barton", 'SG', "2012 #40 Pick"],
    ["victor-claver", "Victor Claver", 'SF'],
    ["joel-freeland", "Joel Freeland", 'PF'],
  ]),
  ...team('SAC', '2012-13', [
    ["thomas-robinson", "Thomas Robinson", 'PF', "2012 #5 Pick"],
  ]),
  ...team('SAS', '2012-13', [
    ["nando-de-colo", "Nando De Colo", 'SG'],
  ]),
  ...team('TOR', '2012-13', [
    ["terrence-ross", "Terrence Ross", 'SG', "2012 #8 Pick"],
    ["quincy-acy", "Quincy Acy", 'PF', "2012 #37 Pick"],
    ["jonas-valanciunas", "Jonas Valančiūnas", 'C'],
  ]),
  ...team('UTA', '2012-13', [
    ["kevin-murphy", "Kevin Murphy", 'SG', "2012 #47 Pick"],
  ]),
  ...team('WAS', '2012-13', [
    ["bradley-beal", "Bradley Beal", 'SG', "2012 #3 Pick"],
  ]),
  ...team('FA', '2012-13', [
    ["patrick-beverley", "Patrick Beverley", 'PG'],
    ["mickael-gelabale", "Mickaël Gelabale", 'SF'],
    ["shavlik-randolph", "Shavlik Randolph", 'PF'],
    ["justin-holiday", "Justin Holiday", 'SG'],
    ["aron-baynes", "Aron Baynes", 'C'],
    ["chris-johnson-04", "Chris Johnson", 'SF'],
    ["jarvis-varnado", "Jarvis Varnado", 'PF'],
    ["tim-ohlbrecht", "Tim Ohlbrecht", 'C'],
    ["henry-sims", "Henry Sims", 'C'],
    ["chris-wright-02", "Chris Wright", 'SG'],
  ]),
  // ===== Join in 2013–14 =====
  ...team('ATL', '2013-14', [
    ["dennis-schroder", "Dennis Schröder", 'PG', "2013 #17 Pick"],
    ["pero-antic", "Pero Antić", 'C'],
  ]),
  ...team('BOS', '2013-14', [
    ["kelly-olynyk", "Kelly Olynyk", 'C', "2013 #13 Pick (Dallas, traded to Boston)"],
    ["phil-pressey", "Phil Pressey", 'PG'],
    ["vitor-faverani", "Vítor Faverani", 'C'],
    ["chris-babb", "Chris Babb", 'SG'],
  ]),
  ...team('CHA', '2013-14', [
    ["cody-zeller", "Cody Zeller", 'C', "2013 #4 Pick"],
    ["james-southerland", "James Southerland", 'SF'],
  ]),
  ...team('CHI', '2013-14', [
    ["tony-snell", "Tony Snell", 'SG', "2013 #20 Pick"],
    ["erik-murphy", "Erik Murphy", 'C', "2013 #49 Pick"],
  ]),
  ...team('CLE', '2013-14', [
    ["anthony-bennett", "Anthony Bennett", 'PF', "2013 #1 Pick"],
    ["sergey-karasev", "Sergey Karasev", 'SF', "2013 #19 Pick"],
    ["carrick-felix", "Carrick Felix", 'SG', "2013 #33 Pick"],
    ["matthew-dellavedova", "Matthew Dellavedova", 'SG'],
  ]),
  ...team('DAL', '2013-14', [
    ["shane-larkin", "Shane Larkin", 'PG', "2013 #18 Pick (Atlanta, traded to Dallas)"],
    ["ricky-ledo", "Ricky Ledo", 'SG', "2013 #43 Pick (Milwaukee, traded to Dallas)"],
    ["gal-mekel", "Gal Mekel", 'PG'],
  ]),
  ...team('DET', '2013-14', [
    ["kentavious-caldwell-pope", "Kentavious Caldwell-Pope", 'SG', "2013 #8 Pick"],
    ["tony-mitchell", "Tony Mitchell", 'PF', "2013 #37 Pick"],
    ["peyton-siva", "Peyton Siva", 'SG', "2013 #56 Pick"],
    ["gigi-datome", "Gigi Datome", 'SF'],
  ]),
  ...team('GSW', '2013-14', [
    ["nemanja-nedovic", "Nemanja Nedović", 'SG', "2013 #30 Pick (Phoenix, traded to Golden State)"],
    ["dewayne-dedmon", "Dewayne Dedmon", 'C'],
    ["ognjen-kuzmic", "Ognjen Kuzmić", 'C'],
  ]),
  ...team('HOU', '2013-14', [
    ["isaiah-canaan", "Isaiah Canaan", 'PG', "2013 #34 Pick"],
    ["troy-daniels", "Troy Daniels", 'SG'],
    ["robert-covington", "Robert Covington", 'SF'],
  ]),
  ...team('IND', '2013-14', [
    ["solomon-hill", "Solomon Hill", 'SF', "2013 #23 Pick"],
  ]),
  ...team('LAC', '2013-14', [
    ["reggie-bullock", "Reggie Bullock", 'SF', "2013 #25 Pick"],
  ]),
  ...team('LAL', '2013-14', [
    ["ryan-kelly", "Ryan Kelly", 'PF', "2013 #48 Pick"],
    ["elias-harris", "Elias Harris", 'SF'],
  ]),
  ...team('MEM', '2013-14', [
    ["jamaal-franklin", "Jamaal Franklin", 'SG', "2013 #41 Pick"],
    ["nick-calathes", "Nick Calathes", 'SG'],
  ]),
  ...team('MIL', '2013-14', [
    ["giannis-antetokounmpo", "Giannis Antetokounmpo", 'SF', "2013 #15 Pick"],
    ["nate-wolters", "Nate Wolters", 'PG', "2013 #38 Pick (Washington, traded to Milwaukee)"],
    ["miroslav-raduljica", "Miroslav Raduljica", 'C'],
  ]),
  ...team('MIN', '2013-14', [
    ["shabazz-muhammad", "Shabazz Muhammad", 'SG', "2013 #14 Pick (Utah, traded to Minnesota)"],
    ["gorgui-dieng", "Gorgui Dieng", 'C', "2013 #21 Pick (Utah, traded to Minnesota)"],
    ["robbie-hummel", "Robbie Hummel", 'SF'],
  ]),
  ...team('NJN', '2013-14', [
    ["mason-plumlee", "Mason Plumlee", 'C', "2013 #22 Pick"],
    ["jorge-gutierrez", "Jorge Gutiérrez", 'PG'],
  ]),
  ...team('NOH', '2013-14', [
    ["jeff-withey", "Jeff Withey", 'C', "2013 #39 Pick (Portland, traded to New Orleans)"],
    ["arinze-onuaku", "Arinze Onuaku", 'PF'],
  ]),
  ...team('NYK', '2013-14', [
    ["tim-hardaway-jr", "Tim Hardaway Jr.", 'SG', "2013 #24 Pick"],
    ["toure-murry", "Toure' Murry", 'PG'],
    ["chris-smith", "Chris Smith", 'PG'],
  ]),
  ...team('OKC', '2013-14', [
    ["steven-adams", "Steven Adams", 'C', "2013 #12 Pick"],
    ["andre-roberson", "Andre Roberson", 'SG', "2013 #26 Pick (Minnesota, traded to Oklahoma City)"],
  ]),
  ...team('ORL', '2013-14', [
    ["victor-oladipo", "Victor Oladipo", 'PG', "2013 #2 Pick"],
  ]),
  ...team('PHI', '2013-14', [
    ["michael-carter-williams", "Michael Carter-Williams", 'PG', "2013 #11 Pick"],
    ["hollis-thompson", "Hollis Thompson", 'SF'],
    ["brandon-davies", "Brandon Davies", 'PF'],
  ]),
  ...team('PHX', '2013-14', [
    ["alex-len", "Alex Len", 'C', "2013 #5 Pick"],
    ["archie-goodwin", "Archie Goodwin", 'SG', "2013 #29 Pick (Oklahoma City, traded to Phoenix)"],
    ["dionte-christmas", "Dionte Christmas", 'SF'],
  ]),
  ...team('POR', '2013-14', [
    ["cj-mccollum", "CJ McCollum", 'SG', "2013 #10 Pick"],
    ["allen-crabbe", "Allen Crabbe", 'SG', "2013 #31 Pick (Cleveland, traded to Portland)"],
  ]),
  ...team('SAC', '2013-14', [
    ["ben-mclemore", "Ben McLemore", 'SG', "2013 #7 Pick"],
    ["ray-mccallum", "Ray McCallum", 'PG', "2013 #36 Pick"],
  ]),
  ...team('TOR', '2013-14', [
    ["dwight-buycks", "Dwight Buycks", 'PG'],
  ]),
  ...team('UTA', '2013-14', [
    ["trey-burke", "Trey Burke", 'PG', "2013 #9 Pick (Minnesota, traded to Utah)"],
    ["rudy-gobert", "Rudy Gobert", 'C', "2013 #27 Pick (Denver, traded to Utah)"],
    ["ian-clark", "Ian Clark", 'SG'],
  ]),
  ...team('WAS', '2013-14', [
    ["otto-porter-jr", "Otto Porter Jr.", 'SF', "2013 #3 Pick"],
    ["glen-rice-jr", "Glen Rice Jr.", 'SG', "2013 #35 Pick (Philadelphia, traded to Washington)"],
  ]),
  ...team('FA', '2013-14', [
    ["mike-muscala", "Mike Muscala", 'PF', "2013 #44 Pick"],
    ["lorenzo-brown", "Lorenzo Brown", 'PG', "2013 #52 Pick"],
    ["james-nunnally", "James Nunnally", 'SF'],
    ["casper-ware", "Casper Ware", 'PG'],
    ["justin-hamilton", "Justin Hamilton", 'C'],
    ["adonis-thomas", "Adonis Thomas", 'SF'],
    ["vander-blue", "Vander Blue", 'SG'],
    ["d-j-stephens", "D.J. Stephens", 'SG'],
    ["seth-curry", "Seth Curry", 'PG'],
    ["shane-edwards", "Shane Edwards", 'SF'],
    ["tony-mitchell-03", "Tony Mitchell", 'SF'],
    ["royce-white", "Royce White", 'PF'],
    ["scotty-hopson", "Scotty Hopson", 'SG'],
  ]),
  // ===== Join in 2014–15 =====
  ...team('ATL', '2014-15', [
    ["adreian-payne", "Adreian Payne", 'PF', "2014 #15 Pick"],
  ]),
  ...team('BOS', '2014-15', [
    ["marcus-smart", "Marcus Smart", 'PG', "2014 #6 Pick"],
    ["james-young", "James Young", 'SG', "2014 #17 Pick"],
    ["dwight-powell", "Dwight Powell", 'PF', "2014 #45 Pick (Charlotte, traded to Boston)"],
  ]),
  ...team('CHA', '2014-15', [
    ["noah-vonleh", "Noah Vonleh", 'PF', "2014 #9 Pick"],
    ["p-j-hairston", "P.J. Hairston", 'SG', "2014 #26 Pick (Miami, traded to Charlotte)"],
  ]),
  ...team('CHI', '2014-15', [
    ["doug-mcdermott", "Doug McDermott", 'SF', "2014 #11 Pick (Denver, traded to Chicago)"],
    ["cameron-bairstow", "Cameron Bairstow", 'PF', "2014 #49 Pick"],
    ["nikola-mirotic", "Nikola Mirotić", 'PF'],
  ]),
  ...team('CLE', '2014-15', [
    ["joe-harris", "Joe Harris", 'SG', "2014 #33 Pick"],
    ["alex-kirk", "Alex Kirk", 'C'],
  ]),
  ...team('DEN', '2014-15', [
    ["jusuf-nurkic", "Jusuf Nurkić", 'C', "2014 #16 Pick (Chicago, traded to Denver)"],
    ["gary-harris", "Gary Harris", 'SG', "2014 #19 Pick (Chicago, traded to Denver)"],
    ["erick-green", "Erick Green", 'PG'],
    ["joffrey-lauvergne", "Joffrey Lauvergne", 'C'],
  ]),
  ...team('DET', '2014-15', [
    ["spencer-dinwiddie", "Spencer Dinwiddie", 'PG', "2014 #38 Pick"],
  ]),
  ...team('GSW', '2014-15', [
    ["james-michael-mcadoo", "James Michael McAdoo", 'PF'],
  ]),
  ...team('HOU', '2014-15', [
    ["clint-capela", "Clint Capela", 'C', "2014 #25 Pick"],
    ["nick-johnson", "Nick Johnson", 'SG', "2014 #42 Pick"],
    ["tarik-black", "Tarik Black", 'C'],
    ["kostas-papanikolaou", "Kostas Papanikolaou", 'SF'],
  ]),
  ...team('IND', '2014-15', [
    ["damjan-rudez", "Damjan Rudež", 'SF'],
    ["shayne-whittington", "Shayne Whittington", 'PF'],
  ]),
  ...team('LAC', '2014-15', [
    ["c-j-wilcox", "C.J. Wilcox", 'SG', "2014 #28 Pick"],
  ]),
  ...team('LAL', '2014-15', [
    ["julius-randle", "Julius Randle", 'PF', "2014 #7 Pick"],
    ["jordan-clarkson", "Jordan Clarkson", 'PG', "2014 #46 Pick (Washington, traded to the Lakers)"],
    ["jabari-brown", "Jabari Brown", 'SG'],
  ]),
  ...team('MEM', '2014-15', [
    ["jordan-adams", "Jordan Adams", 'SG', "2014 #22 Pick"],
    ["jarnell-stokes", "Jarnell Stokes", 'PF', "2014 #35 Pick (Utah, traded to Memphis)"],
    ["kalin-lucas", "Kalin Lucas", 'PG'],
  ]),
  ...team('MIA', '2014-15', [
    ["shabazz-napier", "Shabazz Napier", 'PG', "2014 #24 Pick (Charlotte, traded to Miami)"],
    ["james-ennis-iii", "James Ennis III", 'SF'],
    ["tyler-johnson", "Tyler Johnson", 'SG'],
    ["andre-dawkins", "Andre Dawkins", 'SG'],
  ]),
  ...team('MIL', '2014-15', [
    ["jabari-parker", "Jabari Parker", 'PF', "2014 #2 Pick"],
    ["johnny-o-bryant", "Johnny O'Bryant", 'PF', "2014 #36 Pick"],
  ]),
  ...team('MIN', '2014-15', [
    ["andrew-wiggins", "Andrew Wiggins", 'SF', "2014 #1 Pick (Cleveland, traded to Minnesota)"],
    ["zach-lavine", "Zach LaVine", 'PG', "2014 #13 Pick"],
    ["glenn-robinson-iii", "Glenn Robinson III", 'SG', "2014 #40 Pick"],
  ]),
  ...team('NJN', '2014-15', [
    ["markel-brown", "Markel Brown", 'SG', "2014 #44 Pick (Minnesota, traded to Brooklyn)"],
    ["cory-jefferson", "Cory Jefferson", 'PF', "2014 #60 Pick (San Antonio, traded to Brooklyn)"],
    ["bojan-bogdanovic", "Bojan Bogdanović", 'SF'],
  ]),
  ...team('NOH', '2014-15', [
    ["russ-smith", "Russ Smith", 'PG', "2014 #47 Pick (Philadelphia, traded to New Orleans)"],
  ]),
  ...team('NYK', '2014-15', [
    ["cleanthony-early", "Cleanthony Early", 'SF', "2014 #34 Pick"],
    ["langston-galloway", "Langston Galloway", 'PG'],
    ["travis-wear", "Travis Wear", 'SF'],
  ]),
  ...team('OKC', '2014-15', [
    ["mitch-mcgary", "Mitch McGary", 'PF', "2014 #21 Pick"],
    ["grant-jerrett", "Grant Jerrett", 'PF'],
  ]),
  ...team('ORL', '2014-15', [
    ["aaron-gordon", "Aaron Gordon", 'PF', "2014 #4 Pick"],
    ["elfrid-payton", "Elfrid Payton", 'PG', "2014 #10 Pick (Philadelphia, traded to Orlando)"],
    ["devyn-marble", "Devyn Marble", 'SG', "2014 #56 Pick (Denver, traded to Orlando)"],
  ]),
  ...team('PHI', '2014-15', [
    ["k-j-mcdaniels", "K.J. McDaniels", 'SG', "2014 #32 Pick"],
    ["jerami-grant", "Jerami Grant", 'SF', "2014 #39 Pick"],
    ["nerlens-noel", "Nerlens Noel", 'C'],
    ["jakarr-sampson", "JaKarr Sampson", 'SF'],
    ["furkan-aldemir", "Furkan Aldemir", 'PF'],
    ["drew-gordon", "Drew Gordon", 'PF'],
  ]),
  ...team('PHX', '2014-15', [
    ["t-j-warren", "T.J. Warren", 'SF', "2014 #14 Pick"],
    ["tyler-ennis", "Tyler Ennis", 'PG', "2014 #18 Pick"],
    ["zoran-dragic", "Zoran Dragić", 'SG'],
  ]),
  ...team('SAC', '2014-15', [
    ["nik-stauskas", "Nik Stauskas", 'SG', "2014 #8 Pick"],
    ["david-wear", "David Wear", 'PF'],
    ["sim-bhullar", "Sim Bhullar", 'C'],
    ["eric-moreland", "Eric Moreland", 'PF'],
  ]),
  ...team('SAS', '2014-15', [
    ["kyle-anderson", "Kyle Anderson", 'SF', "2014 #30 Pick"],
    ["jamychal-green", "JaMychal Green", 'PF'],
  ]),
  ...team('TOR', '2014-15', [
    ["bruno-caboclo", "Bruno Caboclo", 'SF', "2014 #20 Pick"],
    ["lucas-nogueira", "Lucas Nogueira", 'C'],
  ]),
  ...team('UTA', '2014-15', [
    ["dante-exum", "Dante Exum", 'PG', "2014 #5 Pick"],
    ["rodney-hood", "Rodney Hood", 'SG', "2014 #23 Pick"],
    ["joe-ingles", "Joe Ingles", 'SF'],
    ["jack-cooley", "Jack Cooley", 'C'],
  ]),
  ...team('FA', '2014-15', [
    ["elijah-millsap", "Elijah Millsap", 'SG'],
    ["tim-frazier", "Tim Frazier", 'PG'],
    ["larry-drew-ii", "Larry Drew II", 'PG'],
    ["bryce-cotton", "Bryce Cotton", 'PG'],
    ["sean-kilpatrick", "Sean Kilpatrick", 'SG'],
    ["will-cherry", "Will Cherry", 'PG'],
    ["jerel-mcneal", "Jerel McNeal", 'PG'],
    ["david-stockton", "David Stockton", 'PG'],
    ["patrick-christopher", "Patrick Christopher", 'SG'],
    ["jerrelle-benimon", "Jerrelle Benimon", 'PF'],
  ]),
  // ===== Join in 2015–16 =====
  ...team('ATL', '2015-16', [
    ["lamar-patterson", "Lamar Patterson", 'SG'],
    ["edy-tavares", "Edy Tavares", 'C'],
  ]),
  ...team('BOS', '2015-16', [
    ["terry-rozier", "Terry Rozier", 'PG', "2015 #16 Pick"],
    ["r-j-hunter", "R.J. Hunter", 'SG', "2015 #28 Pick"],
    ["jordan-mickey", "Jordan Mickey", 'PF', "2015 #33 Pick"],
    ["coty-clarke", "Coty Clarke", 'SF'],
  ]),
  ...team('CHA', '2015-16', [
    ["frank-kaminsky", "Frank Kaminsky", 'C', "2015 #9 Pick"],
    ["aaron-harrison", "Aaron Harrison", 'SG'],
  ]),
  ...team('CHI', '2015-16', [
    ["bobby-portis", "Bobby Portis", 'PF', "2015 #22 Pick"],
    ["cristiano-felicio", "Cristiano Felício", 'C'],
  ]),
  ...team('CLE', '2015-16', [
    ["sasha-kaun", "Sasha Kaun", 'C'],
  ]),
  ...team('DAL', '2015-16', [
    ["justin-anderson", "Justin Anderson", 'SF', "2015 #21 Pick"],
    ["salah-mejri", "Salah Mejri", 'C'],
  ]),
  ...team('DEN', '2015-16', [
    ["emmanuel-mudiay", "Emmanuel Mudiay", 'PG', "2015 #7 Pick"],
    ["nikola-jokic", "Nikola Jokić", 'C'],
  ]),
  ...team('DET', '2015-16', [
    ["stanley-johnson", "Stanley Johnson", 'SF', "2015 #8 Pick"],
    ["darrun-hilliard", "Darrun Hilliard", 'SG', "2015 #38 Pick"],
  ]),
  ...team('GSW', '2015-16', [
    ["kevon-looney", "Kevon Looney", 'PF', "2015 #30 Pick"],
  ]),
  ...team('HOU', '2015-16', [
    ["sam-dekker", "Sam Dekker", 'PF', "2015 #18 Pick"],
    ["montrezl-harrell", "Montrezl Harrell", 'PF', "2015 #32 Pick"],
  ]),
  ...team('IND', '2015-16', [
    ["myles-turner", "Myles Turner", 'C', "2015 #11 Pick"],
    ["rakeem-christmas", "Rakeem Christmas", 'PF', "2015 #36 Pick (Minnesota, traded to Indiana)"],
    ["joe-young", "Joe Young", 'PG', "2015 #43 Pick"],
  ]),
  ...team('LAC', '2015-16', [
    ["branden-dawson", "Branden Dawson", 'PF', "2015 #56 Pick (New Orleans, traded to the Clippers)"],
  ]),
  ...team('LAL', '2015-16', [
    ["d-angelo-russell", "D'Angelo Russell", 'PG', "2015 #2 Pick"],
    ["larry-nance-jr", "Larry Nance Jr.", 'PF', "2015 #27 Pick"],
    ["anthony-brown", "Anthony Brown", 'SF', "2015 #34 Pick"],
    ["marcelo-huertas", "Marcelo Huertas", 'PG'],
  ]),
  ...team('MEM', '2015-16', [
    ["jarell-martin", "Jarell Martin", 'PF', "2015 #25 Pick"],
  ]),
  ...team('MIA', '2015-16', [
    ["justise-winslow", "Justise Winslow", 'SF', "2015 #10 Pick"],
    ["josh-richardson", "Josh Richardson", 'SG', "2015 #40 Pick"],
  ]),
  ...team('MIL', '2015-16', [
    ["rashad-vaughn", "Rashad Vaughn", 'SG', "2015 #17 Pick"],
    ["damien-inglis", "Damien Inglis", 'SF'],
  ]),
  ...team('MIN', '2015-16', [
    ["karl-anthony-towns", "Karl-Anthony Towns", 'C', "2015 #1 Pick"],
    ["tyus-jones", "Tyus Jones", 'PG', "2015 #24 Pick (Cleveland, traded to Minnesota)"],
    ["nemanja-bjelica", "Nemanja Bjelica", 'PF'],
  ]),
  ...team('NJN', '2015-16', [
    ["rondae-hollis-jefferson", "Rondae Hollis-Jefferson", 'SF', "2015 #23 Pick (Portland, traded to Brooklyn)"],
    ["chris-mccullough", "Chris McCullough", 'PF', "2015 #29 Pick"],
    ["willie-reed", "Willie Reed", 'C'],
  ]),
  ...team('NOH', '2015-16', [
    ["bryce-dejean-jones", "Bryce Dejean-Jones", 'SG'],
  ]),
  ...team('NYK', '2015-16', [
    ["kristaps-porzingis", "Kristaps Porziņģis", 'PF', "2015 #4 Pick"],
    ["jerian-grant", "Jerian Grant", 'PG', "2015 #19 Pick (Washington, traded to New York)"],
  ]),
  ...team('OKC', '2015-16', [
    ["cameron-payne", "Cameron Payne", 'PG', "2015 #14 Pick"],
    ["josh-huestis", "Josh Huestis", 'PF'],
  ]),
  ...team('ORL', '2015-16', [
    ["mario-hezonja", "Mario Hezonja", 'SF', "2015 #5 Pick"],
    ["keith-appling", "Keith Appling", 'PG'],
  ]),
  ...team('PHI', '2015-16', [
    ["jahlil-okafor", "Jahlil Okafor", 'C', "2015 #3 Pick"],
    ["richaun-holmes", "Richaun Holmes", 'PF', "2015 #37 Pick"],
    ["t-j-mcconnell", "T.J. McConnell", 'PG'],
    ["christian-wood", "Christian Wood", 'PF'],
  ]),
  ...team('PHX', '2015-16', [
    ["devin-booker", "Devin Booker", 'SG', "2015 #13 Pick"],
  ]),
  ...team('POR', '2015-16', [
    ["pat-connaughton", "Pat Connaughton", 'SG', "2015 #41 Pick (Brooklyn, traded to Portland)"],
    ["luis-montero", "Luis Montero", 'SG'],
    ["cliff-alexander", "Cliff Alexander", 'PF'],
  ]),
  ...team('SAC', '2015-16', [
    ["willie-cauley-stein", "Willie Cauley-Stein", 'C', "2015 #6 Pick"],
    ["duje-dukan", "Duje Dukan", 'SF'],
  ]),
  ...team('SAS', '2015-16', [
    ["jonathon-simmons", "Jonathon Simmons", 'SG'],
    ["boban-marjanovic", "Boban Marjanović", 'C'],
  ]),
  ...team('TOR', '2015-16', [
    ["delon-wright", "Delon Wright", 'PG', "2015 #20 Pick"],
    ["norman-powell", "Norman Powell", 'SG', "2015 #46 Pick (Milwaukee, traded to Toronto)"],
  ]),
  ...team('UTA', '2015-16', [
    ["trey-lyles", "Trey Lyles", 'PF', "2015 #12 Pick"],
    ["raul-neto", "Raul Neto", 'PG'],
    ["tibor-plei", "Tibor Pleiß", 'C'],
    ["j-j-o-brien", "J.J. O'Brien", 'SF'],
  ]),
  ...team('WAS', '2015-16', [
    ["kelly-oubre-jr", "Kelly Oubre Jr.", 'SF', "2015 #15 Pick (Atlanta, traded to Washington)"],
  ]),
  ...team('FA', '2015-16', [
    ["axel-toupane", "Axel Toupane", 'SF'],
    ["xavier-munford", "Xavier Munford", 'SG'],
    ["jordan-mcrae", "Jordan McRae", 'PG'],
    ["briante-weber", "Briante Weber", 'PG'],
    ["jarell-eddie", "Jarell Eddie", 'SF'],
    ["alex-stepheson", "Alex Stepheson", 'PF'],
    ["alan-williams", "Alan Williams", 'PF'],
    ["thanasis-antetokounmpo", "Thanasis Antetokounmpo", 'SF'],
  ]),
];
