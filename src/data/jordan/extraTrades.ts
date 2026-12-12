import { HistoricalTrade } from '../../types/nba';

/**
 * Generated to complete the Jordan Era with the moves the original cards left out (Basketball-Reference
 * transaction logs and season totals). Summer moves (draft night, July–September) belong to the season that follows.
 */
export const JORDAN_EXTRA_TRADES: HistoricalTrade[] = [
  // ===== 1991–92 =====
  {
    id: 'j-1991-richmond-kings',
    date: '1991-11-01',
    displayDate: 'Nov 1, 1991',
    season: '1991-92',
    title: "Mitch Richmond to Sacramento for Billy Owens",
    significance: 'Blockbuster',
    teamsInvolved: ["SAC", "GSW"],
    legs: [
      { receivingTeamId: 'SAC', playersIn: ["mitch-richmond", "les-jepsen"], picksIn: ["1995 2nd Rd Pick (GSW)"] },
      { receivingTeamId: 'GSW', playersIn: ["billy-owens"], picksIn: [] },
    ],
    historicalImpact:
      "Golden State broke up Run TMC; Richmond became a six-time All-Star in Sacramento.",
    nba2kExecutionNote: "Execute on Nov 1, 1991.",
  },
  {
    id: 'j-1992-shaw-heat',
    date: '1992-01-10',
    displayDate: 'Jan 10, 1992',
    season: '1991-92',
    title: "Brian Shaw to Miami for Sherman Douglas",
    significance: 'Notable',
    teamsInvolved: ["MIA", "BOS"],
    legs: [
      { receivingTeamId: 'MIA', playersIn: ["brian-shaw"], picksIn: [] },
      { receivingTeamId: 'BOS', playersIn: ["sherman-douglas"], picksIn: [] },
    ],
    historicalImpact:
      "Swap of point guards.",
    nba2kExecutionNote: "Execute on Jan 10, 1992.",
  },
  // ===== 1992–93 =====
  {
    id: 'j-1992-polynice-pistons',
    date: '1992-06-24',
    displayDate: 'Jun 24, 1992',
    season: '1992-93',
    title: "Olden Polynice to Detroit",
    significance: 'Notable',
    teamsInvolved: ["DET", "LAC"],
    legs: [
      { receivingTeamId: 'DET', playersIn: ["olden-polynice"], picksIn: ["1996 2nd Rd Pick (LAC)", "1997 2nd Rd Pick (LAC)"] },
      { receivingTeamId: 'LAC', playersIn: ["william-bedford"], picksIn: ["Don MacLean (draft rights)"] },
    ],
    historicalImpact:
      "Detroit added a rebounding center.",
    nba2kExecutionNote: "Execute on Jun 24, 1992.",
  },
  {
    id: 'j-1992-scott-brooks-rockets',
    date: '1992-09-25',
    displayDate: 'Sep 25, 1992',
    season: '1992-93',
    title: "Scott Brooks to Houston",
    significance: 'Notable',
    teamsInvolved: ["HOU", "MIN"],
    legs: [
      { receivingTeamId: 'HOU', playersIn: ["scott-brooks"], picksIn: [] },
      { receivingTeamId: 'MIN', playersIn: [], picksIn: ["1995 2nd Rd Pick (HOU) → Jerome Allen"] },
    ],
    historicalImpact:
      "A backup point guard for the future champions.",
    nba2kExecutionNote: "Execute on Sep 25, 1992.",
  },
  {
    id: 'j-1992-murray-blazers',
    date: '1992-07-01',
    displayDate: 'Jul 1, 1992',
    season: '1992-93',
    title: "Tracy Murray to Portland for Alaa Abdelnaby",
    significance: 'Notable',
    teamsInvolved: ["POR", "MIL"],
    legs: [
      { receivingTeamId: 'POR', playersIn: ["tracy-murray"], picksIn: [] },
      { receivingTeamId: 'MIL', playersIn: ["alaa-abdelnaby"], picksIn: [] },
    ],
    historicalImpact:
      "Portland added the rookie shooter Milwaukee had just acquired.",
    nba2kExecutionNote: "Execute on Jul 1, 1992.",
  },
  {
    id: 'j-1992-ellis-spurs',
    date: '1992-07-01',
    displayDate: 'Jul 1, 1992',
    season: '1992-93',
    title: "Dale Ellis to San Antonio",
    significance: 'Notable',
    teamsInvolved: ["SAS", "MIL"],
    legs: [
      { receivingTeamId: 'SAS', playersIn: ["dale-ellis"], picksIn: [] },
      { receivingTeamId: 'MIL', playersIn: [], picksIn: ["Tracy Murray (draft rights)"] },
    ],
    historicalImpact:
      "A proven three-point shooter for David Robinson’s Spurs.",
    nba2kExecutionNote: "Execute on Jul 1, 1992.",
  },
  {
    id: 'j-1992-conner-magic',
    date: '1992-08-04',
    displayDate: 'Aug 4, 1992',
    season: '1992-93',
    title: "Lester Conner to Orlando",
    significance: 'Notable',
    teamsInvolved: ["ORL", "MIL"],
    legs: [
      { receivingTeamId: 'ORL', playersIn: [], picksIn: ["Lester Conner (waived before the season)"] },
      { receivingTeamId: 'MIL', playersIn: ["sam-vincent"], picksIn: ["1994 2nd Rd Pick (ORL)"] },
    ],
    historicalImpact:
      "Swap of veteran point guards.",
    nba2kExecutionNote: "Execute on Aug 4, 1992.",
  },
  {
    id: 'j-1992-campbell-knicks',
    date: '1992-09-13',
    displayDate: 'Sep 13, 1992',
    season: '1992-93',
    title: "Tony Campbell to New York",
    significance: 'Notable',
    teamsInvolved: ["NYK", "MIN"],
    legs: [
      { receivingTeamId: 'NYK', playersIn: ["tony-campbell"], picksIn: [] },
      { receivingTeamId: 'MIN', playersIn: [], picksIn: ["1996 2nd Rd Pick (NYK)"] },
    ],
    historicalImpact:
      "A bench scorer for Pat Riley’s Knicks.",
    nba2kExecutionNote: "Execute on Sep 13, 1992.",
  },
  {
    id: 'j-1992-mccray-bulls',
    date: '1992-09-18',
    displayDate: 'Sep 18, 1992',
    season: '1992-93',
    title: "Rodney McCray to Chicago",
    significance: 'Notable',
    teamsInvolved: ["CHI", "GSW", "DAL"],
    legs: [
      { receivingTeamId: 'CHI', playersIn: ["rodney-mccray"], picksIn: [] },
      { receivingTeamId: 'GSW', playersIn: ["byron-houston"], picksIn: [] },
      { receivingTeamId: 'DAL', playersIn: [], picksIn: ["1994 1st Rd Pick (GSW)", "1996 2nd Rd Pick (CHI)"] },
    ],
    historicalImpact:
      "Three-team deal: a veteran forward for the two-time champions.",
    nba2kExecutionNote: "Execute on Sep 18, 1992.",
  },
  {
    id: 'j-1992-maclean-bullets',
    date: '1992-10-08',
    displayDate: 'Oct 8, 1992',
    season: '1992-93',
    title: "John Williams to the Clippers",
    significance: 'Notable',
    teamsInvolved: ["LAC", "WAS"],
    legs: [
      { receivingTeamId: 'LAC', playersIn: ["john-williams"], picksIn: [] },
      { receivingTeamId: 'WAS', playersIn: ["william-bedford", "don-maclean"], picksIn: [] },
    ],
    historicalImpact:
      "Washington got the rights to rookie Don MacLean.",
    nba2kExecutionNote: "Execute on Oct 8, 1992.",
  },
  {
    id: 'j-1992-jayson-williams-nets',
    date: '1992-10-08',
    displayDate: 'Oct 8, 1992',
    season: '1992-93',
    title: "Jayson Williams to New Jersey",
    significance: 'Notable',
    teamsInvolved: ["NJN", "PHI"],
    legs: [
      { receivingTeamId: 'NJN', playersIn: ["jayson-williams"], picksIn: [] },
      { receivingTeamId: 'PHI', playersIn: [], picksIn: ["1994 2nd Rd Pick (NJN)", "1997 2nd Rd Pick (NJN)"] },
    ],
    historicalImpact:
      "New Jersey found a future All-Star rebounder.",
    nba2kExecutionNote: "Execute on Oct 8, 1992.",
  },
  {
    id: 'j-1992-pack-nuggets',
    date: '1992-10-23',
    displayDate: 'Oct 23, 1992',
    season: '1992-93',
    title: "Robert Pack to Denver",
    significance: 'Notable',
    teamsInvolved: ["DEN", "POR"],
    legs: [
      { receivingTeamId: 'DEN', playersIn: ["robert-pack"], picksIn: [] },
      { receivingTeamId: 'POR', playersIn: [], picksIn: ["1993 2nd Rd Pick (DEN)"] },
    ],
    historicalImpact:
      "A young point guard for Denver.",
    nba2kExecutionNote: "Execute on Oct 23, 1992.",
  },
  {
    id: 'j-1992-glass-pistons',
    date: '1992-11-15',
    displayDate: 'Nov 15, 1992',
    season: '1992-93',
    title: "Gerald Glass and Mark Randall to Detroit",
    significance: 'Notable',
    teamsInvolved: ["DET", "MIN"],
    legs: [
      { receivingTeamId: 'DET', playersIn: ["gerald-glass", "mark-randall"], picksIn: [] },
      { receivingTeamId: 'MIN', playersIn: ["lance-blanks", "brad-sellers"], picksIn: [] },
    ],
    historicalImpact:
      "Swap of reserves.",
    nba2kExecutionNote: "Execute on Nov 15, 1992.",
  },
  {
    id: 'j-1992-askew-sonics',
    date: '1992-11-25',
    displayDate: 'Nov 25, 1992',
    season: '1992-93',
    title: "Vincent Askew to Seattle",
    significance: 'Notable',
    teamsInvolved: ["SEA", "SAC"],
    legs: [
      { receivingTeamId: 'SEA', playersIn: ["vincent-askew"], picksIn: [] },
      { receivingTeamId: 'SAC', playersIn: [], picksIn: ["1993 2nd Rd Pick (SEA)"] },
    ],
    historicalImpact:
      "A versatile defender for George Karl’s Sonics.",
    nba2kExecutionNote: "Execute on Nov 25, 1992.",
  },
  {
    id: 'j-1992-kerr-magic',
    date: '1992-12-02',
    displayDate: 'Dec 2, 1992',
    season: '1992-93',
    title: "Steve Kerr to Orlando",
    significance: 'Notable',
    teamsInvolved: ["ORL", "CLE"],
    legs: [
      { receivingTeamId: 'ORL', playersIn: ["steve-kerr"], picksIn: [] },
      { receivingTeamId: 'CLE', playersIn: [], picksIn: ["1996 2nd Rd Pick (ORL)"] },
    ],
    historicalImpact:
      "A shooter for Shaquille O’Neal’s rookie season.",
    nba2kExecutionNote: "Execute on Dec 2, 1992.",
  },
  {
    id: 'j-1992-abdelnaby-celtics',
    date: '1992-12-04',
    displayDate: 'Dec 4, 1992',
    season: '1992-93',
    title: "Alaa Abdelnaby to Boston",
    significance: 'Notable',
    teamsInvolved: ["BOS", "MIL"],
    legs: [
      { receivingTeamId: 'BOS', playersIn: ["alaa-abdelnaby"], picksIn: [] },
      { receivingTeamId: 'MIL', playersIn: ["jon-barry"], picksIn: ["1995 2nd Rd Pick (BOS)"] },
    ],
    historicalImpact:
      "Boston added a young big man.",
    nba2kExecutionNote: "Execute on Dec 4, 1992.",
  },
  {
    id: 'j-1992-reid-spurs',
    date: '1992-12-09',
    displayDate: 'Dec 9, 1992',
    season: '1992-93',
    title: "J.R. Reid to San Antonio",
    significance: 'Notable',
    teamsInvolved: ["SAS", "CHA"],
    legs: [
      { receivingTeamId: 'SAS', playersIn: ["jr-reid"], picksIn: [] },
      { receivingTeamId: 'CHA', playersIn: ["sidney-green"], picksIn: ["1993 1st Rd Pick (SAS)", "1996 2nd Rd Pick (SAS)"] },
    ],
    historicalImpact:
      "A starting power forward for San Antonio.",
    nba2kExecutionNote: "Execute on Dec 9, 1992.",
  },
  {
    id: 'j-1993-nealy-bulls',
    date: '1993-02-25',
    displayDate: 'Feb 25, 1993',
    season: '1992-93',
    title: "Ed Nealy to Chicago",
    significance: 'Notable',
    teamsInvolved: ["CHI", "GSW"],
    legs: [
      { receivingTeamId: 'CHI', playersIn: ["ed-nealy"], picksIn: [] },
      { receivingTeamId: 'GSW', playersIn: [], picksIn: ["2001 2nd Rd Pick (CHI, conditional)"] },
    ],
    historicalImpact:
      "Depth for the three-peat run.",
    nba2kExecutionNote: "Execute on Feb 25, 1993.",
  },
  {
    id: 'j-1993-woolridge-bucks',
    date: '1993-02-25',
    displayDate: 'Feb 25, 1993',
    season: '1992-93',
    title: "Orlando Woolridge to Milwaukee for Alvin Robertson",
    significance: 'Notable',
    teamsInvolved: ["MIL", "DET"],
    legs: [
      { receivingTeamId: 'MIL', playersIn: ["orlando-woolridge"], picksIn: [] },
      { receivingTeamId: 'DET', playersIn: ["alvin-robertson"], picksIn: [] },
    ],
    historicalImpact:
      "Swap of veterans.",
    nba2kExecutionNote: "Execute on Feb 25, 1993.",
  },
  // ===== 1993–94 =====
  {
    id: 'j-1993-benjamin-nets',
    date: '1993-06-21',
    displayDate: 'Jun 21, 1993',
    season: '1993-94',
    title: "Benoit Benjamin to New Jersey for Sam Bowie",
    significance: 'Notable',
    teamsInvolved: ["NJN", "LAL"],
    legs: [
      { receivingTeamId: 'NJN', playersIn: ["benoit-benjamin"], picksIn: [] },
      { receivingTeamId: 'LAL', playersIn: ["sam-bowie"], picksIn: ["1998 2nd Rd Pick (NJN)"] },
    ],
    historicalImpact:
      "Swap of centers.",
    nba2kExecutionNote: "Execute on Jun 21, 1993.",
  },
  {
    id: 'j-1993-duckworth-bullets',
    date: '1993-06-24',
    displayDate: 'Jun 24, 1993',
    season: '1993-94',
    title: "Kevin Duckworth to Washington for Harvey Grant",
    significance: 'Notable',
    teamsInvolved: ["WAS", "POR"],
    legs: [
      { receivingTeamId: 'WAS', playersIn: ["kevin-duckworth"], picksIn: [] },
      { receivingTeamId: 'POR', playersIn: ["harvey-grant"], picksIn: [] },
    ],
    historicalImpact:
      "Portland added Horace Grant’s twin brother.",
    nba2kExecutionNote: "Execute on Jun 24, 1993.",
  },
  {
    id: 'j-1993-spencer-jazz',
    date: '1993-06-30',
    displayDate: 'Jun 30, 1993',
    season: '1993-94',
    title: "Felton Spencer to Utah",
    significance: 'Notable',
    teamsInvolved: ["UTA", "MIN"],
    legs: [
      { receivingTeamId: 'UTA', playersIn: ["felton-spencer"], picksIn: [] },
      { receivingTeamId: 'MIN', playersIn: ["mike-brown"], picksIn: [] },
    ],
    historicalImpact:
      "A starting center for Utah.",
    nba2kExecutionNote: "Execute on Jun 30, 1993.",
  },
  {
    id: 'j-1993-popeye-jones-mavs',
    date: '1993-06-30',
    displayDate: 'Jun 30, 1993',
    season: '1993-94',
    title: "Popeye Jones to Dallas",
    significance: 'Notable',
    teamsInvolved: ["DAL", "HOU"],
    legs: [
      { receivingTeamId: 'DAL', playersIn: [], picksIn: ["Popeye Jones (draft rights)"] },
      { receivingTeamId: 'HOU', playersIn: [], picksIn: ["Eric Riley (draft rights)"] },
    ],
    historicalImpact:
      "Draft-night swap of rookies.",
    nba2kExecutionNote: "Execute on Jun 30, 1993.",
  },
  {
    id: 'j-1993-mee-nuggets',
    date: '1993-06-30',
    displayDate: 'Jun 30, 1993',
    season: '1993-94',
    title: "Darnell Mee to Denver",
    significance: 'Notable',
    teamsInvolved: ["DEN", "GSW"],
    legs: [
      { receivingTeamId: 'DEN', playersIn: [], picksIn: ["Darnell Mee (draft rights)"] },
      { receivingTeamId: 'GSW', playersIn: [], picksIn: ["Josh Grant (draft rights)", "1994 2nd Rd Pick (DEN)"] },
    ],
    historicalImpact:
      "Draft-night swap of rookies.",
    nba2kExecutionNote: "Execute on Jun 30, 1993.",
  },
  {
    id: 'j-1993-elie-rockets',
    date: '1993-08-02',
    displayDate: 'Aug 2, 1993',
    season: '1993-94',
    title: "Mario Elie to Houston",
    significance: 'Notable',
    teamsInvolved: ["HOU", "POR"],
    legs: [
      { receivingTeamId: 'HOU', playersIn: ["mario-elie"], picksIn: [] },
      { receivingTeamId: 'POR', playersIn: [], picksIn: ["1995 2nd Rd Pick (HOU)"] },
    ],
    historicalImpact:
      "Houston added the wing who hit the Kiss of Death three in 1995.",
    nba2kExecutionNote: "Execute on Aug 2, 1993.",
  },
  {
    id: 'j-1993-brian-williams-nuggets',
    date: '1993-08-19',
    displayDate: 'Aug 19, 1993',
    season: '1993-94',
    title: "Brian Williams to Denver",
    significance: 'Notable',
    teamsInvolved: ["DEN", "ORL"],
    legs: [
      { receivingTeamId: 'DEN', playersIn: ["bison-dele"], picksIn: [] },
      { receivingTeamId: 'ORL', playersIn: ["anthony-cook", "todd-lichti"], picksIn: ["1994 2nd Rd Pick (DEN)"] },
    ],
    historicalImpact:
      "Denver added a young center (later known as Bison Dele).",
    nba2kExecutionNote: "Execute on Aug 19, 1993.",
  },
  {
    id: 'j-1993-sean-green-sixers',
    date: '1993-10-11',
    displayDate: 'Oct 11, 1993',
    season: '1993-94',
    title: "Sean Green to Philadelphia",
    significance: 'Notable',
    teamsInvolved: ["PHI", "IND"],
    legs: [
      { receivingTeamId: 'PHI', playersIn: ["sean-green"], picksIn: [] },
      { receivingTeamId: 'IND', playersIn: [], picksIn: ["1994 2nd Rd Pick (PHI)"] },
    ],
    historicalImpact:
      "A scoring guard for Philadelphia.",
    nba2kExecutionNote: "Execute on Oct 11, 1993.",
  },
  {
    id: 'j-1993-hawkins-hornets',
    date: '1993-09-03',
    displayDate: 'Sep 3, 1993',
    season: '1993-94',
    title: "Hersey Hawkins to Charlotte",
    significance: 'Major',
    teamsInvolved: ["CHA", "PHI"],
    legs: [
      { receivingTeamId: 'CHA', playersIn: ["hersey-hawkins"], picksIn: [] },
      { receivingTeamId: 'PHI', playersIn: ["dana-barros", "greg-graham"], picksIn: ["Sidney Green (did not play again)", "1994 1st Rd Pick (SEA) → Sharone Wright"] },
    ],
    historicalImpact:
      "Charlotte added a sharpshooter next to Larry Johnson and Alonzo Mourning.",
    nba2kExecutionNote: "Execute on Sep 3, 1993.",
  },
  {
    id: 'j-1993-english-bulls',
    date: '1993-11-04',
    displayDate: 'Nov 4, 1993',
    season: '1993-94',
    title: "Jo Jo English to Chicago",
    significance: 'Notable',
    teamsInvolved: ["CHI", "MIN"],
    legs: [
      { receivingTeamId: 'CHI', playersIn: ["jo-jo-english"], picksIn: [] },
      { receivingTeamId: 'MIN', playersIn: [], picksIn: ["Future 2nd Rd Pick (CHI, conditional)"] },
    ],
    historicalImpact:
      "A backup guard for Chicago.",
    nba2kExecutionNote: "Execute on Nov 4, 1993.",
  },
  {
    id: 'j-1993-knight-spurs',
    date: '1993-11-08',
    displayDate: 'Nov 8, 1993',
    season: '1993-94',
    title: "Negele Knight to San Antonio",
    significance: 'Notable',
    teamsInvolved: ["SAS", "PHX"],
    legs: [
      { receivingTeamId: 'SAS', playersIn: ["negele-knight"], picksIn: [] },
      { receivingTeamId: 'PHX', playersIn: [], picksIn: ["1994 2nd Rd Pick (SAS)"] },
    ],
    historicalImpact:
      "A backup point guard for San Antonio.",
    nba2kExecutionNote: "Execute on Nov 8, 1993.",
  },
  {
    id: 'j-1993-macon-pistons',
    date: '1993-11-19',
    displayDate: 'Nov 19, 1993',
    season: '1993-94',
    title: "Mark Macon and Marcus Liberty to Detroit",
    significance: 'Notable',
    teamsInvolved: ["DET", "DEN"],
    legs: [
      { receivingTeamId: 'DET', playersIn: ["mark-macon", "marcus-liberty"], picksIn: [] },
      { receivingTeamId: 'DEN', playersIn: ["alvin-robertson"], picksIn: ["1995 2nd Rd Pick (DET, conditional)"] },
    ],
    historicalImpact:
      "Swap of guards.",
    nba2kExecutionNote: "Execute on Nov 19, 1993.",
  },
  {
    id: 'j-1993-newman-nets',
    date: '1993-12-10',
    displayDate: 'Dec 10, 1993',
    season: '1993-94',
    title: "Johnny Newman to New Jersey",
    significance: 'Notable',
    teamsInvolved: ["NJN", "CHA"],
    legs: [
      { receivingTeamId: 'NJN', playersIn: ["johnny-newman"], picksIn: [] },
      { receivingTeamId: 'CHA', playersIn: ["rumeal-robinson"], picksIn: [] },
    ],
    historicalImpact:
      "A scoring wing for the Nets.",
    nba2kExecutionNote: "Execute on Dec 10, 1993.",
  },
  {
    id: 'j-1994-harper-knicks',
    date: '1994-01-06',
    displayDate: 'Jan 6, 1994',
    season: '1993-94',
    title: "Derek Harper to New York",
    significance: 'Major',
    teamsInvolved: ["NYK", "DAL"],
    legs: [
      { receivingTeamId: 'NYK', playersIn: ["derek-harper"], picksIn: [] },
      { receivingTeamId: 'DAL', playersIn: ["tony-campbell"], picksIn: ["1997 1st Rd Pick (NYK)"] },
    ],
    historicalImpact:
      "The veteran point guard New York needed for its 1994 Finals run.",
    nba2kExecutionNote: "Execute on Jan 6, 1994.",
  },
  {
    id: 'j-1994-avent-magic',
    date: '1994-01-15',
    displayDate: 'Jan 15, 1994',
    season: '1993-94',
    title: "Anthony Avent to Orlando",
    significance: 'Notable',
    teamsInvolved: ["ORL", "MIL"],
    legs: [
      { receivingTeamId: 'ORL', playersIn: ["anthony-avent"], picksIn: [] },
      { receivingTeamId: 'MIL', playersIn: ["anthony-cook"], picksIn: ["1994 1st Rd Pick (ORL) → Eric Mobley", "1995 2nd Rd Pick (ORL)"] },
    ],
    historicalImpact:
      "A backup big man for Orlando.",
    nba2kExecutionNote: "Execute on Jan 15, 1994.",
  },
  {
    id: 'j-1994-gminski-bucks',
    date: '1994-02-24',
    displayDate: 'Feb 24, 1994',
    season: '1993-94',
    title: "Mike Gminski to Milwaukee for Frank Brickowski",
    significance: 'Notable',
    teamsInvolved: ["MIL", "CHA"],
    legs: [
      { receivingTeamId: 'MIL', playersIn: ["mike-gminski"], picksIn: ["1997 1st Rd Pick (CHA)"] },
      { receivingTeamId: 'CHA', playersIn: ["frank-brickowski"], picksIn: [] },
    ],
    historicalImpact:
      "Charlotte added a veteran forward.",
    nba2kExecutionNote: "Execute on Feb 24, 1994.",
  },
  {
    id: 'j-1994-schayes-lakers',
    date: '1994-02-24',
    displayDate: 'Feb 24, 1994',
    season: '1993-94',
    title: "Danny Schayes to the Lakers",
    significance: 'Notable',
    teamsInvolved: ["LAL", "MIL"],
    legs: [
      { receivingTeamId: 'LAL', playersIn: ["danny-schayes"], picksIn: [] },
      { receivingTeamId: 'MIL', playersIn: [], picksIn: ["Cash"] },
    ],
    historicalImpact:
      "A veteran center for the Lakers.",
    nba2kExecutionNote: "Execute on Feb 24, 1994.",
  },
];
