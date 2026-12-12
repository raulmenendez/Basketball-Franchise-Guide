import { HistoricalRetirement } from '../types/nba';

export const HISTORICAL_RETIREMENTS: HistoricalRetirement[] = [
  // =========================================================================
  // 1991–92 SEASON
  // =========================================================================
  {
    id: 'ret-1991-magic-johnson',
    playerId: 'magic-johnson',
    date: '1991-11-07',
    displayDate: 'Nov 7, 1991',
    season: '1991-92',
    teamId: 'LAL',
    tier: 'Legend',
    summary:
      'Announced his initial retirement on Nov 7, 1991 after testing HIV-positive (still won 1992 All-Star MVP and Olympic Gold before briefly returning in 1995–96).',
    nba2kExecutionNote:
      'Optional for Year 1: keep Magic active if you want him in 1991–92, or Mark Retired to match his Nov 1991 departure (you can Restore him when you reach 1995–96).',
  },
  {
    id: 'ret-1992-walter-davis',
    playerId: 'walter-davis',
    date: '1992-05-01',
    displayDate: 'May 1992',
    season: '1991-92',
    teamId: 'DEN',
    tier: 'Veteran',
    summary:
      'Six-time All-Star shooting guard wrapped up his 15-year NBA career after his 1991–92 reserve stint in Denver.',
    nba2kExecutionNote:
      'Let Walter Davis retire in the 1992 offseason or release/retire him from Denver if MyNBA keeps him signed.',
  },

  // =========================================================================
  // 1992 OFFSEASON
  // =========================================================================
  {
    id: 'ret-1992-larry-bird',
    playerId: 'larry-bird',
    date: '1992-08-18',
    displayDate: 'Aug 18, 1992',
    season: '1992-93',
    teamId: 'BOS',
    tier: 'Legend',
    summary:
      'Three-time NBA Champion and three-time MVP officially retired following the 1992 Barcelona Dream Team due to chronic back pain.',
    nba2kExecutionNote:
      'If CPU doesn’t retire Bird in the 1992 offseason, either adjust his MyNBA age/retirement override or remove him from Boston’s 1992–93 active roster.',
  },

  // =========================================================================
  // 1992–93 SEASON
  // =========================================================================
  {
    id: 'ret-1993-kevin-mchale',
    playerId: 'kevin-mchale',
    date: '1993-05-05',
    displayDate: 'May 1993',
    season: '1992-93',
    teamId: 'BOS',
    tier: 'Legend',
    summary:
      'Hall of Fame Celtics forward announced his retirement right after Boston’s 1993 first-round playoff series against Charlotte.',
    nba2kExecutionNote:
      'Retire McHale during the 1993 offseason so Boston enters 1993–94 rebuilding around their young core.',
  },
  {
    id: 'ret-1993-bernard-king',
    playerId: 'bernard-king',
    date: '1993-05-15',
    displayDate: 'May 1993',
    season: '1992-93',
    teamId: 'NJN',
    tier: 'All-Star',
    summary:
      'Four-time All-Star scorer played his final NBA campaign in 1992–93 before stepping away after persistent knee injuries.',
    nba2kExecutionNote:
      'Mark Retired at the conclusion of the 1992–93 season.',
  },
  {
    id: 'ret-1993-mark-eaton',
    playerId: 'mark-eaton',
    date: '1993-06-01',
    displayDate: 'Jun 1993',
    season: '1992-93',
    teamId: 'UTA',
    tier: 'All-Star',
    summary:
      'Two-time Defensive Player of the Year retired after 11 seasons anchoring Utah’s paint alongside Stockton and Malone.',
    nba2kExecutionNote:
      'Retire Mark Eaton following the 1993 playoffs (Utah later traded for Felton Spencer to replace him at center).',
  },
  {
    id: 'ret-1993-drazen-petrovic',
    playerId: 'drazen-petrovic',
    date: '1993-06-07',
    displayDate: 'Jun 7, 1993',
    season: '1992-93',
    teamId: 'NJN',
    tier: 'All-Star',
    summary:
      'All-NBA Third Team guard tragically passed away in June 1993 following his breakout 22.3 PPG season for New Jersey.',
    nba2kExecutionNote:
      'For strict historical accuracy after 1992–93, remove/retire Petrović from New Jersey’s 1993–94 roster (or Skip to play an alternate timeline).',
  },
  {
    id: 'ret-1993-reggie-lewis',
    playerId: 'reggie-lewis',
    date: '1993-07-27',
    displayDate: 'Jul 27, 1993',
    season: '1992-93',
    teamId: 'BOS',
    tier: 'All-Star',
    summary:
      'Celtics captain and 1992 All-Star tragically passed away in July 1993 after collapsing during an offseason workout.',
    nba2kExecutionNote:
      'For strict historical accuracy after 1992–93, remove/retire Lewis from Boston’s 1993–94 roster (or Skip for an alternate Celtics timeline).',
  },

  // =========================================================================
  // 1993–94 SEASON
  // =========================================================================
  {
    id: 'ret-1993-michael-jordan-baseball',
    playerId: 'michael-jordan',
    date: '1993-10-06',
    displayDate: 'Oct 6, 1993',
    season: '1993-94',
    teamId: 'CHI',
    tier: 'Legend',
    summary:
      'Following Chicago’s first three-peat, Jordan shocked the sports world by retiring on Oct 6, 1993 to pursue minor-league baseball before returning in March 1995.',
    nba2kExecutionNote:
      'Mark Retired before 1993–94 Opening Night (or stash him in Free Agency / low minutes in 2K), then click Undo Retired in March 1995 for his "I’m Back" return.',
  },
  {
    id: 'ret-1993-bill-laimbeer',
    playerId: 'bill-laimbeer',
    date: '1993-11-30',
    displayDate: 'Nov 30, 1993',
    season: '1993-94',
    teamId: 'DET',
    tier: 'All-Star',
    summary:
      'Four-time All-Star center retired 11 games into the 1993–94 season, closing the curtain on Detroit’s Bad Boys frontcourt.',
    nba2kExecutionNote:
      'Retire Laimbeer in late November 1993 during Year 3.',
  },
  {
    id: 'ret-1994-isiah-thomas',
    playerId: 'isiah-thomas',
    date: '1994-05-11',
    displayDate: 'May 11, 1994',
    season: '1993-94',
    teamId: 'DET',
    tier: 'Legend',
    summary:
      'Twelve-time All-Star and 1990 Finals MVP retired after tearing his Achilles tendon late in the 1993–94 season.',
    nba2kExecutionNote:
      'Retire Isiah Thomas after the 1993–94 season so Grant Hill takes over as Detroit’s franchise cornerstone.',
  },
  {
    id: 'ret-1994-rolando-blackman',
    playerId: 'rolando-blackman',
    date: '1994-06-01',
    displayDate: 'Jun 1994',
    season: '1993-94',
    teamId: 'NYK',
    tier: 'All-Star',
    summary:
      'Four-time All-Star guard wrapped up his final NBA campaign in 1993–94 during New York’s Finals run.',
    nba2kExecutionNote:
      'Mark Retired after the 1994 NBA Finals.',
  },
  {
    id: 'ret-1994-fat-lever',
    playerId: 'fat-lever',
    date: '1994-06-15',
    displayDate: 'Jun 1994',
    season: '1993-94',
    teamId: 'DAL',
    tier: 'All-Star',
    summary:
      'All-NBA triple-double guard retired following the 1993–94 season with Dallas.',
    nba2kExecutionNote:
      'Mark Retired in the 1994 offseason.',
  },
  {
    id: 'ret-1994-john-paxson',
    playerId: 'john-paxson',
    date: '1994-08-22',
    displayDate: 'Aug 22, 1994',
    season: '1993-94',
    teamId: 'CHI',
    tier: 'Veteran',
    summary:
      'Three-time NBA Champion guard (famous for his 1993 Finals Game 6 winner) retired in August 1994 and joined Chicago’s coaching staff.',
    nba2kExecutionNote:
      'Mark Retired in August 1994 ahead of 1994–95.',
  },
  {
    id: 'ret-1994-larry-nance',
    playerId: 'larry-nance',
    date: '1994-09-15',
    displayDate: 'Sep 1994',
    season: '1993-94',
    teamId: 'CLE',
    tier: 'All-Star',
    summary:
      'Three-time All-Star and inaugural Dunk Contest champion retired following the 1993–94 season.',
    nba2kExecutionNote:
      'Retire Larry Nance in the 1994 offseason.',
  },

  // =========================================================================
  // 1994–95 SEASON
  // =========================================================================
  {
    id: 'ret-1994-james-worthy',
    playerId: 'james-worthy',
    date: '1994-11-10',
    displayDate: 'Nov 10, 1994',
    season: '1994-95',
    teamId: 'LAL',
    tier: 'Legend',
    summary:
      'Seven-time All-Star and 1988 Finals MVP retired early in the 1994–95 season due to lingering knee injuries.',
    nba2kExecutionNote:
      'Retire Big Game James in November 1994 as the Lakers transition to Nick Van Exel and Eddie Jones.',
  },
  {
    id: 'ret-1995-moses-malone',
    playerId: 'moses-malone',
    date: '1995-05-01',
    displayDate: 'May 1995',
    season: '1994-95',
    teamId: 'SAS',
    tier: 'Legend',
    summary:
      'Three-time NBA MVP closed out his 21-season pro career after serving as David Robinson’s veteran backup in 1994–95.',
    nba2kExecutionNote:
      'Mark Retired at the end of the 1994–95 season.',
  },
  {
    id: 'ret-1995-bill-cartwright',
    playerId: 'bill-cartwright',
    date: '1995-05-15',
    displayDate: 'May 1995',
    season: '1994-95',
    teamId: 'SEA',
    tier: 'Veteran',
    summary:
      'Starting center for Chicago’s first three-peat retired after spending his final season (1994–95) in Seattle.',
    nba2kExecutionNote:
      'Mark Retired after the 1994–95 season.',
  },
  {
    id: 'ret-1995-manute-bol',
    playerId: 'manute-bol',
    date: '1995-05-20',
    displayDate: 'May 1995',
    season: '1994-95',
    teamId: 'PHI',
    tier: 'Veteran',
    summary:
      'Two-time NBA blocks leader concluded his final NBA season in 1994–95.',
    nba2kExecutionNote:
      'Mark Retired after 1994–95.',
  },

  // =========================================================================
  // 1995–96 SEASON
  // =========================================================================
  {
    id: 'ret-1996-magic-johnson-final',
    playerId: 'magic-johnson',
    date: '1996-05-14',
    displayDate: 'May 14, 1996',
    season: '1995-96',
    teamId: 'LAL',
    tier: 'Legend',
    summary:
      'After returning for 32 games in 1995–96, Magic Johnson retired permanently in May 1996 before the Lakers acquired Shaq and Kobe.',
    nba2kExecutionNote:
      'Retire Magic after the 1996 Playoffs so Los Angeles clears cap space for Shaquille O’Neal.',
  },
  {
    id: 'ret-1996-brad-daugherty',
    playerId: 'brad-daugherty',
    date: '1996-06-01',
    displayDate: 'Jun 1996',
    season: '1995-96',
    teamId: 'CLE',
    tier: 'All-Star',
    summary:
      'Five-time All-Star Cavaliers center officially retired in June 1996 after missing two full seasons with chronic back problems.',
    nba2kExecutionNote:
      'Mark Retired in June 1996.',
  },
  {
    id: 'ret-1996-doc-rivers',
    playerId: 'doc-rivers',
    date: '1996-06-15',
    displayDate: 'Jun 1996',
    season: '1995-96',
    teamId: 'SAS',
    tier: 'All-Star',
    summary:
      '1988 All-Star point guard retired after finishing his playing days with San Antonio in 1995–96.',
    nba2kExecutionNote:
      'Mark Retired after the 1995–96 season.',
  },
  {
    id: 'ret-1996-alvin-robertson',
    playerId: 'alvin-robertson',
    date: '1996-05-01',
    displayDate: 'May 1996',
    season: '1995-96',
    teamId: 'TOR',
    tier: 'All-Star',
    summary:
      'Former Defensive Player of the Year played his final NBA season in 1995–96 during Toronto’s expansion debut.',
    nba2kExecutionNote:
      'Mark Retired after 1995–96.',
  },

  // =========================================================================
  // 1996–97 SEASON
  // =========================================================================
  {
    id: 'ret-1997-byron-scott',
    playerId: 'byron-scott',
    date: '1997-05-15',
    displayDate: 'May 1997',
    season: '1996-97',
    teamId: 'LAL',
    tier: 'Veteran',
    summary:
      'Three-time Showtime champion wrapped up his final NBA season mentoring rookie Kobe Bryant on the 1996–97 Lakers.',
    nba2kExecutionNote:
      'Mark Retired after the 1997 Playoffs.',
  },
  {
    id: 'ret-1997-robert-parish',
    playerId: 'robert-parish',
    date: '1997-08-25',
    displayDate: 'Aug 1997',
    season: '1996-97',
    teamId: 'CHI',
    tier: 'Legend',
    summary:
      'The Chief retired after 21 seasons and an NBA-record 1,611 games played, winning a fourth championship ring with the 1997 Bulls.',
    nba2kExecutionNote:
      'Mark Retired in August 1997 following the 1997 Finals.',
  },

  // =========================================================================
  // 1997–98 SEASON
  // =========================================================================
  {
    id: 'ret-1998-clyde-drexler',
    playerId: 'clyde-drexler',
    date: '1998-06-01',
    displayDate: 'Jun 1998',
    season: '1997-98',
    teamId: 'HOU',
    tier: 'Legend',
    summary:
      'Ten-time All-Star and 1995 NBA Champion retired after the 1997–98 season to become head coach at the University of Houston.',
    nba2kExecutionNote:
      'Retire Drexler in the 1998 offseason before Houston acquires Scottie Pippen.',
  },
  {
    id: 'ret-1998-tom-chambers',
    playerId: 'tom-chambers',
    date: '1998-06-05',
    displayDate: 'Jun 1998',
    season: '1997-98',
    teamId: 'PHI',
    tier: 'All-Star',
    summary:
      'Four-time All-Star forward concluded his career after a brief final run in 1997–98.',
    nba2kExecutionNote:
      'Mark Retired in June 1998.',
  },
  {
    id: 'ret-1998-spud-webb',
    playerId: 'spud-webb',
    date: '1998-06-10',
    displayDate: 'Jun 1998',
    season: '1997-98',
    teamId: 'ORL',
    tier: 'Veteran',
    summary:
      '1986 Slam Dunk Champion ended his 12-year NBA career following the 1997–98 season.',
    nba2kExecutionNote:
      'Mark Retired in June 1998.',
  },

  // =========================================================================
  // 1998–99 SEASON
  // =========================================================================
  {
    id: 'ret-1999-michael-jordan-second',
    playerId: 'michael-jordan',
    date: '1999-01-13',
    displayDate: 'Jan 13, 1999',
    season: '1998-99',
    teamId: 'CHI',
    tier: 'Legend',
    summary:
      'After completing Chicago’s second three-peat in 1998, Jordan retired for a second time during the 1999 lockout (returning with Washington in Oct 2001).',
    nba2kExecutionNote:
      'Mark Retired at the start of the 1998–99 lockout season; if you simulate his 2001 Wizards comeback, Restore him and move him to Washington.',
  },
  {
    id: 'ret-1999-buck-williams',
    playerId: 'buck-williams',
    date: '1999-01-27',
    displayDate: 'Jan 27, 1999',
    season: '1998-99',
    teamId: 'NYK',
    tier: 'All-Star',
    summary:
      'Three-time All-Star power forward retired in January 1999 after 17 seasons of elite rebounding and defense.',
    nba2kExecutionNote:
      'Mark Retired in January 1999.',
  },
  {
    id: 'ret-1999-mark-price',
    playerId: 'mark-price',
    date: '1999-02-12',
    displayDate: 'Feb 12, 1999',
    season: '1998-99',
    teamId: 'ORL',
    tier: 'All-Star',
    summary:
      'Four-time All-Star and 50–40–90 point guard officially announced his retirement in February 1999.',
    nba2kExecutionNote:
      'Mark Retired in February 1999.',
  },
  {
    id: 'ret-1999-dominique-wilkins',
    playerId: 'dominique-wilkins',
    date: '1999-05-15',
    displayDate: 'May 1999',
    season: '1998-99',
    teamId: 'ORL',
    tier: 'Legend',
    summary:
      'Nine-time All-Star and Hall of Fame scorer played his final NBA games in 1998–99 alongside his brother Gerald in Orlando.',
    nba2kExecutionNote:
      'Mark Retired after the 1998–99 season.',
  },
  {
    id: 'ret-1999-joe-dumars',
    playerId: 'joe-dumars',
    date: '1999-06-01',
    displayDate: 'Jun 1999',
    season: '1998-99',
    teamId: 'DET',
    tier: 'Legend',
    summary:
      'Six-time All-Star and 1989 Finals MVP retired after 14 seasons—all with Detroit—before stepping into the Pistons front office.',
    nba2kExecutionNote:
      'Retire Joe Dumars after the 1999 Playoffs.',
  },

  // =========================================================================
  // 1999–00 SEASON
  // =========================================================================
  {
    id: 'ret-2000-dennis-rodman',
    playerId: 'dennis-rodman',
    date: '2000-03-10',
    displayDate: 'Mar 2000',
    season: '1999-00',
    teamId: 'DAL',
    tier: 'Legend',
    summary:
      'Seven-time rebounding champion and five-time NBA Champion played his final NBA games during a brief 1999–00 stint in Dallas.',
    nba2kExecutionNote:
      'Mark Retired in March 2000.',
  },
  {
    id: 'ret-2000-charles-barkley',
    playerId: 'charles-barkley',
    date: '2000-04-19',
    displayDate: 'Apr 19, 2000',
    season: '1999-00',
    teamId: 'HOU',
    tier: 'Legend',
    summary:
      '1993 NBA MVP and 11-time All-Star retired after returning for one final emotional basket on April 19, 2000 following a ruptured quad tendon.',
    nba2kExecutionNote:
      'Mark Retired at the end of the 1999–00 season.',
  },
  {
    id: 'ret-2000-jeff-hornacek',
    playerId: 'jeff-hornacek',
    date: '2000-05-16',
    displayDate: 'May 16, 2000',
    season: '1999-00',
    teamId: 'UTA',
    tier: 'All-Star',
    summary:
      'Sharpshooting Utah guard retired immediately following the Jazz’s 2000 Western Conference Semifinals exit.',
    nba2kExecutionNote:
      'Mark Retired after May 2000.',
  },
  {
    id: 'ret-2000-rik-smits',
    playerId: 'rik-smits',
    date: '2000-09-25',
    displayDate: 'Sep 2000',
    season: '1999-00',
    teamId: 'IND',
    tier: 'All-Star',
    summary:
      'The Dunking Dutchman retired after helping Indiana reach the 2000 NBA Finals, ending 12 seasons with the Pacers.',
    nba2kExecutionNote:
      'Mark Retired in September 2000 ahead of Indiana’s Jermaine O’Neal era.',
  },

  // =========================================================================
  // 2000–01 SEASON
  // =========================================================================
  {
    id: 'ret-2001-chris-mullin',
    playerId: 'chris-mullin',
    date: '2001-05-01',
    displayDate: 'May 2001',
    season: '2000-01',
    teamId: 'GSW',
    tier: 'Legend',
    summary:
      'Five-time All-Star and Dream Team forward retired after returning to Golden State for his 16th and final NBA season.',
    nba2kExecutionNote:
      'Mark Retired after the 2000–01 season.',
  },
  {
    id: 'ret-2001-ac-green',
    playerId: 'ac-green',
    date: '2001-05-10',
    displayDate: 'May 2001',
    season: '2000-01',
    teamId: 'MIA',
    tier: 'All-Star',
    summary:
      'NBA Iron Man (1,192 consecutive games played) retired following the 2000–01 season with Miami.',
    nba2kExecutionNote:
      'Mark Retired after 2000–01.',
  },
  {
    id: 'ret-2001-sam-perkins',
    playerId: 'sam-perkins',
    date: '2001-05-20',
    displayDate: 'May 2001',
    season: '2000-01',
    teamId: 'IND',
    tier: 'Veteran',
    summary:
      'Smooth stretch forward wrapped up a 17-year career after playing his final season with Indiana in 2000–01.',
    nba2kExecutionNote:
      'Mark Retired after 2000–01.',
  },

  // =========================================================================
  // 2001–02 SEASON
  // =========================================================================
  {
    id: 'ret-2002-dan-majerle',
    playerId: 'dan-majerle',
    date: '2002-05-01',
    displayDate: 'May 2002',
    season: '2001-02',
    teamId: 'PHX',
    tier: 'All-Star',
    summary:
      'Three-time All-Star "Thunder Dan" retired after returning to Phoenix for one last season in 2001–02.',
    nba2kExecutionNote:
      'Mark Retired after the 2001–02 season.',
  },
  {
    id: 'ret-2002-john-starks',
    playerId: 'john-starks',
    date: '2002-05-10',
    displayDate: 'May 2002',
    season: '2001-02',
    teamId: 'UTA',
    tier: 'All-Star',
    summary:
      '1994 All-Star and 1997 Sixth Man of the Year played his final NBA season with Utah in 2001–02.',
    nba2kExecutionNote:
      'Mark Retired after the 2002 Playoffs.',
  },
  {
    id: 'ret-2002-mitch-richmond',
    playerId: 'mitch-richmond',
    date: '2002-07-01',
    displayDate: 'Jul 2002',
    season: '2001-02',
    teamId: 'LAL',
    tier: 'Legend',
    summary:
      'Six-time All-Star and Hall of Fame scorer retired on top after winning the 2002 NBA championship with Los Angeles.',
    nba2kExecutionNote:
      'Mark Retired after the 2002 NBA Finals.',
  },
  {
    id: 'ret-2002-patrick-ewing',
    playerId: 'patrick-ewing',
    date: '2002-09-17',
    displayDate: 'Sep 17, 2002',
    season: '2001-02',
    teamId: 'ORL',
    tier: 'Legend',
    summary:
      'Eleven-time All-Star and Knicks icon officially announced his retirement in September 2002 after playing 2001–02 in Orlando.',
    nba2kExecutionNote:
      'Mark Retired in September 2002.',
  },
  {
    id: 'ret-2002-hakeem-olajuwon',
    playerId: 'hakeem-olajuwon',
    date: '2002-11-09',
    displayDate: 'Nov 9, 2002',
    season: '2001-02',
    teamId: 'TOR',
    tier: 'Legend',
    summary:
      'Two-time Finals MVP and 1994 NBA MVP retired following his final 2001–02 season in Toronto.',
    nba2kExecutionNote:
      'Mark Retired at the conclusion of 2001–02.',
  },
];
