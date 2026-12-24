export type Conference = 'East' | 'West';

export type Division = 'Atlantic' | 'Central' | 'Midwest' | 'Pacific' | 'Southeast' | 'Northwest' | 'Southwest';

export type SeasonId =
  // Magic vs. Bird Era (NBA 2K MyNBA Eras: 1983–1991)
  | '1983-84'
  | '1984-85'
  | '1985-86'
  | '1986-87'
  | '1987-88'
  | '1988-89'
  | '1989-90'
  | '1990-91'
  | '1991-92'
  | '1992-93'
  | '1993-94'
  | '1994-95'
  | '1995-96'
  | '1996-97'
  | '1997-98'
  | '1998-99'
  | '1999-00'
  | '2000-01'
  | '2001-02'
  // Kobe Era (NBA 2K MyNBA Eras: 2002–2010)
  | '2002-03'
  | '2003-04'
  | '2004-05'
  | '2005-06'
  | '2006-07'
  | '2007-08'
  | '2008-09'
  | '2009-10'
  // LeBron Era (NBA 2K MyNBA Eras: 2010–2016)
  | '2010-11'
  | '2011-12'
  | '2012-13'
  | '2013-14'
  | '2014-15'
  | '2015-16'
  // Steph Era (NBA 2K MyNBA Eras: 2016–17 to 2025–26)
  | '2016-17'
  | '2017-18'
  | '2018-19'
  | '2019-20'
  | '2020-21'
  | '2021-22'
  | '2022-23'
  | '2023-24'
  | '2024-25'
  | '2025-26'
  // Modern Era (the season being played, and the ones you simulate after it)
  | '2026-27'
  | `20${number}-${number}`;

export type TradeSignificance = 'Blockbuster' | 'Major' | 'Notable';

export type RetirementTier = 'Legend' | 'All-Star' | 'Veteran';

export type TradeDecisionStatus = 'pending' | 'executed' | 'skipped';

export interface Team {
  id: string; // e.g., 'CHI', 'PHX', 'TOR'
  city: string;
  name: string;
  conference: Conference;
  division: Division;
  primaryColor: string;
  secondaryColor: string;
  expansionSeason?: SeasonId; // Present for 1995 expansion teams (TOR, VAN)
  /** Conference/division from a league realignment onward (2004-05: six divisions). */
  realignment?: { from: SeasonId; conference: Conference; division: Division };
  /** Several moves in a row (1988–91 expansion teams), in season order. */
  realignments?: { from: SeasonId; conference: Conference; division: Division }[];
}

export interface Player {
  id: string;
  name: string;
  pos: 'PG' | 'SG' | 'SF' | 'PF' | 'C';
  jersey: string;
  originTeamId: string; // 1991-92 2K starting team or later draft/expansion team
  entrySeason: SeasonId; // '1991-92' for 2K Jordan Era start, later for draftees
  isStarter?: boolean; // True for authentic 1991-92 starting 5
  /** Seasons in which the player opens as a starter (eras with several bases); overrides isStarter. */
  startsIn?: SeasonId[];
  missingInDefault2K?: boolean; // True for Barkley & Reggie Miller (no default likeness rights)
  roleNote?: string;
}

export interface TradeLeg {
  receivingTeamId: string;
  playersIn: string[]; // Player IDs received by this team
  picksIn: string[]; // Draft picks / cash / rights descriptions
}

export interface HistoricalTrade {
  id: string;
  date: string; // YYYY-MM-DD for chronological sorting
  displayDate: string; // e.g., "Oct 2, 1995"
  season: SeasonId;
  title: string;
  significance: TradeSignificance;
  teamsInvolved: string[];
  legs: TradeLeg[];
  historicalImpact: string;
  nba2kExecutionNote: string;
  preTipoff1992?: boolean; // True for summer 1992 trades already reflected on 92-93 opening night
}

