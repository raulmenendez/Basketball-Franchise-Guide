import { HistoricalTrade, TradeLeg } from '../../types/nba';
import { slugify } from '../kobe/rosters2003';

/**
 * NBA 2K Magic vs. Bird Era historical trades. Source: Basketball-Reference NBA_1984 and NBA_1985
 * transaction logs. Summer moves (draft night, July–September) belong to the season that follows.
 */

const leg = (receivingTeamId: string, players: string[], picksIn: string[] = []): TradeLeg => ({
  receivingTeamId,
  playersIn: players.map(slugify),
  picksIn,
});

export const MAGIC_TRADES: HistoricalTrade[] = [
  // ===== 1983–84 SEASON =====
  {
    id: 'm-1983-mcnamara-spurs',
    date: '1983-11-04',
    displayDate: 'Nov 4, 1983',
    season: '1983-84',
    title: "Mark McNamara to San Antonio",
    significance: 'Notable',
    teamsInvolved: ["SAS", "PHI"],
    legs: [
      leg('SAS', ["Mark McNamara"]),
      leg('PHI', [], ["1988 2nd Rd Pick (SAS)"]),
    ],
    historicalImpact:
      "Philadelphia moved its backup center from the 1983 title team for a future second-round pick.",
    nba2kExecutionNote: "Execute on Nov 4, 1983.",
  },
  {
    id: 'm-1983-sam-williams-sixers',
    date: '1983-11-12',
    displayDate: 'Nov 12, 1983',
    season: '1983-84',
    title: "Sam Williams to Philadelphia",
    significance: 'Notable',
    teamsInvolved: ["PHI", "GSW"],
    legs: [
      leg('PHI', ["Sam Williams"]),
      leg('GSW', [], ["1984 2nd Rd Pick (PHI)"]),
    ],
    historicalImpact:
      "The champions added a rebounding big man behind Moses Malone.",
    nba2kExecutionNote: "Execute on Nov 12, 1983.",
  },
  {
    id: 'm-1984-brewer-spurs',
    date: '1984-01-20',
    displayDate: 'Jan 20, 1984',
    season: '1983-84',
    title: "Ron Brewer to San Antonio",
    significance: 'Notable',
    teamsInvolved: ["SAS", "GSW"],
    legs: [
      leg('SAS', ["Ron Brewer"]),
      leg('GSW', [], ["1985 2nd Rd Pick (SAS) — became Manute Bol"]),
    ],
    historicalImpact:
      "Golden State turned a bench guard into the pick that later brought Manute Bol.",
    nba2kExecutionNote: "Execute on Jan 20, 1984.",
  },
  {
    id: 'm-1984-edmonson-nuggets',
    date: '1984-01-21',
    displayDate: 'Jan 21, 1984',
    season: '1983-84',
    title: "Keith Edmonson to Denver",
    significance: 'Notable',
    teamsInvolved: ["DEN", "SAS"],
    legs: [
      leg('DEN', ["Keith Edmonson"]),
      leg('SAS', [], ["1984 3rd Rd Pick (DEN)"]),
    ],
    historicalImpact:
      "A small mid-season deal that sent a young guard to Doug Moe’s run-and-gun Nuggets.",
    nba2kExecutionNote: "Execute on Jan 21, 1984.",
  },
  {
    id: 'm-1984-theus-kings',
    date: '1984-02-15',
    displayDate: 'Feb 15, 1984',
    season: '1983-84',
    title: "Reggie Theus to Kansas City",
    significance: 'Major',
    teamsInvolved: ["SAC", "CHI"],
    legs: [
      leg('SAC', ["Reggie Theus"]),
      leg('CHI', ["Steve Johnson"], ["1984 2nd Rd Pick (KC)", "Two 1985 2nd Rd Picks (KC)"]),
    ],
    historicalImpact:
      "The Bulls broke with their high-scoring guard months before drafting Michael Jordan; Theus became the Kings’ leading scorer.",
    nba2kExecutionNote: "Execute on Feb 15, 1984. The Kings are still in Kansas City (SAC id).",
  },
  // ===== 1984–85 SEASON =====
  {
    id: 'm-1984-vandeweghe-blazers',
    date: '1984-06-07',
    displayDate: 'Jun 7, 1984',
    season: '1984-85',
    title: "Kiki Vandeweghe to Portland for Lever, Natt and Cooper",
    significance: 'Blockbuster',
    teamsInvolved: ["POR", "DEN"],
    legs: [
      leg('POR', ["Kiki Vandeweghe"]),
      leg('DEN', ["Fat Lever", "Calvin Natt", "Wayne Cooper"], ["1984 2nd Rd Pick (POR)", "1985 1st Rd Pick (POR) — became Blair Rasmussen"]),
    ],
    historicalImpact:
      "Denver swapped its All-Star scorer for three starters, and Fat Lever grew into a triple-double machine; Portland got a pure scorer to pair with its 1984 picks.",
    nba2kExecutionNote: "Execute before the 1984 Draft (Jun 7, 1984).",
  },
  {
    id: 'm-1984-roundfield-pistons',
    date: '1984-06-18',
    displayDate: 'Jun 18, 1984',
    season: '1984-85',
    title: "Dan Roundfield to Detroit",
    significance: 'Major',
    teamsInvolved: ["DET", "ATL"],
    legs: [
      leg('DET', ["Dan Roundfield"]),
      leg('ATL', ["Antoine Carr", "Cliff Levingston"], ["1986 2nd Rd Pick (DET)", "1987 2nd Rd Pick (DET)"]),
    ],
    historicalImpact:
      "Detroit added an All-Defensive power forward for Isiah Thomas; Atlanta got younger frontcourt help for Dominique Wilkins.",
    nba2kExecutionNote: "Execute on Jun 18, 1984. Antoine Carr arrives from Italy.",
  },
  {
    id: 'm-1984-gus-williams-bullets',
    date: '1984-06-19',
    displayDate: 'Jun 19, 1984',
    season: '1984-85',
    title: "Gus Williams to Washington",
    significance: 'Major',
    teamsInvolved: ["WAS", "SEA"],
    legs: [
      leg('WAS', ["Gus Williams"]),
      leg('SEA', ["Ricky Sobers"], ["Tim McCormick (1984 #12 pick, draft rights)"]),
    ],
    historicalImpact:
      "Seattle’s 1979 title hero moved to the Bullets for a veteran guard and the rights to rookie center Tim McCormick.",
    nba2kExecutionNote: "Execute on 1984 Draft day (Jun 19). McCormick is listed with Seattle.",
  },
  {
    id: 'm-1984-turpin-cavaliers',
    date: '1984-06-19',
    displayDate: 'Jun 19, 1984',
    season: '1984-85',
    title: "Melvin Turpin to Cleveland",
    significance: 'Notable',
    teamsInvolved: ["CLE", "WAS"],
    legs: [
      leg('CLE', [], ["Melvin Turpin (1984 #6 pick, draft rights)"]),
      leg('WAS', ["Cliff Robinson"], ["Tim McCormick (draft rights)"]),
    ],
    historicalImpact:
      "Washington moved the sixth pick for a proven forward and flipped McCormick to Seattle the same day.",
    nba2kExecutionNote: "Execute on 1984 Draft day. Turpin is listed with Cleveland.",
  },
  {
    id: 'm-1984-whitehead-warriors',
    date: '1984-06-19',
    displayDate: 'Jun 19, 1984',
    season: '1984-85',
    title: "Jerome Whitehead to Golden State",
    significance: 'Notable',
    teamsInvolved: ["GSW", "LAC"],
    legs: [
      leg('GSW', ["Jerome Whitehead"]),
      leg('LAC', [], ["Jay Murphy (1984 #31 pick, draft rights)"]),
    ],
    historicalImpact:
      "The Clippers traded a backup center for a second-round rookie before their move to Los Angeles.",
    nba2kExecutionNote: "Execute on 1984 Draft day.",
  },
  {
    id: 'm-1984-elston-turner-nuggets',
    date: '1984-08-03',
    displayDate: 'Aug 3, 1984',
    season: '1984-85',
    title: "Elston Turner to Denver (free-agent compensation)",
    significance: 'Notable',
    teamsInvolved: ["DEN", "DAL"],
    legs: [
      leg('DEN', ["Elston Turner"]),
      leg('DAL', ["Howard Carter"]),
    ],
    historicalImpact:
      "Denver signed the Mavericks’ restricted free agent and sent Howard Carter back as compensation.",
    nba2kExecutionNote: "Sign Turner with Denver and send Carter to Dallas.",
  },
  {
    id: 'm-1984-johnny-davis-cavaliers',
    date: '1984-08-08',
    displayDate: 'Aug 8, 1984',
    season: '1984-85',
    title: "Johnny Davis to Cleveland",
    significance: 'Notable',
    teamsInvolved: ["CLE", "ATL"],
    legs: [
      leg('CLE', ["Johnny Davis"]),
      leg('ATL', ["John Garris", "Stewart Granger"]),
    ],
    historicalImpact:
      "Cleveland added a veteran point guard for George Karl’s first season.",
    nba2kExecutionNote: "Execute on Aug 8, 1984.",
  },
  {
    id: 'm-1984-caldwell-jones-bulls',
    date: '1984-08-10',
    displayDate: 'Aug 10, 1984',
    season: '1984-85',
    title: "Caldwell Jones to Chicago",
    significance: 'Notable',
    teamsInvolved: ["CHI", "HOU"],
    legs: [
      leg('CHI', ["Caldwell Jones"]),
      leg('HOU', ["Mitchell Wiggins"], ["1985 2nd Rd Pick (CHI)", "1985 3rd Rd Pick (CHI)"]),
    ],
    historicalImpact:
      "With Olajuwon and Sampson in Houston, the veteran center went to Michael Jordan’s first Bulls team.",
    nba2kExecutionNote: "Execute on Aug 10, 1984.",
  },
  {
    id: 'm-1984-bryant-mavericks',
    date: '1984-09-14',
    displayDate: 'Sep 14, 1984',
    season: '1984-85',
    title: "Wallace Bryant to Dallas",
    significance: 'Notable',
    teamsInvolved: ["DAL", "CHI"],
    legs: [
      leg('DAL', ["Wallace Bryant"]),
      leg('CHI', [], ["1986 2nd Rd Pick (DAL)"]),
    ],
    historicalImpact:
      "A preseason deal for a backup center.",
    nba2kExecutionNote: "Execute on Sep 14, 1984.",
  },
  {
    id: 'm-1984-rautins-pacers',
    date: '1984-09-14',
    displayDate: 'Sep 14, 1984',
    season: '1984-85',
    title: "Leo Rautins to Indiana",
    significance: 'Notable',
    teamsInvolved: ["IND", "PHI"],
    legs: [
      leg('IND', ["Leo Rautins"]),
      leg('PHI', [], ["1987 3rd Rd Pick (IND)"]),
    ],
    historicalImpact:
      "Indiana took a chance on the Canadian forward; he was waived before the season.",
    nba2kExecutionNote: "Execute on Sep 14, 1984.",
  },
  {
    id: 'm-1984-mckenna-rockets',
    date: '1984-09-17',
    displayDate: 'Sep 17, 1984',
    season: '1984-85',
    title: "Kevin McKenna to Houston",
    significance: 'Notable',
    teamsInvolved: ["HOU", "IND"],
    legs: [
      leg('HOU', ["Kevin McKenna"]),
      leg('IND', [], ["1985 5th Rd Pick (HOU)"]),
    ],
    historicalImpact:
      "A preseason depth deal.",
    nba2kExecutionNote: "Execute on Sep 17, 1984.",
  },
  {
    id: 'm-1984-warrick-clippers',
    date: '1984-09-25',
    displayDate: 'Sep 25, 1984',
    season: '1984-85',
    title: "Bryan Warrick to the Clippers",
    significance: 'Notable',
    teamsInvolved: ["LAC", "WAS"],
    legs: [
      leg('LAC', ["Bryan Warrick"]),
      leg('WAS', [], ["1985 3rd Rd Pick (LAC)"]),
    ],
    historicalImpact:
      "A backup guard for the Clippers’ first season in Los Angeles.",
    nba2kExecutionNote: "Execute on Sep 25, 1984.",
  },
  {
    id: 'm-1984-marques-clippers',
    date: '1984-09-29',
    displayDate: 'Sep 29, 1984',
    season: '1984-85',
    title: "Marques Johnson to the Clippers for Terry Cummings",
    significance: 'Blockbuster',
    teamsInvolved: ["LAC", "MIL"],
    legs: [
      leg('LAC', ["Marques Johnson", "Junior Bridgeman", "Harvey Catchings"], ["Cash"]),
      leg('MIL', ["Terry Cummings", "Craig Hodges", "Ricky Pierce"]),
    ],
    historicalImpact:
      "Milwaukee swapped its star forward for the 1983 Rookie of the Year; Cummings, Pierce and Hodges kept the Bucks winning the Central.",
    nba2kExecutionNote: "Execute on Sep 29, 1984.",
  },
  {
    id: 'm-1984-lucas-rockets',
    date: '1984-10-04',
    displayDate: 'Oct 4, 1984',
    season: '1984-85',
    title: "John Lucas back to Houston",
    significance: 'Notable',
    teamsInvolved: ["HOU", "SAS"],
    legs: [
      leg('HOU', ["John Lucas"], ["1985 3rd Rd Pick (SAS)"]),
      leg('SAS', ["James Bailey"], ["1985 2nd Rd Pick (HOU)"]),
    ],
    historicalImpact:
      "The former #1 pick returned to Houston to run the point for the Twin Towers.",
    nba2kExecutionNote: "Execute on Oct 4, 1984.",
  },
  {
    id: 'm-1984-gerald-henderson-sonics',
    date: '1984-10-16',
    displayDate: 'Oct 16, 1984',
    season: '1984-85',
    title: "Gerald Henderson to Seattle",
    significance: 'Major',
    teamsInvolved: ["SEA", "BOS"],
    legs: [
      leg('SEA', ["Gerald Henderson"]),
      leg('BOS', [], ["1986 1st Rd Pick (SEA) — became Len Bias"]),
    ],
    historicalImpact:
      "Boston moved its starting point guard (Dennis Johnson took over) for the pick that became Len Bias.",
    nba2kExecutionNote: "Execute on Oct 16, 1984.",
  },
  {
    id: 'm-1984-butch-carter-knicks',
    date: '1984-10-19',
    displayDate: 'Oct 19, 1984',
    season: '1984-85',
    title: "Butch Carter to New York",
    significance: 'Notable',
    teamsInvolved: ["NYK", "IND"],
    legs: [
      leg('NYK', ["Butch Carter"]),
      leg('IND', [], ["1985 2nd Rd Pick (NYK)"]),
    ],
    historicalImpact:
      "A guard for Bernard King’s Knicks.",
    nba2kExecutionNote: "Execute on Oct 19, 1984.",
  },
  {
    id: 'm-1984-garnett-pacers',
    date: '1984-10-22',
    displayDate: 'Oct 22, 1984',
    season: '1984-85',
    title: "Bill Garnett and Terence Stansbury to Indiana",
    significance: 'Notable',
    teamsInvolved: ["IND", "DAL"],
    legs: [
      leg('IND', ["Bill Garnett"], ["Terence Stansbury (1984 #15 pick, rights)"]),
      leg('DAL', [], ["1990 1st Rd Pick (IND)"]),
    ],
    historicalImpact:
      "Dallas sold two young players for a distant first-round pick.",
    nba2kExecutionNote: "Execute on Oct 22, 1984. Stansbury is listed with Indiana.",
  },
  {
    id: 'm-1984-bailey-knicks',
    date: '1984-10-24',
    displayDate: 'Oct 24, 1984',
    season: '1984-85',
    title: "James Bailey to New York",
    significance: 'Notable',
    teamsInvolved: ["NYK", "SAS"],
    legs: [
      leg('NYK', ["James Bailey"]),
      leg('SAS', [], ["1986 3rd Rd Pick (NYK)"]),
    ],
    historicalImpact:
      "San Antonio flipped Bailey three weeks after getting him.",
    nba2kExecutionNote: "Execute on Oct 24, 1984.",
  },
  {
    id: 'm-1984-mcdowell-rockets',
    date: '1984-10-29',
    displayDate: 'Oct 29, 1984',
    season: '1984-85',
    title: "Hank McDowell to Houston",
    significance: 'Notable',
    teamsInvolved: ["HOU", "LAC"],
    legs: [
      leg('HOU', ["Hank McDowell"]),
      leg('LAC', [], ["1985 3rd Rd Pick (HOU)"]),
    ],
    historicalImpact:
      "Frontcourt depth behind Olajuwon and Sampson.",
    nba2kExecutionNote: "Execute on Oct 29, 1984.",
  },
  {
    id: 'm-1984-knight-spurs',
    date: '1984-12-11',
    displayDate: 'Dec 11, 1984',
    season: '1984-85',
    title: "Billy Knight for Mark McNamara",
    significance: 'Notable',
    teamsInvolved: ["SAS", "SAC"],
    legs: [
      leg('SAS', ["Billy Knight"]),
      leg('SAC', ["Mark McNamara"]),
    ],
    historicalImpact:
      "A swap of veterans between the Spurs and the Kings.",
    nba2kExecutionNote: "Execute on Dec 11, 1984.",
  },
  {
    id: 'm-1984-cook-spurs',
    date: '1984-12-14',
    displayDate: 'Dec 14, 1984',
    season: '1984-85',
    title: "Jeff Cook to San Antonio for Edgar Jones",
    significance: 'Notable',
    teamsInvolved: ["SAS", "CLE"],
    legs: [
      leg('SAS', ["Jeff Cook"]),
      leg('CLE', ["Edgar Jones"], ["Cash"]),
    ],
    historicalImpact:
      "A swap of backup forwards.",
    nba2kExecutionNote: "Execute on Dec 14, 1984.",
  },
  {
    id: 'm-1984-iavaroni-spurs',
    date: '1984-12-15',
    displayDate: 'Dec 15, 1984',
    season: '1984-85',
    title: "Marc Iavaroni to San Antonio",
    significance: 'Notable',
    teamsInvolved: ["SAS", "PHI"],
    legs: [
      leg('SAS', ["Marc Iavaroni"]),
      leg('PHI', [], ["1986 3rd Rd Pick (SAS)"]),
    ],
    historicalImpact:
      "Philadelphia moved its starting forward from 1983 to make room for rookie Charles Barkley.",
    nba2kExecutionNote: "Execute on Dec 15, 1984.",
  },
  {
    id: 'm-1984-fred-roberts-jazz',
    date: '1984-12-18',
    displayDate: 'Dec 18, 1984',
    season: '1984-85',
    title: "Fred Roberts to Utah",
    significance: 'Notable',
    teamsInvolved: ["UTA", "SAS"],
    legs: [
      leg('UTA', ["Fred Roberts"]),
      leg('SAS', [], ["1986 2nd Rd Pick (UTA)", "1988 2nd Rd Pick (UTA)"]),
    ],
    historicalImpact:
      "Utah added a forward behind Adrian Dantley.",
    nba2kExecutionNote: "Execute on Dec 18, 1984.",
  },
  {
    id: 'm-1985-paul-thompson-bucks',
    date: '1985-02-12',
    displayDate: 'Feb 12, 1985',
    season: '1984-85',
    title: "Paul Thompson to Milwaukee",
    significance: 'Notable',
    teamsInvolved: ["MIL", "CLE"],
    legs: [
      leg('MIL', ["Paul Thompson"]),
      leg('CLE', [], ["1985 2nd Rd Pick (MIL) — became Hot Rod Williams", "1987 2nd Rd Pick (MIL)"]),
    ],
    historicalImpact:
      "Cleveland’s return was the pick that became John “Hot Rod” Williams.",
    nba2kExecutionNote: "Execute on Feb 12, 1985.",
  },
];
