import { Player } from '../types/nba';

// Complete NBA 2K Jordan Era Starting Rosters (1991-92 Season) for all 27 teams
// (Authentic Starting 5 + Key Bench Rotation) plus 1992-2001 Draft Classes.

/** Players who start in the free-agent pool for the Jordan Era (not on any Opening Night roster). */
export const JORDAN_FREE_AGENTS: Player[] = [];

export const PLAYERS_DATABASE: Player[] = [
  // =========================================================================
  // ATLANTA HAWKS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'rumeal-robinson', name: 'Rumeal Robinson', pos: 'PG', jersey: '1', originTeamId: 'ATL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'stacey-augmon', name: 'Stacey Augmon', pos: 'SG', jersey: '2', originTeamId: 'ATL', entrySeason: '1991-92', isStarter: true, roleNote: 'Rookie Starting Wing' },
  { id: 'dominique-wilkins', name: 'Dominique Wilkins', pos: 'SF', jersey: '21', originTeamId: 'ATL', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Franchise Wing' },
  { id: 'kevin-willis', name: 'Kevin Willis', pos: 'PF', jersey: '42', originTeamId: 'ATL', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Forward' },
  { id: 'blair-rasmussen', name: 'Blair Rasmussen', pos: 'C', jersey: '41', originTeamId: 'ATL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'duane-ferrell', name: 'Duane Ferrell', pos: 'SF', jersey: '33', originTeamId: 'ATL', entrySeason: '1991-92' },
  { id: 'paul-graham', name: 'Paul Graham', pos: 'SG', jersey: '25', originTeamId: 'ATL', entrySeason: '1991-92' },
  { id: 'jon-koncak', name: 'Jon Koncak', pos: 'C', jersey: '32', originTeamId: 'ATL', entrySeason: '1991-92' },
  { id: 'travis-mays', name: 'Travis Mays', pos: 'PG', jersey: '1', originTeamId: 'ATL', entrySeason: '1991-92' },
  { id: 'maurice-cheeks', name: 'Maurice Cheeks', pos: 'PG', jersey: '10', originTeamId: 'ATL', entrySeason: '1991-92' },
  { id: 'morlon-wiley', name: 'Morlon Wiley', pos: 'SG', jersey: '20', originTeamId: 'ATL', entrySeason: '1991-92' },

  // =========================================================================
  // BOSTON CELTICS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'john-bagley', name: 'John Bagley', pos: 'PG', jersey: '5', originTeamId: 'BOS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'reggie-lewis', name: 'Reggie Lewis', pos: 'SG', jersey: '35', originTeamId: 'BOS', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Guard' },
  { id: 'larry-bird', name: 'Larry Bird', pos: 'SF', jersey: '33', originTeamId: 'BOS', entrySeason: '1991-92', isStarter: true, roleNote: 'Hall of Fame Forward (Final Season)' },
  { id: 'ed-pinckney', name: 'Ed Pinckney', pos: 'PF', jersey: '54', originTeamId: 'BOS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'robert-parish', name: 'Robert Parish', pos: 'C', jersey: '00', originTeamId: 'BOS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'kevin-mchale', name: 'Kevin McHale', pos: 'PF', jersey: '32', originTeamId: 'BOS', entrySeason: '1991-92', roleNote: 'Sixth Man Forward' },
  { id: 'kevin-gamble', name: 'Kevin Gamble', pos: 'SG', jersey: '34', originTeamId: 'BOS', entrySeason: '1991-92' },
  { id: 'dee-brown', name: 'Dee Brown', pos: 'PG', jersey: '7', originTeamId: 'BOS', entrySeason: '1991-92' },
  { id: 'sherman-douglas', name: 'Sherman Douglas', pos: 'PG', jersey: '20', originTeamId: 'MIA', entrySeason: '1991-92' },
  { id: 'rick-fox', name: 'Rick Fox', pos: 'SF', jersey: '44', originTeamId: 'BOS', entrySeason: '1991-92' },
  { id: 'joe-kleine', name: 'Joe Kleine', pos: 'C', jersey: '53', originTeamId: 'BOS', entrySeason: '1991-92' },

  // =========================================================================
  // CHARLOTTE HORNETS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'muggsy-bogues', name: 'Muggsy Bogues', pos: 'PG', jersey: '1', originTeamId: 'CHA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'kendall-gill', name: 'Kendall Gill', pos: 'SG', jersey: '13', originTeamId: 'CHA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'johnny-newman', name: 'Johnny Newman', pos: 'SF', jersey: '22', originTeamId: 'CHA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'larry-johnson', name: 'Larry Johnson', pos: 'PF', jersey: '2', originTeamId: 'CHA', entrySeason: '1991-92', isStarter: true, roleNote: '1991-92 Rookie of the Year' },
  { id: 'jr-reid', name: 'J.R. Reid', pos: 'C', jersey: '34', originTeamId: 'CHA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'dell-curry', name: 'Dell Curry', pos: 'SG', jersey: '30', originTeamId: 'CHA', entrySeason: '1991-92', roleNote: 'Sixth Man Shooter' },
  { id: 'rex-chapman', name: 'Rex Chapman', pos: 'SG', jersey: '3', originTeamId: 'CHA', entrySeason: '1991-92' },
  { id: 'kenny-gattison', name: 'Kenny Gattison', pos: 'PF', jersey: '44', originTeamId: 'CHA', entrySeason: '1991-92' },
  { id: 'mike-gminski', name: 'Mike Gminski', pos: 'C', jersey: '42', originTeamId: 'CHA', entrySeason: '1991-92' },
  { id: 'elliot-perry', name: 'Elliot Perry', pos: 'PG', jersey: '21', originTeamId: 'CHA', entrySeason: '1991-92' },

  // =========================================================================
  // CHICAGO BULLS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'john-paxson', name: 'John Paxson', pos: 'PG', jersey: '5', originTeamId: 'CHI', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'michael-jordan', name: 'Michael Jordan', pos: 'SG', jersey: '23', originTeamId: 'CHI', entrySeason: '1991-92', isStarter: true, roleNote: '1992 MVP & Finals MVP' },
  { id: 'scottie-pippen', name: 'Scottie Pippen', pos: 'SF', jersey: '33', originTeamId: 'CHI', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA Forward' },
  { id: 'horace-grant', name: 'Horace Grant', pos: 'PF', jersey: '54', originTeamId: 'CHI', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'bill-cartwright', name: 'Bill Cartwright', pos: 'C', jersey: '24', originTeamId: 'CHI', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'bj-armstrong', name: 'B.J. Armstrong', pos: 'PG', jersey: '10', originTeamId: 'CHI', entrySeason: '1991-92', roleNote: 'Sixth Man Guard' },
  { id: 'scott-williams', name: 'Scott Williams', pos: 'PF', jersey: '42', originTeamId: 'CHI', entrySeason: '1991-92' },
  { id: 'stacey-king', name: 'Stacey King', pos: 'PF', jersey: '21', originTeamId: 'CHI', entrySeason: '1991-92' },
  { id: 'will-perdue', name: 'Will Perdue', pos: 'C', jersey: '32', originTeamId: 'CHI', entrySeason: '1991-92' },
  { id: 'cliff-levingston', name: 'Cliff Levingston', pos: 'PF', jersey: '53', originTeamId: 'CHI', entrySeason: '1991-92' },
  { id: 'craig-hodges', name: 'Craig Hodges', pos: 'SG', jersey: '14', originTeamId: 'CHI', entrySeason: '1991-92' },
  { id: 'dennis-hopson', name: 'Dennis Hopson', pos: 'SG', jersey: '2', originTeamId: 'CHI', entrySeason: '1991-92' },

  // =========================================================================
  // CLEVELAND CAVALIERS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'mark-price', name: 'Mark Price', pos: 'PG', jersey: '25', originTeamId: 'CLE', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA Point Guard' },
  { id: 'craig-ehlo', name: 'Craig Ehlo', pos: 'SG', jersey: '3', originTeamId: 'CLE', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'mike-sanders', name: 'Mike Sanders', pos: 'SF', jersey: '33', originTeamId: 'CLE', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'larry-nance', name: 'Larry Nance', pos: 'PF', jersey: '22', originTeamId: 'CLE', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Forward' },
  { id: 'brad-daugherty', name: 'Brad Daugherty', pos: 'C', jersey: '43', originTeamId: 'CLE', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Center' },
  { id: 'hot-rod-williams', name: 'John Williams', pos: 'PF', jersey: '18', originTeamId: 'CLE', entrySeason: '1991-92', roleNote: 'Sixth Man Big' },
  { id: 'terrell-brandon', name: 'Terrell Brandon', pos: 'PG', jersey: '11', originTeamId: 'CLE', entrySeason: '1991-92' },
  { id: 'danny-ferry', name: 'Danny Ferry', pos: 'PF', jersey: '35', originTeamId: 'CLE', entrySeason: '1991-92' },
  { id: 'bobby-phills', name: 'Bobby Phills', pos: 'SG', jersey: '14', originTeamId: 'CLE', entrySeason: '1991-92' },
  { id: 'winston-bennett', name: 'Winston Bennett', pos: 'SF', jersey: '23', originTeamId: 'CLE', entrySeason: '1991-92' },

  // =========================================================================
  // DALLAS MAVERICKS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'derek-harper', name: 'Derek Harper', pos: 'PG', jersey: '12', originTeamId: 'DAL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'rolando-blackman', name: 'Rolando Blackman', pos: 'SG', jersey: '22', originTeamId: 'DAL', entrySeason: '1991-92', isStarter: true, roleNote: 'Franchise Guard' },
  { id: 'rodney-mccray', name: 'Rodney McCray', pos: 'SF', jersey: '23', originTeamId: 'DAL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'terry-davis', name: 'Terry Davis', pos: 'PF', jersey: '43', originTeamId: 'DAL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'herb-williams', name: 'Herb Williams', pos: 'C', jersey: '32', originTeamId: 'DAL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'doug-smith', name: 'Doug Smith', pos: 'PF', jersey: '34', originTeamId: 'DAL', entrySeason: '1991-92' },
  { id: 'mike-iuzzolino', name: 'Mike Iuzzolino', pos: 'PG', jersey: '55', originTeamId: 'DAL', entrySeason: '1991-92' },
  { id: 'fat-lever', name: 'Fat Lever', pos: 'PG', jersey: '21', originTeamId: 'DAL', entrySeason: '1991-92' },
  { id: 'randy-white', name: 'Randy White', pos: 'PF', jersey: '33', originTeamId: 'DAL', entrySeason: '1991-92' },
  { id: 'donald-hodge', name: 'Donald Hodge', pos: 'C', jersey: '35', originTeamId: 'DAL', entrySeason: '1991-92' },
  { id: 'james-donaldson', name: 'James Donaldson', pos: 'C', jersey: '40', originTeamId: 'DAL', entrySeason: '1991-92' },

  // =========================================================================
  // DENVER NUGGETS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'winston-garland', name: 'Winston Garland', pos: 'PG', jersey: '12', originTeamId: 'DEN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'mark-macon', name: 'Mark Macon', pos: 'SG', jersey: '1', originTeamId: 'DEN', entrySeason: '1991-92', isStarter: true, roleNote: 'Rookie Guard' },
  { id: 'reggie-williams', name: 'Reggie Williams', pos: 'SF', jersey: '34', originTeamId: 'DEN', entrySeason: '1991-92', isStarter: true, roleNote: 'Lead Wing Scorer' },
  { id: 'greg-anderson', name: 'Greg Anderson', pos: 'PF', jersey: '33', originTeamId: 'DEN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'dikembe-mutombo', name: 'Dikembe Mutombo', pos: 'C', jersey: '55', originTeamId: 'DEN', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Rookie Center' },
  { id: 'mahmoud-abdul-rauf', name: 'Mahmoud Abdul-Rauf', pos: 'PG', jersey: '3', originTeamId: 'DEN', entrySeason: '1991-92', roleNote: 'Scoring Guard' },
  { id: 'marcus-liberty', name: 'Marcus Liberty', pos: 'SF', jersey: '30', originTeamId: 'DEN', entrySeason: '1991-92' },
  { id: 'todd-lichti', name: 'Todd Lichti', pos: 'SG', jersey: '21', originTeamId: 'DEN', entrySeason: '1991-92' },
  { id: 'walter-davis', name: 'Walter Davis', pos: 'SG', jersey: '6', originTeamId: 'DEN', entrySeason: '1991-92' },
  { id: 'scott-hastings', name: 'Scott Hastings', pos: 'C', jersey: '10', originTeamId: 'DEN', entrySeason: '1991-92' },

  // =========================================================================
  // DETROIT PISTONS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'isiah-thomas', name: 'Isiah Thomas', pos: 'PG', jersey: '11', originTeamId: 'DET', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Point Guard' },
  { id: 'joe-dumars', name: 'Joe Dumars', pos: 'SG', jersey: '4', originTeamId: 'DET', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Shooting Guard' },
  { id: 'mark-aguirre', name: 'Mark Aguirre', pos: 'SF', jersey: '23', originTeamId: 'DET', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'dennis-rodman', name: 'Dennis Rodman', pos: 'PF', jersey: '10', originTeamId: 'DET', entrySeason: '1991-92', isStarter: true, roleNote: '1992 Rebounding Champ (18.7 RPG)' },
  { id: 'bill-laimbeer', name: 'Bill Laimbeer', pos: 'C', jersey: '40', originTeamId: 'DET', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'john-salley', name: 'John Salley', pos: 'PF', jersey: '22', originTeamId: 'DET', entrySeason: '1991-92', roleNote: 'Sixth Man Frontcourt' },
  { id: 'orlando-woolridge', name: 'Orlando Woolridge', pos: 'SF', jersey: '0', originTeamId: 'DET', entrySeason: '1991-92' },
  { id: 'darrell-walker', name: 'Darrell Walker', pos: 'PG', jersey: '5', originTeamId: 'DET', entrySeason: '1991-92' },
  { id: 'brad-sellers', name: 'Brad Sellers', pos: 'PF', jersey: '4', originTeamId: 'DET', entrySeason: '1991-92' },
  { id: 'william-bedford', name: 'William Bedford', pos: 'C', jersey: '50', originTeamId: 'DET', entrySeason: '1991-92' },

  // =========================================================================
  // GOLDEN STATE WARRIORS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'tim-hardaway', name: 'Tim Hardaway', pos: 'PG', jersey: '10', originTeamId: 'GSW', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA Point Guard' },
  { id: 'sarunas-marciulionis', name: 'Sarunas Marciulionis', pos: 'SG', jersey: '13', originTeamId: 'GSW', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Guard' },
  { id: 'chris-mullin', name: 'Chris Mullin', pos: 'SF', jersey: '17', originTeamId: 'GSW', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA First Team' },
  { id: 'billy-owens', name: 'Billy Owens', pos: 'PF', jersey: '30', originTeamId: 'GSW', entrySeason: '1991-92', isStarter: true, roleNote: 'Rookie Forward' },
  { id: 'tyrone-hill', name: 'Tyrone Hill', pos: 'C', jersey: '32', originTeamId: 'GSW', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Frontcourt' },
  { id: 'mario-elie', name: 'Mario Elie', pos: 'SF', jersey: '17', originTeamId: 'GSW', entrySeason: '1991-92' },
  { id: 'chris-gatling', name: 'Chris Gatling', pos: 'PF', jersey: '25', originTeamId: 'GSW', entrySeason: '1991-92' },
  { id: 'victor-alexander', name: 'Victor Alexander', pos: 'C', jersey: '52', originTeamId: 'GSW', entrySeason: '1991-92' },
  { id: 'alton-lister', name: 'Alton Lister', pos: 'C', jersey: '53', originTeamId: 'GSW', entrySeason: '1991-92' },
  { id: 'vincent-askew', name: 'Vincent Askew', pos: 'SG', jersey: '17', originTeamId: 'GSW', entrySeason: '1991-92' },

  // =========================================================================
  // HOUSTON ROCKETS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'kenny-smith', name: 'Kenny Smith', pos: 'PG', jersey: '30', originTeamId: 'HOU', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'vernon-maxwell', name: 'Vernon Maxwell', pos: 'SG', jersey: '11', originTeamId: 'HOU', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'buck-johnson', name: 'Buck Johnson', pos: 'SF', jersey: '1', originTeamId: 'HOU', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'otis-thorpe', name: 'Otis Thorpe', pos: 'PF', jersey: '33', originTeamId: 'HOU', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Power Forward' },
  { id: 'hakeem-olajuwon', name: 'Hakeem Olajuwon', pos: 'C', jersey: '34', originTeamId: 'HOU', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA Center' },
  { id: 'sleepy-floyd', name: 'Sleepy Floyd', pos: 'PG', jersey: '21', originTeamId: 'HOU', entrySeason: '1991-92' },
  { id: 'carl-herrera', name: 'Carl Herrera', pos: 'PF', jersey: '7', originTeamId: 'HOU', entrySeason: '1991-92' },
  { id: 'matt-bullard', name: 'Matt Bullard', pos: 'PF', jersey: '50', originTeamId: 'HOU', entrySeason: '1991-92' },
  { id: 'larry-smith', name: 'Larry Smith', pos: 'PF', jersey: '13', originTeamId: 'HOU', entrySeason: '1991-92' },
  { id: 'tree-rollins', name: 'Tree Rollins', pos: 'C', jersey: '15', originTeamId: 'HOU', entrySeason: '1991-92' },

  // =========================================================================
  // INDIANA PACERS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'micheal-williams', name: 'Micheal Williams', pos: 'PG', jersey: '24', originTeamId: 'IND', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'reggie-miller', name: 'Reggie Miller', pos: 'SG', jersey: '31', originTeamId: 'IND', entrySeason: '1991-92', isStarter: true, missingInDefault2K: true, roleNote: 'Franchise Scorer' },
  { id: 'chuck-person', name: 'Chuck Person', pos: 'SF', jersey: '45', originTeamId: 'IND', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'detlef-schrempf', name: 'Detlef Schrempf', pos: 'PF', jersey: '11', originTeamId: 'IND', entrySeason: '1991-92', isStarter: true, roleNote: 'Sixth Man / All-Star Forward' },
  { id: 'rik-smits', name: 'Rik Smits', pos: 'C', jersey: '45', originTeamId: 'IND', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'dale-davis', name: 'Dale Davis', pos: 'PF', jersey: '32', originTeamId: 'IND', entrySeason: '1991-92' },
  { id: 'vern-fleming', name: 'Vern Fleming', pos: 'PG', jersey: '10', originTeamId: 'IND', entrySeason: '1991-92' },
  { id: 'lasalle-thompson', name: 'LaSalle Thompson', pos: 'C', jersey: '41', originTeamId: 'IND', entrySeason: '1991-92' },
  { id: 'george-mccloud', name: 'George McCloud', pos: 'SG', jersey: '21', originTeamId: 'IND', entrySeason: '1991-92' },
  { id: 'kenny-williams', name: 'Kenny Williams', pos: 'PF', jersey: '44', originTeamId: 'IND', entrySeason: '1991-92' },

  // =========================================================================
  // LOS ANGELES CLIPPERS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'doc-rivers', name: 'Doc Rivers', pos: 'PG', jersey: '25', originTeamId: 'LAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'ron-harper', name: 'Ron Harper', pos: 'SG', jersey: '4', originTeamId: 'LAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'ken-norman', name: 'Ken Norman', pos: 'SF', jersey: '3', originTeamId: 'LAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'danny-manning', name: 'Danny Manning', pos: 'PF', jersey: '25', originTeamId: 'LAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Franchise Forward' },
  { id: 'charles-smith', name: 'Charles Smith', pos: 'C', jersey: '54', originTeamId: 'LAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Frontcourt' },
  { id: 'loy-vaught', name: 'Loy Vaught', pos: 'PF', jersey: '35', originTeamId: 'LAC', entrySeason: '1991-92' },
  { id: 'olden-polynice', name: 'Olden Polynice', pos: 'C', jersey: '34', originTeamId: 'LAC', entrySeason: '1991-92' },
  { id: 'gary-grant', name: 'Gary Grant', pos: 'PG', jersey: '23', originTeamId: 'LAC', entrySeason: '1991-92' },
  { id: 'bo-kimble', name: 'Bo Kimble', pos: 'SG', jersey: '30', originTeamId: 'LAC', entrySeason: '1991-92' },
  { id: 'james-edwards', name: 'James Edwards', pos: 'C', jersey: '53', originTeamId: 'LAC', entrySeason: '1991-92' },

  // =========================================================================
  // LOS ANGELES LAKERS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'magic-johnson', name: 'Magic Johnson', pos: 'PG', jersey: '32', originTeamId: 'LAL', entrySeason: '1991-92', isStarter: true, roleNote: '1992 All-Star MVP (On 2K Jordan Era LAL)' },
  { id: 'byron-scott', name: 'Byron Scott', pos: 'SG', jersey: '4', originTeamId: 'LAL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'james-worthy', name: 'James Worthy', pos: 'SF', jersey: '42', originTeamId: 'LAL', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Forward' },
  { id: 'sam-perkins', name: 'Sam Perkins', pos: 'PF', jersey: '14', originTeamId: 'LAL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'vlade-divac', name: 'Vlade Divac', pos: 'C', jersey: '12', originTeamId: 'LAL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'sedale-threatt', name: 'Sedale Threatt', pos: 'PG', jersey: '3', originTeamId: 'LAL', entrySeason: '1991-92', roleNote: 'Lead Playmaker' },
  { id: 'ac-green', name: 'A.C. Green', pos: 'PF', jersey: '45', originTeamId: 'LAL', entrySeason: '1991-92' },
  { id: 'elden-campbell', name: 'Elden Campbell', pos: 'PF', jersey: '41', originTeamId: 'LAL', entrySeason: '1991-92' },
  { id: 'terry-teagle', name: 'Terry Teagle', pos: 'SG', jersey: '20', originTeamId: 'LAL', entrySeason: '1991-92' },
  { id: 'tony-smith', name: 'Tony Smith', pos: 'SG', jersey: '34', originTeamId: 'LAL', entrySeason: '1991-92' },

  // =========================================================================
  // MIAMI HEAT (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'bimbo-coles', name: 'Bimbo Coles', pos: 'PG', jersey: '12', originTeamId: 'MIA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'steve-smith', name: 'Steve Smith', pos: 'SG', jersey: '3', originTeamId: 'MIA', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Rookie Guard' },
  { id: 'glen-rice', name: 'Glen Rice', pos: 'SF', jersey: '41', originTeamId: 'MIA', entrySeason: '1991-92', isStarter: true, roleNote: 'Lead Scorer' },
  { id: 'grant-long', name: 'Grant Long', pos: 'PF', jersey: '43', originTeamId: 'MIA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'rony-seikaly', name: 'Rony Seikaly', pos: 'C', jersey: '4', originTeamId: 'MIA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'kevin-edwards', name: 'Kevin Edwards', pos: 'SG', jersey: '21', originTeamId: 'MIA', entrySeason: '1991-92' },
  { id: 'brian-shaw', name: 'Brian Shaw', pos: 'PG', jersey: '20', originTeamId: 'BOS', entrySeason: '1991-92' },
  { id: 'willie-burton', name: 'Willie Burton', pos: 'SF', jersey: '34', originTeamId: 'MIA', entrySeason: '1991-92' },
  { id: 'keith-askins', name: 'Keith Askins', pos: 'SF', jersey: '2', originTeamId: 'MIA', entrySeason: '1991-92' },
  { id: 'alec-kessler', name: 'Alec Kessler', pos: 'C', jersey: '33', originTeamId: 'MIA', entrySeason: '1991-92' },

  // =========================================================================
  // MILWAUKEE BUCKS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'jay-humphries', name: 'Jay Humphries', pos: 'PG', jersey: '24', originTeamId: 'MIL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'alvin-robertson', name: 'Alvin Robertson', pos: 'SG', jersey: '21', originTeamId: 'MIL', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Defense Guard' },
  { id: 'dale-ellis', name: 'Dale Ellis', pos: 'SF', jersey: '3', originTeamId: 'MIL', entrySeason: '1991-92', isStarter: true, roleNote: 'Sharpshooter' },
  { id: 'frank-brickowski', name: 'Frank Brickowski', pos: 'PF', jersey: '40', originTeamId: 'MIL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'moses-malone', name: 'Moses Malone', pos: 'C', jersey: '8', originTeamId: 'MIL', entrySeason: '1991-92', isStarter: true, roleNote: 'Hall of Fame Center' },
  { id: 'brad-lohaus', name: 'Brad Lohaus', pos: 'PF', jersey: '54', originTeamId: 'MIL', entrySeason: '1991-92' },
  { id: 'larry-krystkowiak', name: 'Larry Krystkowiak', pos: 'PF', jersey: '42', originTeamId: 'MIL', entrySeason: '1991-92' },
  { id: 'jeff-grayer', name: 'Jeff Grayer', pos: 'SG', jersey: '20', originTeamId: 'MIL', entrySeason: '1991-92' },
  { id: 'fred-roberts', name: 'Fred Roberts', pos: 'PF', jersey: '31', originTeamId: 'MIL', entrySeason: '1991-92' },
  { id: 'danny-schayes', name: 'Danny Schayes', pos: 'C', jersey: '10', originTeamId: 'MIL', entrySeason: '1991-92' },

  // =========================================================================
  // MINNESOTA TIMBERWOLVES (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'pooh-richardson', name: 'Pooh Richardson', pos: 'PG', jersey: '24', originTeamId: 'MIN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'doug-west', name: 'Doug West', pos: 'SG', jersey: '5', originTeamId: 'MIN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'tony-campbell', name: 'Tony Campbell', pos: 'SF', jersey: '19', originTeamId: 'MIN', entrySeason: '1991-92', isStarter: true, roleNote: 'Lead Scorer' },
  { id: 'sam-mitchell', name: 'Sam Mitchell', pos: 'PF', jersey: '42', originTeamId: 'MIN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'felton-spencer', name: 'Felton Spencer', pos: 'C', jersey: '50', originTeamId: 'MIN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'luc-longley', name: 'Luc Longley', pos: 'C', jersey: '13', originTeamId: 'MIN', entrySeason: '1991-92', roleNote: 'Rookie Center' },
  { id: 'tyrone-corbin', name: 'Tyrone Corbin', pos: 'SF', jersey: '23', originTeamId: 'MIN', entrySeason: '1991-92' },
  { id: 'gerald-glass', name: 'Gerald Glass', pos: 'SG', jersey: '35', originTeamId: 'MIN', entrySeason: '1991-92' },
  { id: 'scott-brooks', name: 'Scott Brooks', pos: 'PG', jersey: '1', originTeamId: 'MIN', entrySeason: '1991-92' },
  { id: 'randy-breuer', name: 'Randy Breuer', pos: 'C', jersey: '45', originTeamId: 'MIN', entrySeason: '1991-92' },

  // =========================================================================
  // NEW JERSEY NETS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'mookie-blaylock', name: 'Mookie Blaylock', pos: 'PG', jersey: '10', originTeamId: 'NJN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'drazen-petrovic', name: 'Drazen Petrovic', pos: 'SG', jersey: '3', originTeamId: 'NJN', entrySeason: '1991-92', isStarter: true, roleNote: 'Breakout Scoring Guard' },
  { id: 'chris-morris', name: 'Chris Morris', pos: 'SF', jersey: '34', originTeamId: 'NJN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'derrick-coleman', name: 'Derrick Coleman', pos: 'PF', jersey: '44', originTeamId: 'NJN', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Forward' },
  { id: 'sam-bowie', name: 'Sam Bowie', pos: 'C', jersey: '31', originTeamId: 'NJN', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'kenny-anderson', name: 'Kenny Anderson', pos: 'PG', jersey: '7', originTeamId: 'NJN', entrySeason: '1991-92', roleNote: '1991 #2 Overall Rookie' },
  { id: 'terry-mills', name: 'Terry Mills', pos: 'PF', jersey: '42', originTeamId: 'NJN', entrySeason: '1991-92' },
  { id: 'rafael-addison', name: 'Rafael Addison', pos: 'SF', jersey: '12', originTeamId: 'NJN', entrySeason: '1991-92' },
  { id: 'tate-george', name: 'Tate George', pos: 'PG', jersey: '20', originTeamId: 'NJN', entrySeason: '1991-92' },
  { id: 'chris-dudley', name: 'Chris Dudley', pos: 'C', jersey: '22', originTeamId: 'NJN', entrySeason: '1991-92' },

  // =========================================================================
  // NEW YORK KNICKS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'mark-jackson', name: 'Mark Jackson', pos: 'PG', jersey: '13', originTeamId: 'NYK', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'gerald-wilkins', name: 'Gerald Wilkins', pos: 'SG', jersey: '21', originTeamId: 'NYK', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'xavier-mcdaniel', name: 'Xavier McDaniel', pos: 'SF', jersey: '34', originTeamId: 'NYK', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'charles-oakley', name: 'Charles Oakley', pos: 'PF', jersey: '34', originTeamId: 'NYK', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'patrick-ewing', name: 'Patrick Ewing', pos: 'C', jersey: '33', originTeamId: 'NYK', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA Center' },
  { id: 'john-starks', name: 'John Starks', pos: 'SG', jersey: '3', originTeamId: 'NYK', entrySeason: '1991-92', roleNote: 'Sixth Man Guard' },
  { id: 'anthony-mason', name: 'Anthony Mason', pos: 'PF', jersey: '14', originTeamId: 'NYK', entrySeason: '1991-92' },
  { id: 'greg-anthony', name: 'Greg Anthony', pos: 'PG', jersey: '50', originTeamId: 'NYK', entrySeason: '1991-92' },
  { id: 'kiki-vandeweghe', name: 'Kiki Vandeweghe', pos: 'SF', jersey: '55', originTeamId: 'NYK', entrySeason: '1991-92' },
  { id: 'tim-mccormick', name: 'Tim McCormick', pos: 'C', jersey: '40', originTeamId: 'NYK', entrySeason: '1991-92' },
  { id: 'brian-quinnett', name: 'Brian Quinnett', pos: 'SF', jersey: '23', originTeamId: 'NYK', entrySeason: '1991-92' },

  // =========================================================================
  // ORLANDO MAGIC (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'scott-skiles', name: 'Scott Skiles', pos: 'PG', jersey: '4', originTeamId: 'ORL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'nick-anderson', name: 'Nick Anderson', pos: 'SG', jersey: '25', originTeamId: 'ORL', entrySeason: '1991-92', isStarter: true, roleNote: 'Lead Wing Scorer' },
  { id: 'dennis-scott', name: 'Dennis Scott', pos: 'SF', jersey: '3', originTeamId: 'ORL', entrySeason: '1991-92', isStarter: true, roleNote: '3PT Specialist' },
  { id: 'terry-catledge', name: 'Terry Catledge', pos: 'PF', jersey: '33', originTeamId: 'ORL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'stanley-roberts', name: 'Stanley Roberts', pos: 'C', jersey: '53', originTeamId: 'ORL', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'sam-vincent', name: 'Sam Vincent', pos: 'PG', jersey: '11', originTeamId: 'ORL', entrySeason: '1991-92' },
  { id: 'jerry-reynolds', name: 'Jerry Reynolds', pos: 'SG', jersey: '35', originTeamId: 'ORL', entrySeason: '1991-92' },
  { id: 'jeff-turner', name: 'Jeff Turner', pos: 'PF', jersey: '31', originTeamId: 'ORL', entrySeason: '1991-92' },
  { id: 'greg-kite', name: 'Greg Kite', pos: 'C', jersey: '34', originTeamId: 'ORL', entrySeason: '1991-92' },
  { id: 'anthony-bowie', name: 'Anthony Bowie', pos: 'SG', jersey: '14', originTeamId: 'ORL', entrySeason: '1991-92' },

  // =========================================================================
  // PHILADELPHIA 76ERS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'johnny-dawkins', name: 'Johnny Dawkins', pos: 'PG', jersey: '12', originTeamId: 'PHI', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'hersey-hawkins', name: 'Hersey Hawkins', pos: 'SG', jersey: '33', originTeamId: 'PHI', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Guard' },
  { id: 'armon-gilliam', name: 'Armon Gilliam', pos: 'SF', jersey: '10', originTeamId: 'PHI', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Forward' },
  { id: 'charles-barkley', name: 'Charles Barkley', pos: 'PF', jersey: '34', originTeamId: 'PHI', entrySeason: '1991-92', isStarter: true, missingInDefault2K: true, roleNote: 'Franchise Superstar' },
  { id: 'manute-bol', name: 'Manute Bol', pos: 'C', jersey: '11', originTeamId: 'PHI', entrySeason: '1991-92', isStarter: true, roleNote: 'Shot-Blocking Center' },
  { id: 'ron-anderson', name: 'Ron Anderson', pos: 'SF', jersey: '20', originTeamId: 'PHI', entrySeason: '1991-92' },
  { id: 'charles-shackleford', name: 'Charles Shackleford', pos: 'PF', jersey: '42', originTeamId: 'PHI', entrySeason: '1991-92' },
  { id: 'greg-grant', name: 'Greg Grant', pos: 'PG', jersey: '3', originTeamId: 'PHI', entrySeason: '1991-92' },
  { id: 'kenny-payne', name: 'Kenny Payne', pos: 'SF', jersey: '21', originTeamId: 'PHI', entrySeason: '1991-92' },
  { id: 'jayson-williams', name: 'Jayson Williams', pos: 'PF', jersey: '55', originTeamId: 'PHI', entrySeason: '1991-92' },

  // =========================================================================
  // PHOENIX SUNS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'kevin-johnson', name: 'Kevin Johnson', pos: 'PG', jersey: '7', originTeamId: 'PHX', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA Point Guard' },
  { id: 'jeff-hornacek', name: 'Jeff Hornacek', pos: 'SG', jersey: '14', originTeamId: 'PHX', entrySeason: '1991-92', isStarter: true, roleNote: '1992 All-Star Guard' },
  { id: 'dan-majerle', name: 'Dan Majerle', pos: 'SF', jersey: '9', originTeamId: 'PHX', entrySeason: '1991-92', isStarter: true, roleNote: 'All-Star Wing' },
  { id: 'tom-chambers', name: 'Tom Chambers', pos: 'PF', jersey: '24', originTeamId: 'PHX', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'andrew-lang', name: 'Andrew Lang', pos: 'C', jersey: '28', originTeamId: 'PHX', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'cedric-ceballos', name: 'Cedric Ceballos', pos: 'SF', jersey: '23', originTeamId: 'PHX', entrySeason: '1991-92' },
  { id: 'tim-perry', name: 'Tim Perry', pos: 'PF', jersey: '34', originTeamId: 'PHX', entrySeason: '1991-92' },
  { id: 'mark-west', name: 'Mark West', pos: 'C', jersey: '41', originTeamId: 'PHX', entrySeason: '1991-92' },
  { id: 'negele-knight', name: 'Negele Knight', pos: 'PG', jersey: '32', originTeamId: 'PHX', entrySeason: '1991-92' },
  { id: 'jerrod-mustaf', name: 'Jerrod Mustaf', pos: 'PF', jersey: '22', originTeamId: 'PHX', entrySeason: '1991-92' },

  // =========================================================================
  // PORTLAND TRAIL BLAZERS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'terry-porter', name: 'Terry Porter', pos: 'PG', jersey: '30', originTeamId: 'POR', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'clyde-drexler', name: 'Clyde Drexler', pos: 'SG', jersey: '22', originTeamId: 'POR', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA First Team' },
  { id: 'jerome-kersey', name: 'Jerome Kersey', pos: 'SF', jersey: '25', originTeamId: 'POR', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'buck-williams', name: 'Buck Williams', pos: 'PF', jersey: '52', originTeamId: 'POR', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'kevin-duckworth', name: 'Kevin Duckworth', pos: 'C', jersey: '00', originTeamId: 'POR', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'cliff-robinson', name: 'Clifford Robinson', pos: 'PF', jersey: '3', originTeamId: 'POR', entrySeason: '1991-92', roleNote: 'Sixth Man Forward' },
  { id: 'danny-ainge', name: 'Danny Ainge', pos: 'SG', jersey: '9', originTeamId: 'POR', entrySeason: '1991-92' },
  { id: 'alaa-abdelnaby', name: 'Alaa Abdelnaby', pos: 'PF', jersey: '31', originTeamId: 'POR', entrySeason: '1991-92' },
  { id: 'mark-bryant', name: 'Mark Bryant', pos: 'PF', jersey: '2', originTeamId: 'POR', entrySeason: '1991-92' },
  { id: 'ennis-whatley', name: 'Ennis Whatley', pos: 'PG', jersey: '12', originTeamId: 'POR', entrySeason: '1991-92' },

  // =========================================================================
  // SACRAMENTO KINGS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'spud-webb', name: 'Spud Webb', pos: 'PG', jersey: '4', originTeamId: 'SAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'mitch-richmond', name: 'Mitch Richmond', pos: 'SG', jersey: '2', originTeamId: 'SAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Franchise Scorer' },
  { id: 'lionel-simmons', name: 'Lionel Simmons', pos: 'SF', jersey: '22', originTeamId: 'SAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'wayman-tisdale', name: 'Wayman Tisdale', pos: 'PF', jersey: '23', originTeamId: 'SAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'duane-causwell', name: 'Duane Causwell', pos: 'C', jersey: '31', originTeamId: 'SAC', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'anthony-bonner', name: 'Anthony Bonner', pos: 'PF', jersey: '24', originTeamId: 'SAC', entrySeason: '1991-92' },
  { id: 'pete-chilcutt', name: 'Pete Chilcutt', pos: 'PF', jersey: '32', originTeamId: 'SAC', entrySeason: '1991-92' },
  { id: 'jim-les', name: 'Jim Les', pos: 'PG', jersey: '7', originTeamId: 'SAC', entrySeason: '1991-92' },
  { id: 'randy-brown', name: 'Randy Brown', pos: 'PG', jersey: '3', originTeamId: 'SAC', entrySeason: '1991-92' },
  { id: 'bob-hansen', name: 'Bob Hansen', pos: 'SG', jersey: '20', originTeamId: 'SAC', entrySeason: '1991-92' },

  // =========================================================================
  // SAN ANTONIO SPURS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'rod-strickland', name: 'Rod Strickland', pos: 'PG', jersey: '1', originTeamId: 'SAS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'willie-anderson', name: 'Willie Anderson', pos: 'SG', jersey: '40', originTeamId: 'SAS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'sean-elliott', name: 'Sean Elliott', pos: 'SF', jersey: '32', originTeamId: 'SAS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'terry-cummings', name: 'Terry Cummings', pos: 'PF', jersey: '34', originTeamId: 'SAS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'david-robinson', name: 'David Robinson', pos: 'C', jersey: '50', originTeamId: 'SAS', entrySeason: '1991-92', isStarter: true, roleNote: '1992 Defensive Player of the Year' },
  { id: 'antoine-carr', name: 'Antoine Carr', pos: 'PF', jersey: '35', originTeamId: 'SAS', entrySeason: '1991-92', roleNote: 'Sixth Man Forward' },
  { id: 'sidney-green', name: 'Sidney Green', pos: 'PF', jersey: '21', originTeamId: 'SAS', entrySeason: '1991-92' },
  { id: 'vinnie-johnson', name: 'Vinnie Johnson', pos: 'SG', jersey: '15', originTeamId: 'SAS', entrySeason: '1991-92' },
  { id: 'paul-pressey', name: 'Paul Pressey', pos: 'SF', jersey: '25', originTeamId: 'SAS', entrySeason: '1991-92' },
  { id: 'avery-johnson', name: 'Avery Johnson', pos: 'PG', jersey: '6', originTeamId: 'SAS', entrySeason: '1991-92' },

  // =========================================================================
  // SEATTLE SUPERSONICS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'gary-payton', name: 'Gary Payton', pos: 'PG', jersey: '20', originTeamId: 'SEA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Point Guard' },
  { id: 'ricky-pierce', name: 'Ricky Pierce', pos: 'SG', jersey: '22', originTeamId: 'SEA', entrySeason: '1991-92', isStarter: true, roleNote: 'Lead Scorer' },
  { id: 'derrick-mckey', name: 'Derrick McKey', pos: 'SF', jersey: '31', originTeamId: 'SEA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'shawn-kemp', name: 'Shawn Kemp', pos: 'PF', jersey: '40', originTeamId: 'SEA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'benoit-benjamin', name: 'Benoit Benjamin', pos: 'C', jersey: '00', originTeamId: 'SEA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'eddie-johnson', name: 'Eddie Johnson', pos: 'SF', jersey: '8', originTeamId: 'SEA', entrySeason: '1991-92', roleNote: 'Sixth Man Scorer' },
  { id: 'nate-mcmillan', name: 'Nate McMillan', pos: 'PG', jersey: '10', originTeamId: 'SEA', entrySeason: '1991-92' },
  { id: 'michael-cage', name: 'Michael Cage', pos: 'C', jersey: '44', originTeamId: 'SEA', entrySeason: '1991-92' },
  { id: 'dana-barros', name: 'Dana Barros', pos: 'PG', jersey: '11', originTeamId: 'SEA', entrySeason: '1991-92' },
  { id: 'rich-king', name: 'Rich King', pos: 'C', jersey: '45', originTeamId: 'SEA', entrySeason: '1991-92' },

  // =========================================================================
  // UTAH JAZZ (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'john-stockton', name: 'John Stockton', pos: 'PG', jersey: '12', originTeamId: 'UTA', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA Point Guard' },
  { id: 'jeff-malone', name: 'Jeff Malone', pos: 'SG', jersey: '24', originTeamId: 'UTA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'blue-edwards', name: 'Blue Edwards', pos: 'SF', jersey: '30', originTeamId: 'UTA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Small Forward' },
  { id: 'karl-malone', name: 'Karl Malone', pos: 'PF', jersey: '32', originTeamId: 'UTA', entrySeason: '1991-92', isStarter: true, roleNote: 'All-NBA First Team' },
  { id: 'mark-eaton', name: 'Mark Eaton', pos: 'C', jersey: '53', originTeamId: 'UTA', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Center' },
  { id: 'thurl-bailey', name: 'Thurl Bailey', pos: 'PF', jersey: '41', originTeamId: 'UTA', entrySeason: '1991-92' },
  { id: 'david-benoit', name: 'David Benoit', pos: 'SF', jersey: '21', originTeamId: 'UTA', entrySeason: '1991-92' },
  { id: 'mike-brown', name: 'Mike Brown', pos: 'PF', jersey: '40', originTeamId: 'UTA', entrySeason: '1991-92' },
  { id: 'eric-murdock', name: 'Eric Murdock', pos: 'PG', jersey: '11', originTeamId: 'UTA', entrySeason: '1991-92' },
  { id: 'isaac-austin', name: 'Isaac Austin', pos: 'C', jersey: '50', originTeamId: 'UTA', entrySeason: '1991-92' },

  // =========================================================================
  // WASHINGTON BULLETS (1991-92 Jordan Era Start)
  // =========================================================================
  { id: 'michael-adams', name: 'Michael Adams', pos: 'PG', jersey: '10', originTeamId: 'WAS', entrySeason: '1991-92', isStarter: true, roleNote: '1992 All-Star Guard' },
  { id: 'ledell-eackles', name: 'Ledell Eackles', pos: 'SG', jersey: '21', originTeamId: 'WAS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Shooting Guard' },
  { id: 'harvey-grant', name: 'Harvey Grant', pos: 'SF', jersey: '44', originTeamId: 'WAS', entrySeason: '1991-92', isStarter: true, roleNote: 'Lead Scorer' },
  { id: 'larry-stewart', name: 'Larry Stewart', pos: 'PF', jersey: '33', originTeamId: 'WAS', entrySeason: '1991-92', isStarter: true, roleNote: 'Starting Power Forward' },
  { id: 'pervis-ellison', name: 'Pervis Ellison', pos: 'C', jersey: '43', originTeamId: 'WAS', entrySeason: '1991-92', isStarter: true, roleNote: '1992 Most Improved Player' },
  { id: 'aj-english', name: 'A.J. English', pos: 'SG', jersey: '14', originTeamId: 'WAS', entrySeason: '1991-92' },
  { id: 'david-wingate', name: 'David Wingate', pos: 'SG', jersey: '25', originTeamId: 'WAS', entrySeason: '1991-92' },
  { id: 'tom-hammonds', name: 'Tom Hammonds', pos: 'PF', jersey: '12', originTeamId: 'WAS', entrySeason: '1991-92' },
  { id: 'charles-jones', name: 'Charles Jones', pos: 'PF', jersey: '23', originTeamId: 'WAS', entrySeason: '1991-92' },
  { id: 'bernard-king', name: 'Bernard King', pos: 'SF', jersey: '30', originTeamId: 'WAS', entrySeason: '1991-92', roleNote: 'Injured Reserve (1991-92)' },

  // =========================================================================
  // 1992 DRAFT CLASS (Entering in 1992-93 Season)
  // =========================================================================
  { id: 'shaquille-oneal', name: "Shaquille O'Neal", pos: 'C', jersey: '32', originTeamId: 'ORL', entrySeason: '1992-93', roleNote: '1992 #1 Overall Pick' },
  { id: 'alonzo-mourning', name: 'Alonzo Mourning', pos: 'C', jersey: '33', originTeamId: 'CHA', entrySeason: '1992-93', roleNote: '1992 #2 Overall Pick' },
  { id: 'christian-laettner', name: 'Christian Laettner', pos: 'PF', jersey: '32', originTeamId: 'MIN', entrySeason: '1992-93', roleNote: '1992 #3 Overall Pick' },
  { id: 'jim-jackson', name: 'Jim Jackson', pos: 'SG', jersey: '24', originTeamId: 'DAL', entrySeason: '1992-93', roleNote: '1992 #4 Overall Pick' },
  { id: 'tom-gugliotta', name: 'Tom Gugliotta', pos: 'PF', jersey: '24', originTeamId: 'WAS', entrySeason: '1992-93', roleNote: '1992 #6 Overall Pick' },
  { id: 'walt-williams', name: 'Walt Williams', pos: 'SF', jersey: '42', originTeamId: 'SAC', entrySeason: '1992-93', roleNote: '1992 #7 Overall Pick' },
  { id: 'todd-day', name: 'Todd Day', pos: 'SG', jersey: '10', originTeamId: 'MIL', entrySeason: '1992-93', roleNote: '1992 #8 Overall Pick' },
  { id: 'clarence-weatherspoon', name: 'Clarence Weatherspoon', pos: 'PF', jersey: '35', originTeamId: 'PHI', entrySeason: '1992-93', roleNote: '1992 #9 Overall Pick' },
  { id: 'adam-keefe', name: 'Adam Keefe', pos: 'PF', jersey: '31', originTeamId: 'ATL', entrySeason: '1992-93', roleNote: '1992 #10 Overall Pick' },
  { id: 'robert-horry', name: 'Robert Horry', pos: 'SF', jersey: '25', originTeamId: 'HOU', entrySeason: '1992-93', roleNote: '1992 #11 Overall Pick' },
  { id: 'harold-miner', name: 'Harold Miner', pos: 'SG', jersey: '32', originTeamId: 'MIA', entrySeason: '1992-93', roleNote: '1992 #12 Overall Pick' },
  { id: 'malik-sealy', name: 'Malik Sealy', pos: 'SF', jersey: '21', originTeamId: 'IND', entrySeason: '1992-93', roleNote: '1992 #14 Overall Pick' },
  { id: 'anthony-peeler', name: 'Anthony Peeler', pos: 'SG', jersey: '1', originTeamId: 'LAL', entrySeason: '1992-93', roleNote: '1992 #15 Overall Pick' },
  { id: 'randy-woods', name: 'Randy Woods', pos: 'PG', jersey: '14', originTeamId: 'LAC', entrySeason: '1992-93', roleNote: '1992 #16 Overall Pick' },
  { id: 'doug-christie', name: 'Doug Christie', pos: 'SG', jersey: '35', originTeamId: 'LAL', entrySeason: '1992-93', roleNote: '1992 #17 Overall Pick' },
  { id: 'tracy-murray', name: 'Tracy Murray', pos: 'SF', jersey: '31', originTeamId: 'POR', entrySeason: '1992-93', roleNote: '1992 #18 Overall Pick' },
  { id: 'don-maclean', name: 'Don MacLean', pos: 'PF', jersey: '34', originTeamId: 'WAS', entrySeason: '1992-93', roleNote: '1992 #19 Overall Pick' },
  { id: 'hubert-davis', name: 'Hubert Davis', pos: 'SG', jersey: '44', originTeamId: 'NYK', entrySeason: '1992-93', roleNote: '1992 #20 Overall Pick' },
  { id: 'oliver-miller', name: 'Oliver Miller', pos: 'C', jersey: '25', originTeamId: 'PHX', entrySeason: '1992-93', roleNote: '1992 #22 Overall Pick' },
  { id: 'latrell-sprewell', name: 'Latrell Sprewell', pos: 'SG', jersey: '15', originTeamId: 'GSW', entrySeason: '1992-93', roleNote: '1992 #24 Overall Pick' },
  { id: 'brent-price', name: 'Brent Price', pos: 'PG', jersey: '20', originTeamId: 'WAS', entrySeason: '1992-93' },

  // =========================================================================
  // 1993–2001 DRAFT CLASSES & LATER ARRIVALS REFERENCED IN TRADES
  // =========================================================================
  // 1993 Draft Class
  { id: 'chris-webber', name: 'Chris Webber', pos: 'PF', jersey: '4', originTeamId: 'ORL', entrySeason: '1993-94', roleNote: '1993 #1 Overall Pick' },
  { id: 'shawn-bradley', name: 'Shawn Bradley', pos: 'C', jersey: '76', originTeamId: 'PHI', entrySeason: '1993-94', roleNote: '1993 #2 Overall Pick' },
  { id: 'penny-hardaway', name: 'Anfernee Hardaway', pos: 'PG', jersey: '1', originTeamId: 'GSW', entrySeason: '1993-94', roleNote: '1993 #3 Overall Pick' },
  { id: 'jamal-mashburn', name: 'Jamal Mashburn', pos: 'SF', jersey: '24', originTeamId: 'DAL', entrySeason: '1993-94', roleNote: '1993 #4 Overall Pick' },
  { id: 'isaiah-rider', name: 'Isaiah Rider', pos: 'SG', jersey: '34', originTeamId: 'MIN', entrySeason: '1993-94', roleNote: '1993 #5 Overall Pick' },
  { id: 'vin-baker', name: 'Vin Baker', pos: 'PF', jersey: '42', originTeamId: 'MIL', entrySeason: '1993-94', roleNote: '1993 #8 Overall Pick' },
  { id: 'rodney-rogers', name: 'Rodney Rogers', pos: 'PF', jersey: '54', originTeamId: 'DEN', entrySeason: '1993-94', roleNote: '1993 #9 Overall Pick' },
  { id: 'sam-cassell', name: 'Sam Cassell', pos: 'PG', jersey: '10', originTeamId: 'HOU', entrySeason: '1993-94', roleNote: '1993 #24 Overall Pick' },
  { id: 'nick-van-exel', name: 'Nick Van Exel', pos: 'PG', jersey: '9', originTeamId: 'LAL', entrySeason: '1993-94', roleNote: '1993 #37 Overall Pick' },
  { id: 'toni-kukoc', name: 'Toni Kukoc', pos: 'SF', jersey: '7', originTeamId: 'CHI', entrySeason: '1993-94', roleNote: '1996 Sixth Man of the Year' },
  { id: 'steve-kerr', name: 'Steve Kerr', pos: 'PG', jersey: '25', originTeamId: 'CHI', entrySeason: '1993-94', roleNote: 'All-Time 3PT Percentage Leader' },
  { id: 'chris-mills', name: 'Chris Mills', pos: 'SF', jersey: '24', originTeamId: 'CLE', entrySeason: '1993-94' },
  { id: 'allan-houston', name: 'Allan Houston', pos: 'SG', jersey: '20', originTeamId: 'DET', entrySeason: '1993-94', roleNote: '1993 #11 Overall Pick' },
  { id: 'david-wesley', name: 'David Wesley', pos: 'PG', jersey: '4', originTeamId: 'NJN', entrySeason: '1993-94', roleNote: 'Undrafted · Signed NJN 1993' },
  { id: 'isaiah-morris', name: 'Isaiah Morris', pos: 'PF', jersey: '33', originTeamId: 'MIA', entrySeason: '1992-93' },

  // 1994 Draft Class
  { id: 'glenn-robinson', name: 'Glenn Robinson', pos: 'SF', jersey: '13', originTeamId: 'MIL', entrySeason: '1994-95', roleNote: '1994 #1 Overall Pick' },
  { id: 'jason-kidd', name: 'Jason Kidd', pos: 'PG', jersey: '5', originTeamId: 'DAL', entrySeason: '1994-95', roleNote: '1994 #2 Overall Pick' },
  { id: 'grant-hill', name: 'Grant Hill', pos: 'SF', jersey: '33', originTeamId: 'DET', entrySeason: '1994-95', roleNote: '1994 #3 Overall Pick' },
  { id: 'donyell-marshall', name: 'Donyell Marshall', pos: 'PF', jersey: '42', originTeamId: 'MIN', entrySeason: '1994-95', roleNote: '1994 #4 Overall Pick' },
  { id: 'juwan-howard', name: 'Juwan Howard', pos: 'PF', jersey: '5', originTeamId: 'WAS', entrySeason: '1994-95', roleNote: '1994 #5 Overall Pick' },
  { id: 'eddie-jones', name: 'Eddie Jones', pos: 'SG', jersey: '6', originTeamId: 'LAL', entrySeason: '1994-95', roleNote: '1994 #10 Overall Pick' },
  { id: 'khalid-reeves', name: 'Khalid Reeves', pos: 'PG', jersey: '6', originTeamId: 'MIA', entrySeason: '1994-95', roleNote: '1994 #12 Overall Pick' },
  { id: 'jalen-rose', name: 'Jalen Rose', pos: 'SF', jersey: '5', originTeamId: 'DEN', entrySeason: '1994-95', roleNote: '1994 #13 Overall Pick' },
  { id: 'eric-piatkowski', name: 'Eric Piatkowski', pos: 'SG', jersey: '52', originTeamId: 'IND', entrySeason: '1994-95', roleNote: '1994 #15 Overall Pick' },
  { id: 'wesley-person', name: 'Wesley Person', pos: 'SG', jersey: '1', originTeamId: 'PHX', entrySeason: '1994-95', roleNote: '1994 #23 Overall Pick' },
  { id: 'tony-dumas', name: 'Tony Dumas', pos: 'SG', jersey: '17', originTeamId: 'DAL', entrySeason: '1994-95' },
  { id: 'eric-montross', name: 'Eric Montross', pos: 'C', jersey: '00', originTeamId: 'BOS', entrySeason: '1994-95' },
  { id: 'aaron-mckie', name: 'Aaron McKie', pos: 'SG', jersey: '23', originTeamId: 'POR', entrySeason: '1994-95' },

  // 1995 Draft & Expansion Class
  { id: 'joe-smith', name: 'Joe Smith', pos: 'PF', jersey: '32', originTeamId: 'GSW', entrySeason: '1995-96', roleNote: '1995 #1 Overall Pick' },
  { id: 'antonio-mcdyess', name: 'Antonio McDyess', pos: 'PF', jersey: '24', originTeamId: 'LAC', entrySeason: '1995-96', roleNote: '1995 #2 Overall Pick' },
  { id: 'jerry-stackhouse', name: 'Jerry Stackhouse', pos: 'SG', jersey: '42', originTeamId: 'PHI', entrySeason: '1995-96', roleNote: '1995 #3 Overall Pick' },
  { id: 'rasheed-wallace', name: 'Rasheed Wallace', pos: 'PF', jersey: '30', originTeamId: 'WAS', entrySeason: '1995-96', roleNote: '1995 #4 Overall Pick' },
  { id: 'damon-stoudamire', name: 'Damon Stoudamire', pos: 'PG', jersey: '20', originTeamId: 'TOR', entrySeason: '1995-96', roleNote: '1995 #7 Overall (TOR)' },
  { id: 'bryant-reeves', name: 'Bryant Reeves', pos: 'C', jersey: '50', originTeamId: 'VAN', entrySeason: '1995-96', roleNote: '1995 #6 Overall (VAN)' },
  { id: 'brent-barry', name: 'Brent Barry', pos: 'SG', jersey: '31', originTeamId: 'DEN', entrySeason: '1995-96', roleNote: '1995 #15 Overall Pick' },
  { id: 'theo-ratliff', name: 'Theo Ratliff', pos: 'C', jersey: '42', originTeamId: 'DET', entrySeason: '1995-96', roleNote: '1995 #18 Overall Pick' },
  { id: 'michael-finley', name: 'Michael Finley', pos: 'SF', jersey: '4', originTeamId: 'PHX', entrySeason: '1995-96', roleNote: '1995 #21 Overall Pick' },
  { id: 'eric-snow', name: 'Eric Snow', pos: 'PG', jersey: '3', originTeamId: 'SEA', entrySeason: '1995-96', roleNote: '1995 #43 Overall Pick' },
  { id: 'travis-best', name: 'Travis Best', pos: 'PG', jersey: '4', originTeamId: 'IND', entrySeason: '1995-96' },
  { id: 'gary-trent', name: 'Gary Trent', pos: 'PF', jersey: '33', originTeamId: 'POR', entrySeason: '1995-96' },
  { id: 'ed-obannon', name: "Ed O'Bannon", pos: 'SF', jersey: '31', originTeamId: 'NJN', entrySeason: '1995-96' },
  { id: 'carlos-rogers', name: 'Carlos Rogers', pos: 'PF', jersey: '34', originTeamId: 'GSW', entrySeason: '1995-96' },
  { id: 'matt-geiger', name: 'Matt Geiger', pos: 'C', jersey: '52', originTeamId: 'MIA', entrySeason: '1995-96' },
  { id: 'rex-walters', name: 'Rex Walters', pos: 'SG', jersey: '23', originTeamId: 'NJN', entrySeason: '1995-96' },
  { id: 'arvydas-sabonis', name: 'Arvydas Sabonis', pos: 'C', jersey: '11', originTeamId: 'POR', entrySeason: '1995-96', roleNote: '1995 International Signing (Lithuania)' },

  // 1996 Draft Class
  { id: 'shareef-abdur-rahim', name: 'Shareef Abdur-Rahim', pos: 'PF', jersey: '3', originTeamId: 'VAN', entrySeason: '1996-97', roleNote: '1996 #3 Overall Pick' },
  { id: 'stephon-marbury', name: 'Stephon Marbury', pos: 'PG', jersey: '3', originTeamId: 'MIL', entrySeason: '1996-97', roleNote: '1996 #4 Overall Pick' },
  { id: 'ray-allen', name: 'Ray Allen', pos: 'SG', jersey: '34', originTeamId: 'MIN', entrySeason: '1996-97', roleNote: '1996 #5 Overall Pick' },
  { id: 'kobe-bryant', name: 'Kobe Bryant', pos: 'SG', jersey: '8', originTeamId: 'CHA', entrySeason: '1996-97', roleNote: '1996 #13 Overall Pick' },
  { id: 'steve-nash', name: 'Steve Nash', pos: 'PG', jersey: '13', originTeamId: 'PHX', entrySeason: '1996-97', roleNote: '1996 #15 Overall Pick' },
  { id: 'jermaine-oneal', name: "Jermaine O'Neal", pos: 'PF', jersey: '5', originTeamId: 'POR', entrySeason: '1996-97', roleNote: '1996 #17 Overall Pick' },
  { id: 'pj-brown', name: 'P.J. Brown', pos: 'PF', jersey: '42', originTeamId: 'MIA', entrySeason: '1996-97' },
  { id: 'chris-childs', name: 'Chris Childs', pos: 'PG', jersey: '1', originTeamId: 'NYK', entrySeason: '1996-97' },
  { id: 'othella-harrington', name: 'Othella Harrington', pos: 'PF', jersey: '32', originTeamId: 'HOU', entrySeason: '1996-97' },

  // 1997 Draft & Late-90s Class
  { id: 'chauncey-billups', name: 'Chauncey Billups', pos: 'PG', jersey: '4', originTeamId: 'BOS', entrySeason: '1997-98', roleNote: '1997 #3 Overall Pick' },
  { id: 'tracy-mcgrady', name: 'Tracy McGrady', pos: 'SG', jersey: '1', originTeamId: 'TOR', entrySeason: '1997-98', roleNote: '1997 #9 Overall Pick' },
  { id: 'alvin-williams', name: 'Alvin Williams', pos: 'PG', jersey: '20', originTeamId: 'POR', entrySeason: '1997-98', roleNote: '1997 #47 Overall Pick' },
  { id: 'brian-grant', name: 'Brian Grant', pos: 'PF', jersey: '44', originTeamId: 'POR', entrySeason: '1997-98' },
  { id: 'kelvin-cato', name: 'Kelvin Cato', pos: 'C', jersey: '13', originTeamId: 'POR', entrySeason: '1997-98' },
  { id: 'tony-battie', name: 'Tony Battie', pos: 'C', jersey: '40', originTeamId: 'DEN', entrySeason: '1997-98' },

  // 1998 Draft Class
  { id: 'mike-bibby', name: 'Mike Bibby', pos: 'PG', jersey: '10', originTeamId: 'VAN', entrySeason: '1998-99', roleNote: '1998 #2 Overall Pick' },
  { id: 'raef-lafrentz', name: 'Raef LaFrentz', pos: 'PF', jersey: '45', originTeamId: 'DEN', entrySeason: '1998-99', roleNote: '1998 #3 Overall Pick' },
  { id: 'antawn-jamison', name: 'Antawn Jamison', pos: 'PF', jersey: '33', originTeamId: 'TOR', entrySeason: '1998-99', roleNote: '1998 #4 Overall Pick' },
  { id: 'vince-carter', name: 'Vince Carter', pos: 'SG', jersey: '15', originTeamId: 'GSW', entrySeason: '1998-99', roleNote: '1998 #5 Overall Pick' },
  { id: 'robert-traylor', name: 'Robert Traylor', pos: 'PF', jersey: '34', originTeamId: 'DAL', entrySeason: '1998-99', roleNote: '1998 #6 Overall Pick' },
  { id: 'jason-williams', name: 'Jason Williams', pos: 'PG', jersey: '55', originTeamId: 'SAC', entrySeason: '1998-99', roleNote: '1998 #7 Overall Pick' },
  { id: 'larry-hughes', name: 'Larry Hughes', pos: 'SG', jersey: '20', originTeamId: 'PHI', entrySeason: '1998-99', roleNote: '1998 #8 Overall Pick' },
  { id: 'dirk-nowitzki', name: 'Dirk Nowitzki', pos: 'PF', jersey: '41', originTeamId: 'MIL', entrySeason: '1998-99', roleNote: '1998 #9 Overall Pick' },
  { id: 'pat-garrity', name: 'Pat Garrity', pos: 'PF', jersey: '9', originTeamId: 'MIL', entrySeason: '1998-99', roleNote: '1998 #19 Overall Pick' },
  { id: 'tyronn-lue', name: 'Tyronn Lue', pos: 'PG', jersey: '10', originTeamId: 'DEN', entrySeason: '1998-99' },
  { id: 'nazr-mohammed', name: 'Nazr Mohammed', pos: 'C', jersey: '13', originTeamId: 'PHI', entrySeason: '1998-99' },
  { id: 'ricky-davis', name: 'Ricky Davis', pos: 'SG', jersey: '31', originTeamId: 'CHA', entrySeason: '1998-99' },
  { id: 'michael-dickerson', name: 'Michael Dickerson', pos: 'SG', jersey: '8', originTeamId: 'HOU', entrySeason: '1998-99' },

  // 1999 Draft Class
  { id: 'elton-brand', name: 'Elton Brand', pos: 'PF', jersey: '42', originTeamId: 'CHI', entrySeason: '1999-00', roleNote: '1999 #1 Overall Pick' },
  { id: 'steve-francis', name: 'Steve Francis', pos: 'PG', jersey: '3', originTeamId: 'VAN', entrySeason: '1999-00', roleNote: '1999 #2 Overall Pick' },
  { id: 'andre-miller', name: 'Andre Miller', pos: 'PG', jersey: '24', originTeamId: 'CLE', entrySeason: '1999-00', roleNote: '1999 #8 Overall Pick' },
  { id: 'ron-artest', name: 'Ron Artest', pos: 'SF', jersey: '15', originTeamId: 'CHI', entrySeason: '1999-00', roleNote: '1999 #16 Overall Pick' },
  { id: 'ben-wallace', name: 'Ben Wallace', pos: 'C', jersey: '3', originTeamId: 'ORL', entrySeason: '1999-00', roleNote: 'Undrafted Defensive Anchor' },
  { id: 'chucky-atkins', name: 'Chucky Atkins', pos: 'PG', jersey: '12', originTeamId: 'ORL', entrySeason: '1999-00' },
  { id: 'bruce-bowen', name: 'Bruce Bowen', pos: 'SF', jersey: '12', originTeamId: 'PHI', entrySeason: '1999-00' },
  { id: 'travis-knight', name: 'Travis Knight', pos: 'C', jersey: '40', originTeamId: 'LAL', entrySeason: '1999-00' },
  { id: 'lorenzen-wright', name: 'Lorenzen Wright', pos: 'C', jersey: '42', originTeamId: 'ATL', entrySeason: '1999-00' },

  // 2000 & 2001 Draft Classes
  { id: 'darius-miles', name: 'Darius Miles', pos: 'SF', jersey: '21', originTeamId: 'LAC', entrySeason: '2000-01', roleNote: '2000 #3 Overall Pick' },
  { id: 'etan-thomas', name: 'Etan Thomas', pos: 'PF', jersey: '36', originTeamId: 'DAL', entrySeason: '2000-01' },
  { id: 'derek-anderson', name: 'Derek Anderson', pos: 'SG', jersey: '1', originTeamId: 'SAS', entrySeason: '2000-01' },
  { id: 'brad-miller', name: 'Brad Miller', pos: 'C', jersey: '52', originTeamId: 'CHI', entrySeason: '2000-01' },
  { id: 'ron-mercer', name: 'Ron Mercer', pos: 'SG', jersey: '5', originTeamId: 'CHI', entrySeason: '2000-01' },
  { id: 'brevin-knight', name: 'Brevin Knight', pos: 'PG', jersey: '22', originTeamId: 'ATL', entrySeason: '2000-01' },
  { id: 'tyson-chandler', name: 'Tyson Chandler', pos: 'C', jersey: '3', originTeamId: 'LAC', entrySeason: '2001-02', roleNote: '2001 #2 Overall Pick' },
  { id: 'pau-gasol', name: 'Pau Gasol', pos: 'PF', jersey: '16', originTeamId: 'ATL', entrySeason: '2001-02', roleNote: '2001 #3 Overall Pick' },
];

export const PLAYER_MAP: Record<string, Player> = Object.fromEntries(
  PLAYERS_DATABASE.map((p) => [p.id, p])
);