export interface HistoricalRetirement {
  id: string;
  playerId: string;
  date: string; // YYYY-MM-DD for chronological sorting
  displayDate: string; // e.g., "Aug 18, 1992"
  season: SeasonId;
  teamId: string; // Historical last franchise
  tier: RetirementTier;
  summary: string;
  nba2kExecutionNote: string;
}

export type SigningKind = 'free-agent' | 'waiver' | 'comeback' | 'international';

/** A historical player movement that is not a trade: free-agent signing, waiver pickup or comeback. */
export interface HistoricalSigning {
  id: string;
  playerId: string;
  date: string; // YYYY-MM-DD
  displayDate: string;
  season: SeasonId;
  fromTeamId: string | null; // last team before the signing (null = not in the league / overseas)
  toTeamId: string;
  kind: SigningKind;
  significance: TradeSignificance;
  contract?: string; // e.g. "6 years / $65M"
  summary: string;
  nba2kExecutionNote: string;
}

/** A manual roster move made in the app: release a player to free agency or sign one from the pool. */
export interface RosterMove {
  id: string;
  kind: 'release' | 'sign';
  playerId: string;
  teamId: string; // team released from, or team signed by
  createdAt: string; // ISO
  season: SeasonId;
  displayDate: string;
  basedOnSigningId?: string;
}

export interface ManualRetirement {
  playerId: string;
  season: SeasonId;
  retiredFromTeamId: string;
  displayDate: string;
  note?: string;
}

export interface CustomTrade {
  id: string;
  createdAt: string;
  displayDate: string;
  season: SeasonId;
  title: string;
  teamsInvolved: string[];
  legs: TradeLeg[];
  note: string;
  basedOnHistoricalTradeId?: string;
}

export interface LeagueLedgerState {
  activeSeason: SeasonId;
  decisions: Record<string, TradeDecisionStatus>; // historicalTradeId -> status
  decisionTimestamps: Record<string, string>;
  retirementDecisions?: Record<string, TradeDecisionStatus>; // historicalRetirementId -> status
  retirementTimestamps?: Record<string, string>;
  manualRetirements?: Record<string, ManualRetirement>; // playerId -> manual retirement
  customTrades: CustomTrade[];
  customPlayers?: Player[];
  signingDecisions?: Record<string, TradeDecisionStatus>; // historicalSigningId -> status
  signingTimestamps?: Record<string, string>;
  rosterMoves?: RosterMove[];
  usingCustomBaseRoster?: boolean;
  includePreTipoffTrades: boolean; // If user starts in June 1992 offseason instead of Oct 1992
  /** Kobe Era: 2 once the save uses the Oct 2002 start (older saves started in 2003–04). */
  kobeBaseVersion?: number;
  /** Agenda: the day the user's MyNBA save is on, per season (YYYY-MM-DD). */
  agendaDates?: Record<string, string>;
}

export interface RosterPlayerEntry {
  player: Player;
  status: 'original-2k27' | 'acquired-via-trade' | 'drafted-later' | 'signed-free-agent';
  acquiredFromTeamId?: string;
  acquiredTradeTitle?: string;
  acquiredDate?: string;
}

export interface DepartedPlayerEntry {
  player: Player;
  tradedToTeamId: string; // 'FA' when released
  via?: 'trade' | 'signing' | 'release';
  tradeTitle: string;
  tradeDate: string;
}

export interface RetiredPlayerEntry {
  player: Player;
  retiredFromTeamId: string;
  displayDate: string;
  season: SeasonId;
  source: 'historical' | 'manual';
  historicalRetirementId?: string;
}

export interface FreeAgentEntry {
  player: Player;
  previousTeamId?: string;
  since?: string; // display date
  reason: 'released' | 'unsigned';
}

export interface TeamRosterSnapshot {
  team: Team;
  activePlayers: RosterPlayerEntry[];
  departedPlayers: DepartedPlayerEntry[];
  retiredPlayers: RetiredPlayerEntry[];
  draftPicksAcquired: string[];
}
