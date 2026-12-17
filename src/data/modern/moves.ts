import { HistoricalRetirement, HistoricalSigning, HistoricalTrade, TradeLeg } from '../../types/nba';
import { slugify } from '../kobe/rosters2003';
import { MODERN_SIGNING_ROWS } from './rosters2026';
import { MODERN_TEAM_MAP } from './teams2026';

/**
 * NBA 2K Modern Era — moves made after Opening Night 2026 (the season is still being played, so
 * the list grows as real life does). Source: Wikipedia, "List of 2026–27 NBA season transactions".
 * Moves made after this list was written are read from that page in the browser when the user
 * enters the era (src/data/modern/live.ts). When copying one here by hand, keep its id
 * (`mo-live-{date}-{teams}`) so the decisions already made on it are kept.
 */

const leg = (receivingTeamId: string, players: string[], picksIn: string[] = []): TradeLeg => ({
  receivingTeamId,
  playersIn: players.map(slugify),
  picksIn,
});

export const MODERN_TRADES: HistoricalTrade[] = [
  {
    id: 'mo-2026-clifford-thunder',
    date: '2026-11-08',
    displayDate: 'Nov 8, 2026',
    season: '2026-27',
    title: 'Nique Clifford to Oklahoma City',
    significance: 'Notable',
    teamsInvolved: ['OKC', 'SAC'],
    legs: [leg('OKC', ['Nique Clifford']), leg('SAC', [], ['2028 2nd Rd Pick (UTA)', '2030 2nd Rd Pick (MIN)'])],
    historicalImpact: 'Oklahoma City added a young wing; Sacramento cleared a roster spot.',
    nba2kExecutionNote: 'Execute on Nov 8, 2026.',
  },
  {
    id: 'mo-2026-green-murray',
    date: '2026-12-03',
    displayDate: 'Dec 3, 2026',
    season: '2026-27',
    title: 'Jalen Green to New Orleans for Dejounte Murray',
    significance: 'Major',
    teamsInvolved: ['NOP', 'PHX'],
    legs: [
      leg('NOP', ['Jalen Green'], ['Cash']),
      leg('PHX', ['Dejounte Murray'], ['2033 2nd Rd Pick (NOP)', '2032 2nd Rd Pick swap']),
    ],
    historicalImpact: 'New Orleans bet on Green’s scoring; Phoenix took a veteran point guard to play beside Booker.',
    nba2kExecutionNote: 'Execute on Dec 3, 2026 with Trade Override ON.',
  },
  {
    id: 'mo-2026-murphy-poole-nets',
    date: '2026-12-11',
    displayDate: 'Dec 11, 2026',
    season: '2026-27',
    title: 'Trey Murphy III & Jordan Poole to Brooklyn for Michael Porter Jr. & Terance Mann',
    significance: 'Major',
    teamsInvolved: ['BKN', 'NOP'],
    legs: [
      leg('BKN', ['Trey Murphy III', 'Jordan Poole']),
      leg('NOP', ['Michael Porter Jr.', 'Terance Mann'], ['2027 2nd Rd Pick (LAL)', '2028 2nd Rd Pick (BKN)']),
    ],
    historicalImpact: 'Brooklyn landed a 26-year-old two-way wing; New Orleans added Porter’s shooting.',
    nba2kExecutionNote: 'Execute on Dec 11, 2026 with Trade Override ON.',
  },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const display = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

/** Signings worth a line of their own; the rest get a generic summary. */
const SUMMARIES: Record<string, string> = {
  'kevin-porter-jr': 'Released by Milwaukee, the scoring guard signed with Orlando in late November.',
  'cam-thomas': 'The former Nets scorer, waived by Milwaukee, joined Utah.',
  'gabe-vincent': 'The veteran guard, waived by Atlanta, signed with Sacramento.',
};

export const MODERN_SIGNINGS: HistoricalSigning[] = MODERN_SIGNING_ROWS.map((s) => {
  const playerId = slugify(s.name);
  const contract = s.twoWay ? 'Two-way contract' : s.tenDay ? '10-day contract' : undefined;
  return {
    id: `mo-sign-${s.date.slice(0, 4)}-${playerId}-${s.team.toLowerCase()}`,
    playerId,
    date: s.date,
    displayDate: display(s.date),
    season: '2026-27',
    fromTeamId: s.from,
    toTeamId: s.team,
    kind: 'free-agent',
    significance: SUMMARIES[playerId] ? 'Major' : 'Notable',
    ...(contract ? { contract } : {}),
    summary: SUMMARIES[playerId] ?? `${s.name} signed with ${MODERN_TEAM_MAP[s.team]?.name ?? s.team}${s.twoWay ? ' on a two-way contract' : ''}.`,
    nba2kExecutionNote: `Sign him from the free-agent pool${s.twoWay ? ' (two-way spot)' : ''}.`,
  };
});

/** No retirements yet: the season is in progress. */
export const MODERN_RETIREMENTS: HistoricalRetirement[] = [];
