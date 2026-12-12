import { HistoricalTrade } from '../types/nba';

export const HISTORICAL_TRADES: HistoricalTrade[] = [
  // =========================================================================
  // 1991–92 SEASON (NBA 2K Jordan Era Start)
  // =========================================================================
  {
    id: 'trade-1991-hopson-sac',
    date: '1991-11-04',
    displayDate: 'Nov 4, 1991',
    season: '1991-92',
    title: 'Dennis Hopson to Sacramento Kings for Bob Hansen',
    significance: 'Notable',
    teamsInvolved: ['CHI', 'SAC'],
    legs: [
      {
        receivingTeamId: 'SAC',
        playersIn: ['dennis-hopson'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHI',
        playersIn: ['bob-hansen'],
        picksIn: ['1992 2nd Rd Pick (SAC — Corey Williams)'],
      },
    ],
    historicalImpact:
      'Chicago added veteran shooting guard Bob Hansen off the bench for their 1992 repeat run while sending Hopson to Sacramento for expanded minutes.',
    nba2kExecutionNote:
      'Execute on Nov 4, 1991 early in Year 1 of your 2K Jordan Era save.',
  },
  {
    id: 'trade-1991-bailey-min',
    date: '1991-11-25',
    displayDate: 'Nov 25, 1991',
    season: '1991-92',
    title: 'Thurl Bailey to Timberwolves for Tyrone Corbin',
    significance: 'Major',
    teamsInvolved: ['MIN', 'UTA'],
    legs: [
      {
        receivingTeamId: 'MIN',
        playersIn: ['thurl-bailey'],
        picksIn: ['1992 2nd Rd Pick (UTA — Tim Burroughs)'],
      },
      {
        receivingTeamId: 'UTA',
        playersIn: ['tyrone-corbin'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Utah landed gritty two-way forward Tyrone Corbin to bolster their 1992 Western Conference Finals push while Minnesota acquired veteran scorer Thurl Bailey.',
    nba2kExecutionNote:
      'Execute on Nov 25, 1991 during Year 1 regular season. Enable Trade Override if needed to include the 1992 2nd-round pick.',
  },
  {
    id: 'trade-1992-chapman-was',
    date: '1992-02-19',
    displayDate: 'Feb 19, 1992',
    season: '1991-92',
    title: 'Rex Chapman to Washington Bullets for Tom Hammonds',
    significance: 'Notable',
    teamsInvolved: ['WAS', 'CHA'],
    legs: [
      {
        receivingTeamId: 'WAS',
        playersIn: ['rex-chapman'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['tom-hammonds'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Gave Washington an athletic perimeter scorer alongside Michael Adams and Harvey Grant while Charlotte cleared guard minutes for Kendall Gill and Dell Curry.',
    nba2kExecutionNote:
      'Execute right before the Feb 20, 1992 Trade Deadline in Year 1 of your 2K Jordan Era save.',
  },
  {
    id: 'trade-1992-donaldson-nyk',
    date: '1992-02-20',
    displayDate: 'Feb 20, 1992',
    season: '1991-92',
    title: 'James Donaldson to New York Knicks for Brian Quinnett',
    significance: 'Notable',
    teamsInvolved: ['NYK', 'DAL'],
    legs: [
      {
        receivingTeamId: 'NYK',
        playersIn: ['james-donaldson'],
        picksIn: [],
      },
      {
        receivingTeamId: 'DAL',
        playersIn: ['brian-quinnett'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Added 7-foot-2 backup center depth behind Patrick Ewing for Pat Riley’s physical Knicks playoff push.',
    nba2kExecutionNote:
      'Execute on Feb 20, 1992 (Trade Deadline Day) in Year 1.',
  },

  // =========================================================================
  // 1992 OFFSEASON (Bridge from 1991-92 2K Start to 1992-93 Season)
  // =========================================================================
  {
    id: 'trade-1992-barkley-phx',
    date: '1992-06-17',
    displayDate: 'Jun 17, 1992',
    season: '1992-93',
    title: 'Charles Barkley to Phoenix Suns',
    significance: 'Blockbuster',
    teamsInvolved: ['PHX', 'PHI'],
    legs: [
      {
        receivingTeamId: 'PHX',
        playersIn: ['charles-barkley'],
        picksIn: [],
      },
      {
        receivingTeamId: 'PHI',
        playersIn: ['jeff-hornacek', 'tim-perry', 'andrew-lang'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Vaulted Phoenix to a 62-win season, the 1993 NBA MVP for Barkley, and an NBA Finals showdown with Michael Jordan’s Bulls.',
    nba2kExecutionNote:
      'Execute on June 17, 1992 in the 1992 Offseason after Year 1 Finals. Enable Trade Override so Phoenix can send Hornacek, Perry, and Lang to Philly for Barkley.',
  },
  {
    id: 'trade-1992-edwards-mil',
    date: '1992-06-24',
    displayDate: 'Jun 24, 1992',
    season: '1992-93',
    title: 'Blue Edwards & Eric Murdock to Milwaukee for Jay Humphries',
    significance: 'Notable',
    teamsInvolved: ['MIL', 'UTA'],
    legs: [
      {
        receivingTeamId: 'MIL',
        playersIn: ['blue-edwards', 'eric-murdock'],
        picksIn: ['1992 1st Rd Pick (UTA — Lee Mayberry)'],
      },
      {
        receivingTeamId: 'UTA',
        playersIn: ['jay-humphries', 'larry-krystkowiak'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Gave Milwaukee young athletic wings while Utah added veteran playmaking depth behind John Stockton.',
    nba2kExecutionNote:
      'Execute on 1992 NBA Draft Night.',
  },
  {
    id: 'trade-1992-blackman-nyk',
    date: '1992-06-24',
    displayDate: 'Jun 24, 1992',
    season: '1992-93',
    title: 'Rolando Blackman to New York Knicks',
    significance: 'Notable',
    teamsInvolved: ['NYK', 'DAL'],
    legs: [
      {
        receivingTeamId: 'NYK',
        playersIn: ['rolando-blackman'],
        picksIn: [],
      },
      {
        receivingTeamId: 'DAL',
        playersIn: [],
        picksIn: ['1995 1st Rd Pick (NYK)'],
      },
    ],
    historicalImpact:
      'Added veteran All-Star perimeter shooting to Pat Riley’s Knicks as Dallas shifted toward a youth rebuild.',
    nba2kExecutionNote:
      'Execute in June 1992 offseason.',
  },
  {
    id: 'trade-1992-salley-mia',
    date: '1992-09-08',
    displayDate: 'Sep 8, 1992',
    season: '1992-93',
    title: 'John Salley to Miami Heat',
    significance: 'Notable',
    teamsInvolved: ['MIA', 'DET'],
    legs: [
      {
        receivingTeamId: 'MIA',
        playersIn: ['john-salley'],
        picksIn: [],
      },
      {
        receivingTeamId: 'DET',
        playersIn: ['isaiah-morris'],
        picksIn: ['1993 1st Rd Pick (MIA)'],
      },
    ],
    historicalImpact:
      'Miami added championship defensive experience alongside Rony Seikaly while Detroit acquired a future first-rounder.',
    nba2kExecutionNote:
      'Execute in September 1992.',
  },
  {
    id: 'trade-1992-person-min',
    date: '1992-09-08',
    displayDate: 'Sep 8, 1992',
    season: '1992-93',
    title: 'Chuck Person & Micheal Williams to Timberwolves',
    significance: 'Notable',
    teamsInvolved: ['MIN', 'IND'],
    legs: [
      {
        receivingTeamId: 'MIN',
        playersIn: ['chuck-person', 'micheal-williams'],
        picksIn: [],
      },
      {
        receivingTeamId: 'IND',
        playersIn: ['pooh-richardson', 'sam-mitchell'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Indiana reshuffled its wing/backcourt rotation around Reggie Miller and Detlef Schrempf while Minnesota added veteran perimeter scoring.',
    nba2kExecutionNote:
      'Execute in September 1992 prior to 1992-93 training camp.',
  },
  {
    id: 'trade-1992-jackson-rivers-3team',
    date: '1992-09-22',
    displayDate: 'Sep 22, 1992',
    season: '1992-93',
    title: 'Mark Jackson / Doc Rivers / Stanley Roberts 3-Team Deal',
    significance: 'Major',
    teamsInvolved: ['NYK', 'LAC', 'ORL'],
    legs: [
      {
        receivingTeamId: 'NYK',
        playersIn: ['doc-rivers', 'charles-smith', 'bo-kimble'],
        picksIn: [],
      },
      {
        receivingTeamId: 'LAC',
        playersIn: ['mark-jackson', 'stanley-roberts'],
        picksIn: [],
      },
      {
        receivingTeamId: 'ORL',
        playersIn: [],
        picksIn: ['1993 1st Rd Pick (NYK)', '1994 1st Rd Pick (LAC)'],
      },
    ],
    historicalImpact:
      'New York bolstered its rugged frontcourt alongside Patrick Ewing while the Clippers acquired an All-Star floor general in Mark Jackson.',
    nba2kExecutionNote:
      'Enable 3-Team Trade + Trade Override in September 1992.',
  },
  {
    id: 'trade-1992-blaylock-atl',
    date: '1992-11-03',
    displayDate: 'Nov 3, 1992',
    season: '1992-93',
    title: 'Mookie Blaylock to Atlanta Hawks for Rumeal Robinson',
    significance: 'Major',
    teamsInvolved: ['ATL', 'NJN'],
    legs: [
      {
        receivingTeamId: 'ATL',
        playersIn: ['mookie-blaylock'],
        picksIn: ['Roy Hinson (from NJN)'],
      },
      {
        receivingTeamId: 'NJN',
        playersIn: ['rumeal-robinson'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Gave Atlanta a perennial All-Defense point guard in Mookie Blaylock while handing New Jersey’s keys full-time to Kenny Anderson.',
    nba2kExecutionNote:
      'Execute right before 1992-93 Opening Night.',
  },

  // =========================================================================
  // 1992–93 SEASON
  // =========================================================================
  {
    id: 'trade-1993-perkins-sea',
    date: '1993-02-22',
    displayDate: 'Feb 22, 1993',
    season: '1992-93',
    title: 'Sam Perkins to Seattle SuperSonics',
    significance: 'Major',
    teamsInvolved: ['SEA', 'LAL'],
    legs: [
      {
        receivingTeamId: 'SEA',
        playersIn: ['sam-perkins'],
        picksIn: [],
      },
      {
        receivingTeamId: 'LAL',
        playersIn: ['benoit-benjamin', 'doug-christie'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Gave Shawn Kemp and Gary Payton a floor-spacing stretch big for the 1993 Western Conference Finals run and 1996 Finals team.',
    nba2kExecutionNote:
      'Execute right before the Feb 1993 Trade Deadline. Control both SEA & LAL or turn on Trade Override in MyNBA Settings.',
  },
  {
    id: 'trade-1993-reid-sas',
    date: '1993-02-24',
    displayDate: 'Feb 24, 1993',
    season: '1992-93',
    title: 'J.R. Reid to San Antonio Spurs',
    significance: 'Notable',
    teamsInvolved: ['SAS', 'CHA'],
    legs: [
      {
        receivingTeamId: 'SAS',
        playersIn: ['jr-reid'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['sidney-green'],
        picksIn: ['1993 1st Rd Pick (SAS)', '1996 2nd Rd Pick (SAS)'],
      },
    ],
    historicalImpact:
      'San Antonio added physical frontcourt depth behind David Robinson while Charlotte recouped draft capital.',
    nba2kExecutionNote:
      'Optional deadline depth deal. Include Spurs 1993 1st-round pick to match salary and draft equity.',
  },

  // =========================================================================
  // 1993–94 SEASON
  // =========================================================================
  {
    id: 'trade-1993-webber-penny',
    date: '1993-06-30',
    displayDate: 'Jun 30, 1993',
    season: '1993-94',
    title: 'Chris Webber for Penny Hardaway Draft-Night Swap',
    significance: 'Blockbuster',
    teamsInvolved: ['GSW', 'ORL'],
    legs: [
      {
        receivingTeamId: 'GSW',
        playersIn: ['chris-webber'],
        picksIn: [],
      },
      {
        receivingTeamId: 'ORL',
        playersIn: ['penny-hardaway'],
        picksIn: ['1996 1st Rd Pick (GSW)', '1998 1st Rd Pick (GSW)', '2000 1st Rd Pick (GSW)'],
      },
    ],
    historicalImpact:
      'Paired Penny Hardaway with Shaquille O’Neal in Orlando to form an East powerhouse while Golden State landed Rookie of the Year Chris Webber.',
    nba2kExecutionNote:
      'Execute immediately after the 1993 NBA Draft once ORL selects Webber (#1) and GSW selects Hardaway (#3). If CPU drafted differently, manually trade for the corresponding picks or players.',
  },
  {
    id: 'trade-1993-hill-cle',
    date: '1993-07-15',
    displayDate: 'Jul 15, 1993',
    season: '1993-94',
    title: 'Tyrone Hill to Cleveland Cavaliers',
    significance: 'Notable',
    teamsInvolved: ['CLE', 'GSW'],
    legs: [
      {
        receivingTeamId: 'CLE',
        playersIn: ['tyrone-hill'],
        picksIn: [],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: [],
        picksIn: ['1994 1st Rd Pick (CLE)'],
      },
    ],
    historicalImpact:
      'Tyrone Hill became an All-Star power forward in Cleveland and later a centerpiece in the 1997 Shawn Kemp three-team trade.',
    nba2kExecutionNote:
      'Execute during the 1993 offseason so Hill is in Cleveland before the 1993-94 season tips off.',
  },
  {
    id: 'trade-1993-gill-sea',
    date: '1993-09-01',
    displayDate: 'Sep 1, 1993',
    season: '1993-94',
    title: 'Kendall Gill to Seattle for Eddie Johnson & Dana Barros',
    significance: 'Major',
    teamsInvolved: ['SEA', 'CHA'],
    legs: [
      {
        receivingTeamId: 'SEA',
        playersIn: ['kendall-gill'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['eddie-johnson', 'dana-barros'],
        picksIn: ['1994 1st Rd Pick (SEA)'],
      },
    ],
    historicalImpact:
      'Seattle added explosive perimeter athleticism while Charlotte acquired veteran shooting and a future first-rounder.',
    nba2kExecutionNote:
      'Execute in late 1993 offseason prior to training camp.',
  },
  {
    id: 'trade-1993-rodman-sas',
    date: '1993-10-01',
    displayDate: 'Oct 1, 1993',
    season: '1993-94',
    title: 'Dennis Rodman to San Antonio Spurs',
    significance: 'Blockbuster',
    teamsInvolved: ['SAS', 'DET'],
    legs: [
      {
        receivingTeamId: 'SAS',
        playersIn: ['dennis-rodman', 'isaiah-morris'],
        picksIn: ['1994 2nd Rd Pick (DET)'],
      },
      {
        receivingTeamId: 'DET',
        playersIn: ['sean-elliott', 'david-wood'],
        picksIn: ['David Wood (from SAS)'],
      },
    ],
    historicalImpact:
      'Paired the NBA’s best rebounder with David Robinson in San Antonio while Detroit began its post-Bad Boys retool.',
    nba2kExecutionNote:
      'Must-do 1993 preseason trade. Keeps Rodman on the right historical path before his 1995 trade to Chicago.',
  },
  {
    id: 'trade-1993-schrempf-sea',
    date: '1993-11-01',
    displayDate: 'Nov 1, 1993',
    season: '1993-94',
    title: 'Detlef Schrempf to Seattle SuperSonics',
    significance: 'Blockbuster',
    teamsInvolved: ['SEA', 'IND'],
    legs: [
      {
        receivingTeamId: 'SEA',
        playersIn: ['detlef-schrempf'],
        picksIn: [],
      },
      {
        receivingTeamId: 'IND',
        playersIn: ['derrick-mckey', 'gerald-paddio'],
        picksIn: ['Gerald Paddio (from SEA)'],
      },
    ],
    historicalImpact:
      'Transformed Seattle into a 63-win juggernaut by giving Payton and Kemp an All-Star stretch forward.',
    nba2kExecutionNote:
      'Execute right around Opening Night of 1993-94. Use Trade Override if CPU values Schrempf higher than McKey.',
  },
  {
    id: 'trade-1994-polynice-sac',
    date: '1994-02-20',
    displayDate: 'Feb 20, 1994',
    season: '1993-94',
    title: 'Olden Polynice to Sacramento Kings',
    significance: 'Notable',
    teamsInvolved: ['SAC', 'DET'],
    legs: [
      {
        receivingTeamId: 'SAC',
        playersIn: ['olden-polynice'],
        picksIn: [],
      },
      {
        receivingTeamId: 'DET',
        playersIn: ['pete-chilcutt'],
        picksIn: ['1994 2nd Rd Pick (SAC)'],
      },
    ],
    historicalImpact:
      'Gave Sacramento a reliable starting center alongside Mitch Richmond and Brian Grant.',
    nba2kExecutionNote:
      'Execute at the 1994 Trade Deadline.',
  },
  {
    id: 'trade-1994-longley-chi',
    date: '1994-02-23',
    displayDate: 'Feb 23, 1994',
    season: '1993-94',
    title: 'Luc Longley to Chicago Bulls for Stacey King',
    significance: 'Major',
    teamsInvolved: ['CHI', 'MIN'],
    legs: [
      {
        receivingTeamId: 'CHI',
        playersIn: ['luc-longley'],
        picksIn: [],
      },
      {
        receivingTeamId: 'MIN',
        playersIn: ['stacey-king'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Chicago acquired its starting center for the upcoming 1996–1998 second three-peat.',
    nba2kExecutionNote:
      'Essential Bulls accuracy trade at the Feb 1994 deadline.',
  },
  {
    id: 'trade-1994-wilkins-manning',
    date: '1994-02-24',
    displayDate: 'Feb 24, 1994',
    season: '1993-94',
    title: 'Dominique Wilkins & Danny Manning Deadline Swap',
    significance: 'Blockbuster',
    teamsInvolved: ['LAC', 'ATL'],
    legs: [
      {
        receivingTeamId: 'LAC',
        playersIn: ['dominique-wilkins'],
        picksIn: ['1994 1st Rd Pick (ATL)'],
      },
      {
        receivingTeamId: 'ATL',
        playersIn: ['danny-manning'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'One of the wildest deadline trades ever—#1 seed Atlanta dealt franchise icon Wilkins for All-Star Danny Manning.',
    nba2kExecutionNote:
      'Execute on Feb 24, 1994. Note that both became free agents in summer 1994 (Wilkins signed with BOS, Manning with PHX).',
  },
  {
    id: 'trade-1994-hornacek-uta',
    date: '1994-02-24',
    displayDate: 'Feb 24, 1994',
    season: '1993-94',
    title: 'Jeff Hornacek to Utah Jazz for Jeff Malone',
    significance: 'Blockbuster',
    teamsInvolved: ['UTA', 'PHI'],
    legs: [
      {
        receivingTeamId: 'UTA',
        playersIn: ['jeff-hornacek', 'sean-green'],
        picksIn: ['Sean Green (from PHI)'],
      },
      {
        receivingTeamId: 'PHI',
        playersIn: ['jeff-malone'],
        picksIn: ['1994 1st Rd Pick (UTA)'],
      },
    ],
    historicalImpact:
      'Locked in Utah’s Hall of Fame perimeter trio (Stockton, Hornacek, Malone) that reached back-to-back NBA Finals.',
    nba2kExecutionNote:
      'Must-do deadline trade for Western Conference historical realism.',
  },

  // =========================================================================
  // 1994–95 SEASON
  // =========================================================================
  {
    id: 'trade-1994-skiles-was',
    date: '1994-06-29',
    displayDate: 'Jun 29, 1994',
    season: '1994-95',
    title: 'Scott Skiles Salary Dump to Washington',
    significance: 'Notable',
    teamsInvolved: ['WAS', 'ORL'],
    legs: [
      {
        receivingTeamId: 'WAS',
        playersIn: ['scott-skiles'],
        picksIn: ['1996 1st Rd Pick (ORL)'],
      },
      {
        receivingTeamId: 'ORL',
        playersIn: [],
        picksIn: ['1996 2nd Rd Pick (WAS)'],
      },
    ],
    historicalImpact:
      'Cleared the cap space Orlando used to sign Horace Grant away from Chicago in July 1994.',
    nba2kExecutionNote:
      'Execute before 1994 Free Agency opens so Orlando has cap space to pursue Horace Grant.',
  },
  {
    id: 'trade-1994-jackson-ind',
    date: '1994-06-30',
    displayDate: 'Jun 30, 1994',
    season: '1994-95',
    title: 'Mark Jackson to Indiana Pacers',
    significance: 'Major',
    teamsInvolved: ['IND', 'LAC'],
    legs: [
      {
        receivingTeamId: 'IND',
        playersIn: ['mark-jackson'],
        picksIn: ['Greg Minor (from LAC)'],
      },
      {
        receivingTeamId: 'LAC',
        playersIn: ['pooh-richardson', 'malik-sealy', 'eric-piatkowski'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Gave Reggie Miller and the Pacers their veteran floor general for their Eastern Conference Finals battles against NYK and ORL.',
    nba2kExecutionNote:
      'Execute right after the 1994 Draft (LAC receives draft rights to #15 Eric Piatkowski).',
  },
  {
    id: 'trade-1994-seikaly-gsw',
    date: '1994-11-02',
    displayDate: 'Nov 2, 1994',
    season: '1994-95',
    title: 'Rony Seikaly to Golden State for Billy Owens',
    significance: 'Major',
    teamsInvolved: ['GSW', 'MIA'],
    legs: [
      {
        receivingTeamId: 'GSW',
        playersIn: ['rony-seikaly'],
        picksIn: [],
      },
      {
        receivingTeamId: 'MIA',
        playersIn: ['billy-owens'],
        picksIn: ['Sasha Danilovic rights (from GSW)'],
      },
    ],
    historicalImpact:
      'Golden State landed a true starting center while Miami acquired a versatile wing.',
    nba2kExecutionNote:
      'Execute right around 1994-95 Opening Night.',
  },
  {
    id: 'trade-1994-willis-smith',
    date: '1994-11-07',
    displayDate: 'Nov 7, 1994',
    season: '1994-95',
    title: 'Steve Smith & Grant Long to Hawks for Kevin Willis',
    significance: 'Major',
    teamsInvolved: ['ATL', 'MIA'],
    legs: [
      {
        receivingTeamId: 'ATL',
        playersIn: ['steve-smith', 'grant-long'],
        picksIn: ['1996 2nd Rd Pick (MIA)'],
      },
      {
        receivingTeamId: 'MIA',
        playersIn: ['kevin-willis'],
        picksIn: ['1996 1st Rd Pick (ATL)'],
      },
    ],
    historicalImpact:
      'Made Steve Smith Atlanta’s new perimeter star post-Wilkins while Miami flipped Willis later for Tim Hardaway.',
    nba2kExecutionNote:
      'Execute in early Nov 1994. Essential chain reaction leading to the 1996 Miami Heat rebuild.',
  },
  {
    id: 'trade-1994-webber-was',
    date: '1994-11-17',
    displayDate: 'Nov 17, 1994',
    season: '1994-95',
    title: 'Chris Webber to Washington for Tom Gugliotta',
    significance: 'Blockbuster',
    teamsInvolved: ['WAS', 'GSW'],
    legs: [
      {
        receivingTeamId: 'WAS',
        playersIn: ['chris-webber'],
        picksIn: [],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: ['tom-gugliotta'],
        picksIn: ['1996 1st Rd Pick (WAS)', '1998 1st Rd Pick (WAS)', '2000 1st Rd Pick (WAS)'],
      },
    ],
    historicalImpact:
      'Reunited Fab Five teammates Chris Webber and Juwan Howard in Washington after Webber’s clash with Don Nelson.',
    nba2kExecutionNote:
      'Execute mid-November 1994. Needs Trade Override due to Webber’s massive rookie-star value.',
  },
  {
    id: 'trade-1995-drexler-hou',
    date: '1995-02-14',
    displayDate: 'Feb 14, 1995',
    season: '1994-95',
    title: 'Clyde Drexler to Houston Rockets for Otis Thorpe',
    significance: 'Blockbuster',
    teamsInvolved: ['HOU', 'POR'],
    legs: [
      {
        receivingTeamId: 'HOU',
        playersIn: ['clyde-drexler', 'tracy-murray'],
        picksIn: [],
      },
      {
        receivingTeamId: 'POR',
        playersIn: ['otis-thorpe'],
        picksIn: ['1995 1st Rd Pick (HOU)', 'Marcelo Nicola rights'],
      },
    ],
    historicalImpact:
      'Reunited Phi Slama Jama legends Hakeem Olajuwon and Clyde Drexler, fueling Houston’s 1995 championship repeat.',
    nba2kExecutionNote:
      'Execute on Valentine’s Day 1995. Crucial for the 1995 Rockets playoff run.',
  },
  {
    id: 'trade-1995-gugliotta-min',
    date: '1995-02-18',
    displayDate: 'Feb 18, 1995',
    season: '1994-95',
    title: 'Tom Gugliotta to Minnesota for Donyell Marshall',
    significance: 'Major',
    teamsInvolved: ['MIN', 'GSW'],
    legs: [
      {
        receivingTeamId: 'MIN',
        playersIn: ['tom-gugliotta'],
        picksIn: [],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: ['donyell-marshall'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Gugliotta became an All-Star alongside rookie Kevin Garnett in Minnesota.',
    nba2kExecutionNote:
      'Execute right before the 1995 Trade Deadline.',
  },

  // =========================================================================
  // 1995–96 SEASON (Expansion: TOR & VAN + 72-10 Bulls)
  // =========================================================================
  {
    id: 'trade-1995-expansion-draft',
    date: '1995-06-24',
    displayDate: 'Jun 24, 1995',
    season: '1995-96',
    title: 'Toronto Raptors & Vancouver Grizzlies 1995 Expansion Draft',
    significance: 'Major',
    teamsInvolved: ['TOR', 'VAN', 'CHI', 'DAL', 'POR', 'SAS', 'MIL', 'MIA', 'DET', 'NYK', 'WAS', 'CHA', 'IND', 'CLE', 'NJN', 'UTA'],
    legs: [
      {
        receivingTeamId: 'TOR',
        playersIn: ['bj-armstrong', 'doug-smith', 'jerome-kersey', 'willie-anderson', 'ed-pinckney', 'john-salley', 'oliver-miller', 'tony-massenburg', 'andres-guibert', 'keith-jennings', 'dontonio-wingfield', 'zan-tabak', 'acie-earl', 'b-j-tyler'],
        picksIn: [],
      },
      {
        receivingTeamId: 'VAN',
        playersIn: ['greg-anthony', 'larry-stewart', 'kenny-gattison', 'byron-scott', 'gerald-wilkins', 'benoit-benjamin', 'blue-edwards', 'antonio-harvey', 'reggie-slater', 'trevor-ruffin', 'derrick-phelps', 'doug-edwards'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Toronto (odd picks, 14 players) and Vancouver (even picks, 13 players) each took one unprotected player per team. Also selected but not tracked here: Tony Massenburg, Andrés Guibert, Keith Jennings, Dontonio Wingfield, Žan Tabak, Acie Earl and B.J. Tyler (TOR); Rodney Dent, Antonio Harvey, Reggie Slater, Trevor Ruffin, Derrick Phelps and Doug Edwards (VAN).',
    nba2kExecutionNote:
      'Run MyNBA’s Expansion Draft before the 1995 Draft (Toronto picks 1st). If your picks differ, execute this card with Edit & Apply to match the players you actually took. Then process B.J. Armstrong’s September trade to Golden State.',
  },
  {
    id: 'trade-1995-mcdyess-den',
    date: '1995-06-28',
    displayDate: 'Jun 28, 1995',
    season: '1995-96',
    title: 'Antonio McDyess to Denver for Brent Barry & Rodney Rogers',
    significance: 'Major',
    teamsInvolved: ['DEN', 'LAC'],
    legs: [
      {
        receivingTeamId: 'DEN',
        playersIn: ['antonio-mcdyess', 'randy-woods'],
        picksIn: [],
      },
      {
        receivingTeamId: 'LAC',
        playersIn: ['brent-barry', 'rodney-rogers'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Denver moved up to #2 on 1995 Draft Night to land franchise big man Antonio McDyess.',
    nba2kExecutionNote:
      'Execute on 1995 NBA Draft Night once LAC picks #2 McDyess and DEN picks #15 Barry.',
  },
  {
    id: 'trade-1995-hawkins-sea',
    date: '1995-06-27',
    displayDate: 'Jun 27, 1995',
    season: '1995-96',
    title: 'Hersey Hawkins to Seattle for Kendall Gill',
    significance: 'Major',
    teamsInvolved: ['SEA', 'CHA'],
    legs: [
      {
        receivingTeamId: 'SEA',
        playersIn: ['hersey-hawkins', 'david-wingate'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['kendall-gill'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Seattle added elite catch-and-shoot guard Hersey Hawkins—the final starter for their 1996 NBA Finals team.',
    nba2kExecutionNote:
      'Execute in June 1995 offseason. Note Hawkins arrived in CHA via earlier trade with PHI (for Dana Barros/draft pick in 1993).',
  },
  {
    id: 'trade-1995-armstrong-gsw',
    date: '1995-09-18',
    displayDate: 'Sep 18, 1995',
    season: '1995-96',
    title: 'B.J. Armstrong from Toronto to Golden State',
    significance: 'Notable',
    teamsInvolved: ['GSW', 'TOR'],
    legs: [
      {
        receivingTeamId: 'GSW',
        playersIn: ['bj-armstrong'],
        picksIn: [],
      },
      {
        receivingTeamId: 'TOR',
        playersIn: ['carlos-rogers', 'victor-alexander'],
        picksIn: ['Dwayne Whitfield, Martin Lewis, Michael McDonald'],
      },
    ],
    historicalImpact:
      'After Toronto selected B.J. Armstrong #1 in the 1995 Expansion Draft, he refused to report and was dealt to Golden State.',
    nba2kExecutionNote:
      'Only execute if Toronto selected Armstrong in your 1995 MyNBA Expansion Draft.',
  },
  {
    id: 'trade-1995-rodman-chi',
    date: '1995-10-02',
    displayDate: 'Oct 2, 1995',
    season: '1995-96',
    title: 'Dennis Rodman to Chicago Bulls for Will Perdue',
    significance: 'Blockbuster',
    teamsInvolved: ['CHI', 'SAS'],
    legs: [
      {
        receivingTeamId: 'CHI',
        playersIn: ['dennis-rodman'],
        picksIn: [],
      },
      {
        receivingTeamId: 'SAS',
        playersIn: ['will-perdue'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'The defining trade of the Jordan Era: formed the Jordan–Pippen–Rodman Big Three that went 72–10 and won three straight titles.',
    nba2kExecutionNote:
      'Top priority trade before 1995-96 Opening Night. Use Trade Override—CPU Spurs will never accept Will Perdue straight-up without it!',
  },
  {
    id: 'trade-1995-majerle-cle',
    date: '1995-10-07',
    displayDate: 'Oct 7, 1995',
    season: '1995-96',
    title: 'Dan Majerle to Cleveland for Hot Rod Williams',
    significance: 'Major',
    teamsInvolved: ['CLE', 'PHX'],
    legs: [
      {
        receivingTeamId: 'CLE',
        playersIn: ['dan-majerle', 'antonio-lang'],
        picksIn: ['1996 1st Rd Pick (PHX)'],
      },
      {
        receivingTeamId: 'PHX',
        playersIn: ['hot-rod-williams'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Phoenix addressed its center need around Barkley and KJ while Cleveland added All-Star wing shooting.',
    nba2kExecutionNote:
      'Execute in early October 1995 before tip-off.',
  },
  {
    id: 'trade-1995-mourning-rice',
    date: '1995-11-03',
    displayDate: 'Nov 3, 1995',
    season: '1995-96',
    title: 'Alonzo Mourning to Miami Heat for Glen Rice',
    significance: 'Blockbuster',
    teamsInvolved: ['MIA', 'CHA'],
    legs: [
      {
        receivingTeamId: 'MIA',
        playersIn: ['alonzo-mourning', 'leron-ellis', 'pete-myers'],
        picksIn: ['Pete Myers, LeRon Ellis'],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['glen-rice', 'khalid-reeves', 'matt-geiger'],
        picksIn: ['1996 1st Rd Pick (MIA)'],
      },
    ],
    historicalImpact:
      'Pat Riley’s signature move—landed franchise center Alonzo Mourning for Miami while Glen Rice became an All-NBA scorer in Charlotte.',
    nba2kExecutionNote:
      'Execute on Opening Night Nov 3, 1995. Needs Trade Override.',
  },
  {
    id: 'trade-1995-coleman-bradley',
    date: '1995-11-30',
    displayDate: 'Nov 30, 1995',
    season: '1995-96',
    title: 'Derrick Coleman to 76ers for Shawn Bradley',
    significance: 'Major',
    teamsInvolved: ['PHI', 'NJN'],
    legs: [
      {
        receivingTeamId: 'PHI',
        playersIn: ['derrick-coleman', 'rex-walters', 'sean-higgins'],
        picksIn: ['Sean Higgins'],
      },
      {
        receivingTeamId: 'NJN',
        playersIn: ['shawn-bradley', 'tim-perry', 'greg-graham'],
        picksIn: ['Greg Graham'],
      },
    ],
    historicalImpact:
      'Reset both Atlantic Division franchises—Coleman teamed with rookie Jerry Stackhouse in Philly.',
    nba2kExecutionNote:
      'Execute late Nov 1995.',
  },
  {
    id: 'trade-1996-anderson-gill',
    date: '1996-01-19',
    displayDate: 'Jan 19, 1996',
    season: '1995-96',
    title: 'Kenny Anderson to Charlotte for Kendall Gill',
    significance: 'Major',
    teamsInvolved: ['CHA', 'NJN'],
    legs: [
      {
        receivingTeamId: 'CHA',
        playersIn: ['kenny-anderson', 'gerald-glass'],
        picksIn: [],
      },
      {
        receivingTeamId: 'NJN',
        playersIn: ['kendall-gill', 'khalid-reeves'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Charlotte added an All-Star point guard in Kenny Anderson while New Jersey reshaped its backcourt.',
    nba2kExecutionNote:
      'Execute mid-season Jan 1996.',
  },
  {
    id: 'trade-1996-hardaway-mia',
    date: '1996-02-22',
    displayDate: 'Feb 22, 1996',
    season: '1995-96',
    title: 'Tim Hardaway to Miami Heat for Kevin Willis & Bimbo Coles',
    significance: 'Blockbuster',
    teamsInvolved: ['MIA', 'GSW'],
    legs: [
      {
        receivingTeamId: 'MIA',
        playersIn: ['tim-hardaway', 'chris-gatling'],
        picksIn: [],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: ['kevin-willis', 'bimbo-coles'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Completed Miami’s iconic Tim Hardaway & Alonzo Mourning duo that rivaled Chicago and New York in the East.',
    nba2kExecutionNote:
      'Execute on the Feb 22, 1996 Trade Deadline.',
  },

  // =========================================================================
  // 1996–97 SEASON (Kobe/Divac, Barkley to HOU, LJ to NYK, Kidd to PHX)
  // =========================================================================
  {
    id: 'trade-1996-jackson-rose',
    date: '1996-06-13',
    displayDate: 'Jun 13, 1996',
    season: '1996-97',
    title: 'Jalen Rose to Indiana for Mark Jackson & Ricky Pierce',
    significance: 'Major',
    teamsInvolved: ['IND', 'DEN'],
    legs: [
      {
        receivingTeamId: 'IND',
        playersIn: ['jalen-rose', 'reggie-williams'],
        picksIn: ['1996 1st Rd Pick (DEN)'],
      },
      {
        receivingTeamId: 'DEN',
        playersIn: ['mark-jackson', 'ricky-pierce'],
        picksIn: ['1996 1st Rd Pick (IND)'],
      },
    ],
    historicalImpact:
      'Brought Jalen Rose to Indiana, laying the foundation for the Pacers’ late-90s Finals contender.',
    nba2kExecutionNote:
      'Execute prior to the 1996 NBA Draft. Note IND later re-acquired Mark Jackson from DEN in Feb 1997!',
  },
  {
    id: 'trade-1996-marbury-allen',
    date: '1996-06-26',
    displayDate: 'Jun 26, 1996',
    season: '1996-97',
    title: 'Ray Allen & Stephon Marbury Draft-Night Swap',
    significance: 'Blockbuster',
    teamsInvolved: ['MIL', 'MIN'],
    legs: [
      {
        receivingTeamId: 'MIL',
        playersIn: ['ray-allen'],
        picksIn: ['1998 1st Rd Pick (MIN)'],
      },
      {
        receivingTeamId: 'MIN',
        playersIn: ['stephon-marbury'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Paired Stephon Marbury with Kevin Garnett in Minnesota while Milwaukee landed future Hall of Famer Ray Allen.',
    nba2kExecutionNote:
      'Execute on 1996 Draft Night once MIN takes Allen (#5) and MIL takes Marbury (#4).',
  },
  {
    id: 'trade-1996-kobe-divac',
    date: '1996-07-11',
    displayDate: 'Jul 11, 1996',
    season: '1996-97',
    title: 'Kobe Bryant to Los Angeles Lakers for Vlade Divac',
    significance: 'Blockbuster',
    teamsInvolved: ['LAL', 'CHA'],
    legs: [
      {
        receivingTeamId: 'LAL',
        playersIn: ['kobe-bryant'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['vlade-divac'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Cleared cap space for Shaquille O’Neal to sign with the Lakers and launched Kobe Bryant’s 20-year dynasty in Los Angeles.',
    nba2kExecutionNote:
      'Execute immediately after 1996 Draft / before 1996 Free Agency so LAL can sign Shaquille O’Neal.',
  },
  {
    id: 'trade-1996-johnson-mason',
    date: '1996-07-14',
    displayDate: 'Jul 14, 1996',
    season: '1996-97',
    title: 'Larry Johnson to Knicks for Anthony Mason',
    significance: 'Blockbuster',
    teamsInvolved: ['NYK', 'CHA'],
    legs: [
      {
        receivingTeamId: 'NYK',
        playersIn: ['larry-johnson'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['anthony-mason', 'brad-lohaus'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'New York paired Larry Johnson with Patrick Ewing and Allan Houston while Anthony Mason blossomed into an All-Defense force in Charlotte.',
    nba2kExecutionNote:
      'Execute in mid-July 1996.',
  },
  {
    id: 'trade-1996-wallace-strickland',
    date: '1996-07-15',
    displayDate: 'Jul 15, 1996',
    season: '1996-97',
    title: 'Rasheed Wallace to Portland for Rod Strickland',
    significance: 'Blockbuster',
    teamsInvolved: ['POR', 'WAS'],
    legs: [
      {
        receivingTeamId: 'POR',
        playersIn: ['rasheed-wallace', 'mitchell-butler'],
        picksIn: [],
      },
      {
        receivingTeamId: 'WAS',
        playersIn: ['rod-strickland', 'harvey-grant'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Gave Washington a premier point guard next to Webber & Howard while Rasheed Wallace anchored Portland for the next 8 years.',
    nba2kExecutionNote:
      'Execute July 15, 1996. Note Harvey Grant returned to Washington in this deal.',
  },
  {
    id: 'trade-1996-barkley-hou',
    date: '1996-08-19',
    displayDate: 'Aug 19, 1996',
    season: '1996-97',
    title: 'Charles Barkley to Houston Rockets',
    significance: 'Blockbuster',
    teamsInvolved: ['HOU', 'PHX'],
    legs: [
      {
        receivingTeamId: 'HOU',
        playersIn: ['charles-barkley'],
        picksIn: ['1999 2nd Rd Pick (PHX)'],
      },
      {
        receivingTeamId: 'PHX',
        playersIn: ['sam-cassell', 'robert-horry', 'mark-bryant', 'chucky-brown'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Created Houston’s Big Three of Hakeem Olajuwon, Clyde Drexler, and Charles Barkley.',
    nba2kExecutionNote:
      'Execute in August 1996 before the 1996-97 season.',
  },
  {
    id: 'trade-1996-seikaly-orl',
    date: '1996-11-02',
    displayDate: 'Nov 2, 1996',
    season: '1996-97',
    title: 'Rony Seikaly to Orlando Magic',
    significance: 'Notable',
    teamsInvolved: ['ORL', 'GSW'],
    legs: [
      {
        receivingTeamId: 'ORL',
        playersIn: ['rony-seikaly'],
        picksIn: [],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: ['felton-spencer', 'jon-koncak', 'donald-royal'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Orlando replaced Shaquille O’Neal at center after Shaq departed for the Lakers in free agency.',
    nba2kExecutionNote:
      'Execute at the start of the 1996-97 regular season.',
  },
  {
    id: 'trade-1996-kidd-phx',
    date: '1996-12-26',
    displayDate: 'Dec 26, 1996',
    season: '1996-97',
    title: 'Jason Kidd to Phoenix for Finley, Cassell & A.C. Green',
    significance: 'Blockbuster',
    teamsInvolved: ['PHX', 'DAL'],
    legs: [
      {
        receivingTeamId: 'PHX',
        playersIn: ['jason-kidd', 'tony-dumas'],
        picksIn: ['Loren Meyer (from DAL)'],
      },
      {
        receivingTeamId: 'DAL',
        playersIn: ['michael-finley', 'sam-cassell', 'ac-green'],
        picksIn: ['1997 2nd Rd Pick (PHX)'],
      },
    ],
    historicalImpact:
      'Ended Dallas’ Three Js era while handing Phoenix its next All-NBA point guard and Dallas its future cornerstone Michael Finley.',
    nba2kExecutionNote:
      'Execute on Dec 26, 1996. Note A.C. Green signed with Phoenix in 1993 FA before this trade.',
  },
  {
    id: 'trade-1997-horry-lal',
    date: '1997-01-10',
    displayDate: 'Jan 10, 1997',
    season: '1996-97',
    title: 'Robert Horry to Los Angeles Lakers for Cedric Ceballos',
    significance: 'Major',
    teamsInvolved: ['LAL', 'PHX'],
    legs: [
      {
        receivingTeamId: 'LAL',
        playersIn: ['robert-horry', 'joe-kleine'],
        picksIn: [],
      },
      {
        receivingTeamId: 'PHX',
        playersIn: ['cedric-ceballos', 'rumeal-robinson'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Brought "Big Shot Rob" to Shaq and Kobe’s Lakers—a vital piece for their upcoming championship run.',
    nba2kExecutionNote:
      'Execute Jan 10, 1997.',
  },
  {
    id: 'trade-1997-dal-njn-9player',
    date: '1997-02-17',
    displayDate: 'Feb 17, 1997',
    season: '1996-97',
    title: 'Sam Cassell & Jim Jackson / Shawn Bradley 9-Player Swap',
    significance: 'Major',
    teamsInvolved: ['NJN', 'DAL'],
    legs: [
      {
        receivingTeamId: 'NJN',
        playersIn: ['sam-cassell', 'chris-gatling', 'jim-jackson', 'george-mccloud', 'eric-montross'],
        picksIn: [],
      },
      {
        receivingTeamId: 'DAL',
        playersIn: ['shawn-bradley', 'ed-obannon', 'khalid-reeves', 'robert-pack'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Completely overhauled both rosters under Don Nelson (DAL) and John Calipari (NJN).',
    nba2kExecutionNote:
      'Execute Feb 17, 1997. Check roster spots (15-man cap) in 2K before proposing this 5-for-4 swap.',
  },
  {
    id: 'trade-1997-jackson-back-ind',
    date: '1997-02-20',
    displayDate: 'Feb 20, 1997',
    season: '1996-97',
    title: 'Mark Jackson Returns to Indiana Pacers',
    significance: 'Major',
    teamsInvolved: ['IND', 'DEN'],
    legs: [
      {
        receivingTeamId: 'IND',
        playersIn: ['mark-jackson', 'lasalle-thompson'],
        picksIn: [],
      },
      {
        receivingTeamId: 'DEN',
        playersIn: ['vincent-askew', 'eddie-johnson'],
        picksIn: ['1997 2nd Rd Pick (IND)', '1998 2nd Rd Pick (IND)'],
      },
    ],
    historicalImpact:
      'Reunited Mark Jackson with Reggie Miller and Jalen Rose, setting up Indiana’s 1998 East Finals push against Chicago.',
    nba2kExecutionNote:
      'Execute at the Feb 20, 1997 Trade Deadline.',
  },

  // =========================================================================
  // 1997–98 SEASON ("The Last Dance")
  // =========================================================================
  {
    id: 'trade-1997-kemp-baker-3team',
    date: '1997-09-25',
    displayDate: 'Sep 25, 1997',
    season: '1997-98',
    title: 'Shawn Kemp / Vin Baker / Terrell Brandon 3-Team Blockbuster',
    significance: 'Blockbuster',
    teamsInvolved: ['CLE', 'SEA', 'MIL'],
    legs: [
      {
        receivingTeamId: 'CLE',
        playersIn: ['shawn-kemp', 'sherman-douglas'],
        picksIn: [],
      },
      {
        receivingTeamId: 'SEA',
        playersIn: ['vin-baker'],
        picksIn: [],
      },
      {
        receivingTeamId: 'MIL',
        playersIn: ['terrell-brandon', 'tyrone-hill'],
        picksIn: ['1998 1st Rd Pick (CLE)'],
      },
    ],
    historicalImpact:
      'Sent Shawn Kemp to Cleveland, Vin Baker to Gary Payton’s Sonics, and All-Star guard Terrell Brandon to Milwaukee.',
    nba2kExecutionNote:
      'Enable 3-Team Trade in MyNBA right before 1997-98 Opening Night.',
  },
  {
    id: 'trade-1997-mcdyess-phx',
    date: '1997-10-01',
    displayDate: 'Oct 1, 1997',
    season: '1997-98',
    title: 'Antonio McDyess to Phoenix Suns',
    significance: 'Major',
    teamsInvolved: ['PHX', 'DEN', 'CLE'],
    legs: [
      {
        receivingTeamId: 'PHX',
        playersIn: ['antonio-mcdyess'],
        picksIn: ['2005 1st Rd Pick (CLE)'],
      },
      {
        receivingTeamId: 'DEN',
        playersIn: [],
        picksIn: ['1998 1st Rd Pick (PHX)', '1999 1st Rd Pick (PHX)', '2001 1st Rd Pick (PHX)', '2000 2nd Rd Pick (PHX)', '2002 2nd Rd Pick (PHX)'],
      },
      {
        receivingTeamId: 'CLE',
        playersIn: ['wesley-person', 'tony-dumas'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Three-team deal: Antonio McDyess joined Jason Kidd in Phoenix, Wesley Person and Tony Dumas went to Cleveland, and Denver took a haul of picks.',
    nba2kExecutionNote:
      'Execute on Oct 1, 1997 prior to the 1997-98 season.',
  },
  {
    id: 'trade-1997-stackhouse-ratliff',
    date: '1997-12-18',
    displayDate: 'Dec 18, 1997',
    season: '1997-98',
    title: 'Jerry Stackhouse to Detroit for Theo Ratliff & Aaron McKie',
    significance: 'Major',
    teamsInvolved: ['DET', 'PHI'],
    legs: [
      {
        receivingTeamId: 'DET',
        playersIn: ['jerry-stackhouse', 'eric-montross'],
        picksIn: [],
      },
      {
        receivingTeamId: 'PHI',
        playersIn: ['theo-ratliff', 'aaron-mckie'],
        picksIn: ['Conditional 1st Rd Pick (DET)'],
      },
    ],
    historicalImpact:
      'Cleared the perimeter around Allen Iverson while giving Detroit a dynamic young wing beside Grant Hill.',
    nba2kExecutionNote:
      'Execute Dec 18, 1997.',
  },
  {
    id: 'trade-1998-snow-phi',
    date: '1998-01-18',
    displayDate: 'Jan 18, 1998',
    season: '1997-98',
    title: 'Eric Snow to Philadelphia 76ers',
    significance: 'Notable',
    teamsInvolved: ['PHI', 'SEA'],
    legs: [
      {
        receivingTeamId: 'PHI',
        playersIn: ['eric-snow'],
        picksIn: [],
      },
      {
        receivingTeamId: 'SEA',
        playersIn: [],
        picksIn: ['1998 2nd Rd Pick (PHI)'],
      },
    ],
    historicalImpact:
      'Gave Larry Brown and Allen Iverson the defensive point guard who anchored Philly’s future Finals squad.',
    nba2kExecutionNote:
      'Simple pick-for-player deadline depth move.',
  },
  {
    id: 'trade-1998-stoudamire-por',
    date: '1998-02-13',
    displayDate: 'Feb 13, 1998',
    season: '1997-98',
    title: 'Damon Stoudamire to Portland Trail Blazers',
    significance: 'Blockbuster',
    teamsInvolved: ['POR', 'TOR'],
    legs: [
      {
        receivingTeamId: 'POR',
        playersIn: ['damon-stoudamire', 'walt-williams', 'carlos-rogers'],
        picksIn: [],
      },
      {
        receivingTeamId: 'TOR',
        playersIn: ['kenny-anderson', 'alvin-williams', 'gary-trent'],
        picksIn: ['1998 1st Rd Pick (POR)', '1998 2nd Rd Pick (POR)'],
      },
    ],
    historicalImpact:
      'Portland added hometown star "Mighty Mouse" to a deep core featuring Rasheed Wallace and Arvydas Sabonis.',
    nba2kExecutionNote:
      'Execute Feb 13, 1998. Note: Kenny Anderson was flipped 5 days later to Boston!',
  },
  {
    id: 'trade-1998-anderson-billups',
    date: '1998-02-18',
    displayDate: 'Feb 18, 1998',
    season: '1997-98',
    title: 'Kenny Anderson to Boston for Chauncey Billups & Dee Brown',
    significance: 'Major',
    teamsInvolved: ['BOS', 'TOR'],
    legs: [
      {
        receivingTeamId: 'BOS',
        playersIn: ['kenny-anderson', 'popeye-jones', 'zan-tabak'],
        picksIn: ['Popeye Jones, Zan Tabak (from TOR)'],
      },
      {
        receivingTeamId: 'TOR',
        playersIn: ['chauncey-billups', 'dee-brown', 'roy-rogers', 'john-thomas'],
        picksIn: ['Roy Rogers, John Thomas (from BOS)'],
      },
    ],
    historicalImpact:
      'Rick Pitino traded rookie #3 pick Chauncey Billups to Toronto after just 51 games in Boston.',
    nba2kExecutionNote:
      'Execute 5 days after the Stoudamire trade at the Feb 1998 deadline.',
  },
  {
    id: 'trade-1998-smith-jackson-gsw-phi',
    date: '1998-02-17',
    displayDate: 'Feb 17, 1998',
    season: '1997-98',
    title: 'Joe Smith to 76ers for Jim Jackson & Clarence Weatherspoon',
    significance: 'Major',
    teamsInvolved: ['PHI', 'GSW'],
    legs: [
      {
        receivingTeamId: 'PHI',
        playersIn: ['joe-smith', 'brian-shaw'],
        picksIn: [],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: ['jim-jackson', 'clarence-weatherspoon'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Former #1 overall pick Joe Smith moved to Philadelphia at the 1998 Trade Deadline.',
    nba2kExecutionNote:
      'Execute right before the 1998 Trade Deadline.',
  },
  {
    id: 'trade-1998-webber-sac',
    date: '1998-05-14',
    displayDate: 'May 14, 1998',
    season: '1997-98',
    title: 'Chris Webber to Sacramento for Mitch Richmond & Otis Thorpe',
    significance: 'Blockbuster',
    teamsInvolved: ['SAC', 'WAS'],
    legs: [
      {
        receivingTeamId: 'SAC',
        playersIn: ['chris-webber'],
        picksIn: [],
      },
      {
        receivingTeamId: 'WAS',
        playersIn: ['mitch-richmond', 'otis-thorpe'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Transformed Sacramento into one of the NBA’s most exciting teams entering the post-Jordan era.',
    nba2kExecutionNote:
      'Execute right after the 1998 Finals / start of 1998 Offseason as the final Jordan Era bridge trade.',
  },

  // =========================================================================
  // 1998–99 SEASON (Lockout Season & Post-Jordan Reset)
  // =========================================================================
  {
    id: 'trade-1998-carter-jamison',
    date: '1998-06-24',
    displayDate: 'Jun 24, 1998',
    season: '1998-99',
    title: 'Vince Carter to Toronto for Antawn Jamison',
    significance: 'Blockbuster',
    teamsInvolved: ['TOR', 'GSW'],
    legs: [
      {
        receivingTeamId: 'TOR',
        playersIn: ['vince-carter'],
        picksIn: ['Cash Considerations'],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: ['antawn-jamison'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Teamed Vince Carter with Tracy McGrady in Toronto, putting the Raptors on the NBA map.',
    nba2kExecutionNote:
      'Execute on 1998 NBA Draft Night once GSW picks #5 Carter and TOR picks #4 Jamison.',
  },
  {
    id: 'trade-1998-nowitzki-traylor',
    date: '1998-06-24',
    displayDate: 'Jun 24, 1998',
    season: '1998-99',
    title: 'Dirk Nowitzki & Pat Garrity to Dallas for Robert Traylor',
    significance: 'Blockbuster',
    teamsInvolved: ['DAL', 'MIL'],
    legs: [
      {
        receivingTeamId: 'DAL',
        playersIn: ['dirk-nowitzki', 'pat-garrity'],
        picksIn: [],
      },
      {
        receivingTeamId: 'MIL',
        playersIn: ['robert-traylor'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'One of the greatest draft-day steals in NBA history—landed Dallas franchise legend Dirk Nowitzki.',
    nba2kExecutionNote:
      'Execute on 1998 Draft Night right after MIL takes #9 Nowitzki and DAL takes #6 Traylor.',
  },
  {
    id: 'trade-1998-nash-dal',
    date: '1998-06-24',
    displayDate: 'Jun 24, 1998',
    season: '1998-99',
    title: 'Steve Nash to Dallas Mavericks',
    significance: 'Blockbuster',
    teamsInvolved: ['DAL', 'PHX'],
    legs: [
      {
        receivingTeamId: 'DAL',
        playersIn: ['steve-nash'],
        picksIn: [],
      },
      {
        receivingTeamId: 'PHX',
        playersIn: ['pat-garrity', 'martin-muursepp', 'bubba-wells'],
        picksIn: ['Martin Muursepp, Bubba Wells, 1999 1st Rd Pick (DAL)'],
      },
    ],
    historicalImpact:
      'Paired Steve Nash with Dirk Nowitzki on the exact same night in June 1998.',
    nba2kExecutionNote:
      'Execute immediately after the Nowitzki/Traylor swap on 1998 Draft Night.',
  },
  {
    id: 'trade-1998-van-exel-den',
    date: '1998-06-24',
    displayDate: 'Jun 24, 1998',
    season: '1998-99',
    title: 'Nick Van Exel to Denver for Tony Battie & Tyronn Lue',
    significance: 'Major',
    teamsInvolved: ['DEN', 'LAL'],
    legs: [
      {
        receivingTeamId: 'DEN',
        playersIn: ['nick-van-exel'],
        picksIn: [],
      },
      {
        receivingTeamId: 'LAL',
        playersIn: ['tony-battie', 'tyronn-lue'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Handed the Lakers’ backcourt fully to Kobe Bryant and Derek Fisher while giving Denver a dynamic lead guard.',
    nba2kExecutionNote:
      'Execute on 1998 Draft Night.',
  },
  {
    id: 'trade-1999-sprewell-nyk',
    date: '1999-01-21',
    displayDate: 'Jan 21, 1999',
    season: '1998-99',
    title: 'Latrell Sprewell to Knicks for John Starks',
    significance: 'Blockbuster',
    teamsInvolved: ['NYK', 'GSW'],
    legs: [
      {
        receivingTeamId: 'NYK',
        playersIn: ['latrell-sprewell'],
        picksIn: [],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: ['john-starks', 'chris-mills', 'terry-cummings'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Propelling New York’s Cinderella run as an #8 seed to the 1999 NBA Finals.',
    nba2kExecutionNote:
      'Execute right as the 1998-99 post-lockout transaction window opens.',
  },
  {
    id: 'trade-1999-pippen-hou',
    date: '1999-01-22',
    displayDate: 'Jan 22, 1999',
    season: '1998-99',
    title: 'Scottie Pippen Sign-and-Trade to Houston Rockets',
    significance: 'Blockbuster',
    teamsInvolved: ['HOU', 'CHI'],
    legs: [
      {
        receivingTeamId: 'HOU',
        playersIn: ['scottie-pippen'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHI',
        playersIn: ['roy-rogers'],
        picksIn: ['Roy Rogers, 2000 2nd Rd Pick (HOU)'],
      },
    ],
    historicalImpact:
      'Marked the official end of Chicago’s dynasty as Pippen joined Olajuwon and Barkley in Houston.',
    nba2kExecutionNote:
      'Execute via Trade Override in Jan 1999 once Pippen signs his new contract.',
  },
  {
    id: 'trade-1999-kerr-sas',
    date: '1999-01-22',
    displayDate: 'Jan 22, 1999',
    season: '1998-99',
    title: 'Steve Kerr to San Antonio Spurs',
    significance: 'Notable',
    teamsInvolved: ['SAS', 'CHI'],
    legs: [
      {
        receivingTeamId: 'SAS',
        playersIn: ['steve-kerr'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHI',
        playersIn: ['chuck-person'],
        picksIn: ['2000 1st Rd Pick (SAS)'],
      },
    ],
    historicalImpact:
      'Added championship perimeter spacing to Tim Duncan and David Robinson’s 1999 title squad.',
    nba2kExecutionNote:
      'Execute in Jan 1999 preseason.',
  },
  {
    id: 'trade-1999-rice-jones-lal',
    date: '1999-03-10',
    displayDate: 'Mar 10, 1999',
    season: '1998-99',
    title: 'Glen Rice to Lakers for Eddie Jones & Elden Campbell',
    significance: 'Blockbuster',
    teamsInvolved: ['LAL', 'CHA'],
    legs: [
      {
        receivingTeamId: 'LAL',
        playersIn: ['glen-rice', 'jr-reid', 'bj-armstrong'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['eddie-jones', 'elden-campbell'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Cleared the starting SG spot for Kobe Bryant and added All-Star shooter Glen Rice for the Lakers’ 2000 title run.',
    nba2kExecutionNote:
      'Execute in March 1999.',
  },
  {
    id: 'trade-1999-marbury-brandon-3team',
    date: '1999-03-11',
    displayDate: 'Mar 11, 1999',
    season: '1998-99',
    title: 'Stephon Marbury / Terrell Brandon / Sam Cassell 3-Team Deal',
    significance: 'Blockbuster',
    teamsInvolved: ['NJN', 'MIN', 'MIL'],
    legs: [
      {
        receivingTeamId: 'NJN',
        playersIn: ['stephon-marbury', 'elliot-perry', 'chris-carr', 'bill-curley'],
        picksIn: ['Elliot Perry, Chris Carr, Bill Curley'],
      },
      {
        receivingTeamId: 'MIN',
        playersIn: ['terrell-brandon', 'brian-evans'],
        picksIn: ['Brian Evans, 1999 1st Rd Pick (NJN)'],
      },
      {
        receivingTeamId: 'MIL',
        playersIn: ['sam-cassell', 'chris-gatling', 'paul-grant'],
        picksIn: ['Paul Grant (from MIN)'],
      },
    ],
    historicalImpact:
      'Sent Marbury to his hometown Nets, paired Terrell Brandon with Kevin Garnett, and gave Milwaukee Sam Cassell for its 2001 ECF run.',
    nba2kExecutionNote:
      'Use 3-Team Trade in MyNBA on Mar 11, 1999.',
  },

  // =========================================================================
  // 1999–00 SEASON
  // =========================================================================
  {
    id: 'trade-1999-smith-rider',
    date: '1999-08-02',
    displayDate: 'Aug 2, 1999',
    season: '1999-00',
    title: 'Steve Smith to Portland for Isaiah Rider & Jim Jackson',
    significance: 'Major',
    teamsInvolved: ['POR', 'ATL'],
    legs: [
      {
        receivingTeamId: 'POR',
        playersIn: ['steve-smith', 'ed-gray'],
        picksIn: ['Ed Gray (from ATL)'],
      },
      {
        receivingTeamId: 'ATL',
        playersIn: ['isaiah-rider', 'jim-jackson'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Upgraded Portland’s veteran shooting and poise ahead of their 2000 Western Conference Finals push.',
    nba2kExecutionNote:
      'Execute in August 1999 offseason.',
  },
  {
    id: 'trade-1999-penny-phx',
    date: '1999-08-05',
    displayDate: 'Aug 5, 1999',
    season: '1999-00',
    title: 'Penny Hardaway to Phoenix Suns',
    significance: 'Blockbuster',
    teamsInvolved: ['PHX', 'ORL'],
    legs: [
      {
        receivingTeamId: 'PHX',
        playersIn: ['penny-hardaway'],
        picksIn: [],
      },
      {
        receivingTeamId: 'ORL',
        playersIn: ['danny-manning', 'pat-garrity'],
        picksIn: ['2001 1st Rd Pick (PHX)', '2002 1st Rd Pick (PHX)'],
      },
    ],
    historicalImpact:
      'Paired Penny Hardaway with Jason Kidd in Phoenix while giving Orlando future cap flexibility for Hill and McGrady.',
    nba2kExecutionNote:
      'Execute in August 1999 offseason.',
  },
  {
    id: 'trade-1999-francis-hou-3team',
    date: '1999-08-27',
    displayDate: 'Aug 27, 1999',
    season: '1999-00',
    title: 'Steve Francis 3-Team Trade to Houston Rockets',
    significance: 'Blockbuster',
    teamsInvolved: ['HOU', 'VAN', 'ORL'],
    legs: [
      {
        receivingTeamId: 'HOU',
        playersIn: ['steve-francis', 'don-maclean', 'tony-massenburg'],
        picksIn: ['Tony Massenburg (VAN), Don MacLean (ORL)'],
      },
      {
        receivingTeamId: 'VAN',
        playersIn: ['michael-dickerson', 'othella-harrington', 'antoine-carr', 'brent-price'],
        picksIn: ['2003 1st Rd Pick (HOU)'],
      },
      {
        receivingTeamId: 'ORL',
        playersIn: ['lee-mayberry', 'makhtar-n-diaye', 'rodrick-rhodes', 'michael-smith-02'],
        picksIn: ['Makhtar Ndiaye, Rodrick Rhodes, Michael Smith'],
      },
    ],
    historicalImpact:
      'Delivered #2 overall pick Steve Francis to Houston as the franchise’s next star guard after refusing to play in Vancouver.',
    nba2kExecutionNote:
      'Execute after the 1999 NBA Draft via 3-Team Trade.',
  },
  {
    id: 'trade-1999-pippen-por',
    date: '1999-10-02',
    displayDate: 'Oct 2, 1999',
    season: '1999-00',
    title: 'Scottie Pippen to Portland Trail Blazers',
    significance: 'Blockbuster',
    teamsInvolved: ['POR', 'HOU'],
    legs: [
      {
        receivingTeamId: 'POR',
        playersIn: ['scottie-pippen'],
        picksIn: [],
      },
      {
        receivingTeamId: 'HOU',
        playersIn: ['kelvin-cato', 'stacey-augmon', 'walt-williams', 'brian-shaw', 'carlos-rogers', 'ed-gray'],
        picksIn: ['Ed Gray (from POR)'],
      },
    ],
    historicalImpact:
      'Anchored Portland’s loaded 2000 roster that pushed the Shaq/Kobe Lakers to Game 7 of the West Finals.',
    nba2kExecutionNote:
      'Execute right before 1999-00 Opening Night. Ensure HOU has roster spots for this 6-for-1 package.',
  },
  {
    id: 'trade-2000-kukoc-phi-3team',
    date: '2000-02-16',
    displayDate: 'Feb 16, 2000',
    season: '1999-00',
    title: 'Toni Kukoc to 76ers in 3-Team Deal',
    significance: 'Major',
    teamsInvolved: ['PHI', 'GSW', 'CHI'],
    legs: [
      {
        receivingTeamId: 'PHI',
        playersIn: ['toni-kukoc'],
        picksIn: [],
      },
      {
        receivingTeamId: 'GSW',
        playersIn: ['larry-hughes', 'billy-owens'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHI',
        playersIn: ['john-starks', 'bruce-bowen'],
        picksIn: ['1st Rd Pick (GSW)'],
      },
    ],
    historicalImpact:
      'Sent the final remaining core scorer from Chicago’s second three-peat to Allen Iverson’s 76ers.',
    nba2kExecutionNote:
      'Execute at the Feb 2000 Trade Deadline.',
  },

  // =========================================================================
  // 2000–01 SEASON
  // =========================================================================
  {
    id: 'trade-2000-jones-mashburn',
    date: '2000-08-01',
    displayDate: 'Aug 1, 2000',
    season: '2000-01',
    title: 'Eddie Jones & Anthony Mason to Miami for Mashburn & P.J. Brown',
    significance: 'Blockbuster',
    teamsInvolved: ['MIA', 'CHA'],
    legs: [
      {
        receivingTeamId: 'MIA',
        playersIn: ['eddie-jones', 'anthony-mason', 'ricky-davis', 'dale-ellis'],
        picksIn: ['Dale Ellis (from CHA)'],
      },
      {
        receivingTeamId: 'CHA',
        playersIn: ['jamal-mashburn', 'pj-brown', 'otis-thorpe', 'rodney-buford', 'tim-james'],
        picksIn: ['Tim James, Rodney Buford'],
      },
    ],
    historicalImpact:
      'Reshaped both Eastern playoff contenders—Jamal Mashburn became Charlotte’s top scorer alongside Baron Davis.',
    nba2kExecutionNote:
      'Execute on Aug 1, 2000.',
  },
  {
    id: 'trade-2000-hill-wallace',
    date: '2000-08-03',
    displayDate: 'Aug 3, 2000',
    season: '2000-01',
    title: 'Grant Hill to Orlando for Ben Wallace & Chucky Atkins',
    significance: 'Blockbuster',
    teamsInvolved: ['ORL', 'DET'],
    legs: [
      {
        receivingTeamId: 'ORL',
        playersIn: ['grant-hill'],
        picksIn: [],
      },
      {
        receivingTeamId: 'DET',
        playersIn: ['ben-wallace', 'chucky-atkins'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Quietly handed Detroit future 4x Defensive Player of the Year Ben Wallace—the cornerstone of their 2004 title.',
    nba2kExecutionNote:
      'Execute Aug 3, 2000 via Sign-and-Trade / Trade Override.',
  },
  {
    id: 'trade-2000-mcgrady-orl',
    date: '2000-08-03',
    displayDate: 'Aug 3, 2000',
    season: '2000-01',
    title: 'Tracy McGrady Sign-and-Trade to Orlando Magic',
    significance: 'Blockbuster',
    teamsInvolved: ['ORL', 'TOR'],
    legs: [
      {
        receivingTeamId: 'ORL',
        playersIn: ['tracy-mcgrady'],
        picksIn: [],
      },
      {
        receivingTeamId: 'TOR',
        playersIn: [],
        picksIn: ['2005 1st Rd Pick (ORL)'],
      },
    ],
    historicalImpact:
      'Separated Vince Carter and Tracy McGrady as T-Mac exploded into a scoring champion in Orlando.',
    nba2kExecutionNote:
      'Execute the same day as the Grant Hill deal on Aug 3, 2000.',
  },
  {
    id: 'trade-2000-kemp-grant-3team',
    date: '2000-08-30',
    displayDate: 'Aug 30, 2000',
    season: '2000-01',
    title: 'Shawn Kemp to Portland / Brian Grant to Miami 3-Team Deal',
    significance: 'Major',
    teamsInvolved: ['POR', 'MIA', 'CLE'],
    legs: [
      {
        receivingTeamId: 'POR',
        playersIn: ['shawn-kemp', 'gary-grant'],
        picksIn: [],
      },
      {
        receivingTeamId: 'MIA',
        playersIn: ['brian-grant'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CLE',
        playersIn: ['chris-gatling', 'clarence-weatherspoon'],
        picksIn: ['1st Rd Pick (MIA)'],
      },
    ],
    historicalImpact:
      'Miami paired Brian Grant with Alonzo Mourning while Portland added Kemp to its deep frontcourt.',
    nba2kExecutionNote:
      'Use 3-Team Trade in late Aug 2000.',
  },
  {
    id: 'trade-2000-oneal-davis',
    date: '2000-08-31',
    displayDate: 'Aug 31, 2000',
    season: '2000-01',
    title: "Jermaine O'Neal to Indiana for Dale Davis",
    significance: 'Blockbuster',
    teamsInvolved: ['IND', 'POR'],
    legs: [
      {
        receivingTeamId: 'IND',
        playersIn: ['jermaine-oneal', 'joe-kleine'],
        picksIn: [],
      },
      {
        receivingTeamId: 'POR',
        playersIn: ['dale-davis'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Turned an unused Portland reserve into a multi-time All-NBA franchise star in Indiana.',
    nba2kExecutionNote:
      'Execute Aug 31, 2000. Huge long-term impact if continuing past 2002.',
  },
  {
    id: 'trade-2000-ewing-4team',
    date: '2000-09-20',
    displayDate: 'Sep 20, 2000',
    season: '2000-01',
    title: 'Patrick Ewing to Seattle & Glen Rice to Knicks (4-Team Mega-Deal)',
    significance: 'Blockbuster',
    teamsInvolved: ['SEA', 'NYK', 'LAL', 'PHX'],
    legs: [
      {
        receivingTeamId: 'SEA',
        playersIn: ['patrick-ewing'],
        picksIn: [],
      },
      {
        receivingTeamId: 'NYK',
        playersIn: ['glen-rice', 'luc-longley', 'travis-knight', 'vernon-maxwell', 'lazaro-borrell', 'vladimir-stepania'],
        picksIn: ['Lazaro Borrell, 1st Rd Pick (LAL)'],
      },
      {
        receivingTeamId: 'LAL',
        playersIn: ['horace-grant', 'chuck-person', 'greg-foster', 'emanual-davis'],
        picksIn: ['Greg Foster, Emanual Davis (from SEA)'],
      },
      {
        receivingTeamId: 'PHX',
        playersIn: ['chris-dudley'],
        picksIn: ['1st Rd Pick (NYK)'],
      },
    ],
    historicalImpact:
      'Ended Patrick Ewing’s 15-year Knicks tenure while delivering Horace Grant to the Lakers for their 2001 championship.',
    nba2kExecutionNote:
      'Because 2K allows max 3 teams per trade, execute this as two back-to-back trades (NYK/SEA/LAL 3-team first, then Dudley to PHX).',
  },
  {
    id: 'trade-2001-mutombo-phi',
    date: '2001-02-22',
    displayDate: 'Feb 22, 2001',
    season: '2000-01',
    title: 'Dikembe Mutombo to 76ers for Theo Ratliff & Toni Kukoc',
    significance: 'Blockbuster',
    teamsInvolved: ['PHI', 'ATL'],
    legs: [
      {
        receivingTeamId: 'PHI',
        playersIn: ['dikembe-mutombo', 'roshown-mcleod'],
        picksIn: ['Roshown McLeod (from ATL)'],
      },
      {
        receivingTeamId: 'ATL',
        playersIn: ['theo-ratliff', 'toni-kukoc', 'nazr-mohammed', 'pepe-sanchez'],
        picksIn: ['Pepe Sanchez (from PHI)'],
      },
    ],
    historicalImpact:
      'Defensive Player of the Year Mutombo powered Allen Iverson’s 76ers straight to the 2001 NBA Finals.',
    nba2kExecutionNote:
      'Must-do 2001 Trade Deadline blockbuster.',
  },
  {
    id: 'trade-2001-howard-dal',
    date: '2001-02-22',
    displayDate: 'Feb 22, 2001',
    season: '2000-01',
    title: 'Juwan Howard to Dallas for Christian Laettner',
    significance: 'Major',
    teamsInvolved: ['DAL', 'WAS'],
    legs: [
      {
        receivingTeamId: 'DAL',
        playersIn: ['juwan-howard', 'calvin-booth', 'obinna-ekezie'],
        picksIn: [],
      },
      {
        receivingTeamId: 'WAS',
        playersIn: ['christian-laettner', 'hubert-davis', 'loy-vaught', 'etan-thomas', 'courtney-alexander'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Mark Cuban added veteran frontcourt scoring for Dallas while Washington cleared cap space ahead of Michael Jordan’s comeback.',
    nba2kExecutionNote:
      'Execute at the Feb 22, 2001 Trade Deadline.',
  },
  {
    id: 'trade-2001-jackson-nyk',
    date: '2001-02-22',
    displayDate: 'Feb 22, 2001',
    season: '2000-01',
    title: 'Mark Jackson & Muggsy Bogues to Knicks for Chris Childs',
    significance: 'Notable',
    teamsInvolved: ['NYK', 'TOR'],
    legs: [
      {
        receivingTeamId: 'NYK',
        playersIn: ['mark-jackson', 'muggsy-bogues'],
        picksIn: [],
      },
      {
        receivingTeamId: 'TOR',
        playersIn: ['chris-childs'],
        picksIn: ['2001 1st Rd Pick (NYK)'],
      },
    ],
    historicalImpact:
      'Reunited Mark Jackson with New York while Toronto bolstered its guard rotation for the 2001 playoff clash with Philly.',
    nba2kExecutionNote:
      'Execute at the Feb 22, 2001 Trade Deadline.',
  },

  // =========================================================================
  // 2001–02 SEASON (Kidd to NJN, Bibby to SAC, Gasol/Brand Draft, Jordan Return)
  // =========================================================================
  {
    id: 'trade-2001-brand-chandler',
    date: '2001-06-27',
    displayDate: 'Jun 27, 2001',
    season: '2001-02',
    title: 'Elton Brand to Clippers for Tyson Chandler',
    significance: 'Blockbuster',
    teamsInvolved: ['LAC', 'CHI'],
    legs: [
      {
        receivingTeamId: 'LAC',
        playersIn: ['elton-brand'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CHI',
        playersIn: ['tyson-chandler', 'brian-skinner'],
        picksIn: ['Brian Skinner (from LAC)'],
      },
    ],
    historicalImpact:
      'Chicago gambled on high schooler Tyson Chandler (#2) to pair with Eddy Curry while Elton Brand became an All-Star for the Clippers.',
    nba2kExecutionNote:
      'Execute on 2001 NBA Draft Night once LAC selects #2 Tyson Chandler.',
  },
  {
    id: 'trade-2001-gasol-abdur-rahim',
    date: '2001-06-27',
    displayDate: 'Jun 27, 2001',
    season: '2001-02',
    title: 'Pau Gasol to Grizzlies for Shareef Abdur-Rahim',
    significance: 'Blockbuster',
    teamsInvolved: ['VAN', 'ATL'],
    legs: [
      {
        receivingTeamId: 'VAN',
        playersIn: ['pau-gasol', 'lorenzen-wright', 'brevin-knight'],
        picksIn: [],
      },
      {
        receivingTeamId: 'ATL',
        playersIn: ['shareef-abdur-rahim'],
        picksIn: ['2001 1st Rd Pick (VAN — Jamaal Tinsley)'],
      },
    ],
    historicalImpact:
      'Note: Vancouver relocated to Memphis for 2001-02. Pau Gasol won Rookie of the Year as Memphis’ foundational star.',
    nba2kExecutionNote:
      'Execute on 2001 Draft Night right after ATL picks #3 Pau Gasol (VAN becomes MEM in 2001-02).',
  },
  {
    id: 'trade-2001-kidd-marbury',
    date: '2001-06-28',
    displayDate: 'Jun 28, 2001',
    season: '2001-02',
    title: 'Jason Kidd to New Jersey Nets for Stephon Marbury',
    significance: 'Blockbuster',
    teamsInvolved: ['NJN', 'PHX'],
    legs: [
      {
        receivingTeamId: 'NJN',
        playersIn: ['jason-kidd', 'chris-dudley'],
        picksIn: [],
      },
      {
        receivingTeamId: 'PHX',
        playersIn: ['stephon-marbury', 'johnny-newman', 'soumaila-samake'],
        picksIn: ['Soumaila Samake (from NJN)'],
      },
    ],
    historicalImpact:
      'Overnight turnaround: Jason Kidd lifted New Jersey from 26 wins to back-to-back NBA Finals appearances (2002 & 2003).',
    nba2kExecutionNote:
      'Top priority 2001 offseason trade. Use Trade Override.',
  },
  {
    id: 'trade-2001-bibby-williams',
    date: '2001-06-28',
    displayDate: 'Jun 28, 2001',
    season: '2001-02',
    title: 'Mike Bibby to Sacramento Kings for Jason Williams',
    significance: 'Blockbuster',
    teamsInvolved: ['SAC', 'VAN'],
    legs: [
      {
        receivingTeamId: 'SAC',
        playersIn: ['mike-bibby', 'brent-price'],
        picksIn: [],
      },
      {
        receivingTeamId: 'VAN',
        playersIn: ['jason-williams', 'nick-anderson'],
        picksIn: [],
      },
    ],
    historicalImpact:
      'Completed Sacramento’s 61-win contender that pushed the Lakers to an epic 2002 Western Conference Finals.',
    nba2kExecutionNote:
      'Execute Jun 28, 2001 (VAN/MEM Grizzlies slot).',
  },
  {
    id: 'trade-2001-smith-anderson',
    date: '2001-07-25',
    displayDate: 'Jul 25, 2001',
    season: '2001-02',
    title: 'Steve Smith to San Antonio for Derek Anderson & Steve Kerr',
    significance: 'Notable',
    teamsInvolved: ['SAS', 'POR'],
    legs: [
      {
        receivingTeamId: 'SAS',
        playersIn: ['steve-smith'],
        picksIn: [],
      },
      {
        receivingTeamId: 'POR',
        playersIn: ['derek-anderson', 'steve-kerr'],
        picksIn: ['2003 2nd Rd Pick (SAS)'],
      },
    ],
    historicalImpact:
      'Gave San Antonio a veteran All-Star wing shooter for their 2002–03 runs.',
    nba2kExecutionNote:
      'Execute in late July 2001.',
  },
  {
    id: 'trade-2002-rose-artest-7player',
    date: '2002-02-19',
    displayDate: 'Feb 19, 2002',
    season: '2001-02',
    title: 'Jalen Rose to Chicago for Ron Artest, Brad Miller & Ron Mercer',
    significance: 'Blockbuster',
    teamsInvolved: ['CHI', 'IND'],
    legs: [
      {
        receivingTeamId: 'CHI',
        playersIn: ['jalen-rose', 'travis-best', 'norm-richardson'],
        picksIn: ['Norman Richardson, 2002 2nd Rd Pick (IND)'],
      },
      {
        receivingTeamId: 'IND',
        playersIn: ['ron-artest', 'brad-miller', 'ron-mercer', 'kevin-ollie'],
        picksIn: ['Kevin Ollie (from CHI)'],
      },
    ],
    historicalImpact:
      'Delivered Ron Artest and Brad Miller to Indiana, building the core of the Pacers’ mid-2000s contender.',
    nba2kExecutionNote:
      'Execute at the Feb 19, 2002 Trade Deadline.',
  },
  {
    id: 'trade-2002-van-exel-dal',
    date: '2002-02-21',
    displayDate: 'Feb 21, 2002',
    season: '2001-02',
    title: 'Nick Van Exel & Raef LaFrentz to Dallas for Juwan Howard & Tim Hardaway',
    significance: 'Blockbuster',
    teamsInvolved: ['DAL', 'DEN'],
    legs: [
      {
        receivingTeamId: 'DAL',
        playersIn: ['nick-van-exel', 'raef-lafrentz', 'avery-johnson', 'tariq-abdul-wahad'],
        picksIn: ['Tariq Abdul-Wahad (from DEN)'],
      },
      {
        receivingTeamId: 'DEN',
        playersIn: ['juwan-howard', 'tim-hardaway', 'donnell-harvey'],
        picksIn: ['Donnell Harvey, 2002 1st Rd Pick (DAL)'],
      },
    ],
    historicalImpact:
      'Loaded Dallas with high-octane scoring around Dirk Nowitzki, Steve Nash, and Michael Finley.',
    nba2kExecutionNote:
      'Execute on the Feb 21, 2002 Trade Deadline.',
  },
  {
    id: 'trade-2002-miller-miles',
    date: '2002-07-30',
    displayDate: 'Jul 30, 2002',
    season: '2001-02',
    title: 'Andre Miller to Clippers for Darius Miles',
    significance: 'Major',
    teamsInvolved: ['LAC', 'CLE'],
    legs: [
      {
        receivingTeamId: 'LAC',
        playersIn: ['andre-miller', 'bryant-stith'],
        picksIn: [],
      },
      {
        receivingTeamId: 'CLE',
        playersIn: ['darius-miles'],
        picksIn: ['Harold Jamison (from LAC)'],
      },
    ],
    historicalImpact:
      'Sent the NBA’s 2001-02 assists leader to Los Angeles while Cleveland cleared the backcourt for its 2003 rebuild.',
    nba2kExecutionNote:
      'Execute in July 2002 offseason.',
  },
  {
    id: 'trade-2002-robinson-atl',
    date: '2002-08-02',
    displayDate: 'Aug 2, 2002',
    season: '2001-02',
    title: 'Glenn Robinson to Atlanta for Toni Kukoc',
    significance: 'Major',
    teamsInvolved: ['ATL', 'MIL'],
    legs: [
      {
        receivingTeamId: 'ATL',
        playersIn: ['glenn-robinson'],
        picksIn: [],
      },
      {
        receivingTeamId: 'MIL',
        playersIn: ['toni-kukoc'],
        picksIn: ['Leon Smith, 2003 1st Rd Pick (ATL)'],
      },
    ],
    historicalImpact:
      'Closed out the 1992–2002 decade as Milwaukee broke up its Ray Allen / Glenn Robinson / Sam Cassell trio.',
    nba2kExecutionNote:
      'Execute in August 2002 offseason.',
  },
];
