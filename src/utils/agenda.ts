import { ERA, HISTORICAL_RETIREMENTS, HISTORICAL_SIGNINGS, HISTORICAL_TRADES } from '../data/era';
import { areSigningsReady, isSeasonReady } from '../data/eras';
import { DRAFT_DATES } from '../data/draft';
import { isMoveShown } from '../data/keyMoves';
import { HistoricalRetirement, HistoricalSigning, HistoricalTrade, LeagueLedgerState, SeasonId, TradeDecisionStatus } from '../types/nba';

/**
 * Agenda: the season's historical moves laid out by real date, so the user can say what day their
 * MyNBA save is on and see what is overdue, due today and coming next.
 */

export type AgendaItem =
  | { kind: 'trade'; id: string; date: string; displayDate: string; move: HistoricalTrade; status?: TradeDecisionStatus }
  | { kind: 'signing'; id: string; date: string; displayDate: string; move: HistoricalSigning; status?: TradeDecisionStatus }
  | { kind: 'retirement'; id: string; date: string; displayDate: string; move: HistoricalRetirement; status?: TradeDecisionStatus };

export const isDecided = (status: TradeDecisionStatus | undefined) => status === 'executed' || status === 'skipped';

/** Every listed historical move of a season, oldest first, with the save's decision on it. */
export function agendaItems(state: LeagueLedgerState, season: SeasonId, showAllMoves: boolean): AgendaItem[] {
  if (!isSeasonReady(ERA, season)) return [];
  const items: AgendaItem[] = [
    ...HISTORICAL_TRADES.filter((m) => m.season === season && isMoveShown(m.id, showAllMoves)).map(
      (m): AgendaItem => ({ kind: 'trade', id: m.id, date: m.date, displayDate: m.displayDate, move: m, status: state.decisions[m.id] })
    ),
    ...(areSigningsReady(ERA, season)
      ? HISTORICAL_SIGNINGS.filter((m) => m.season === season && isMoveShown(m.id, showAllMoves)).map(
          (m): AgendaItem => ({ kind: 'signing', id: m.id, date: m.date, displayDate: m.displayDate, move: m, status: state.signingDecisions?.[m.id] })
        )
      : []),
    ...HISTORICAL_RETIREMENTS.filter((m) => m.season === season && isMoveShown(m.id, showAllMoves)).map(
      (m): AgendaItem => ({ kind: 'retirement', id: m.id, date: m.date, displayDate: m.displayDate, move: m, status: state.retirementDecisions?.[m.id] })
    ),
  ];
  const order = { trade: 0, signing: 1, retirement: 2 } as const;
  return items.sort((a, b) => a.date.localeCompare(b.date) || order[a.kind] - order[b.kind]);
}

/** The day the save is on for a season, if the user has set it. */
export const agendaDateOf = (state: LeagueLedgerState, season: SeasonId = state.activeSeason) =>
  state.agendaDates?.[season];

/** A move is due once its real date is on or before the save's day. */
export const isDue = (item: { date: string }, day: string) => item.date.slice(0, 10) <= day;

// ---------- Dates ----------

const toDate = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`);
export const isoOf = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return isoOf(d);
};
export const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);

const startYear = (season: SeasonId) => Number(season.slice(0, 4));

/** First and last day of a season in the app: from the draft before it to the last move filed under it. */
export function seasonWindow(season: SeasonId, items: AgendaItem[]): { start: string; end: string } {
  const y = startYear(season);
  const draft = DRAFT_DATES[y] ?? `${y}-06-25`;
  const first = items[0]?.date.slice(0, 10);
  const last = items[items.length - 1]?.date.slice(0, 10);
  const start = first && first < draft ? first : draft;
  const defaultEnd = `${y + 1}-06-30`;
  const end = last && last > defaultEnd ? last : defaultEnd;
  return { start, end };
}

export interface Milestone {
  key: 'draft' | 'freeAgency' | 'season' | 'deadline' | 'playoffs' | 'finals';
  label: string; // English source text, translated by the view
  date: string;
  /** Only the month is reliable: the view shows "nov" instead of "1 nov". */
  approx: boolean;
}

/** Seasons whose calendar was not the usual one (1998-99 lockout). */
const SPECIAL: Record<string, Partial<Record<Milestone['key'], string>>> = {
  // First season of each era: exact, from the real schedule Game Day loads.
  '1983-84': { season: '1983-10-28', playoffs: '1984-04-17' },
  '1991-92': { season: '1991-11-01', playoffs: '1992-04-23' },
  '2002-03': { season: '2002-10-29', playoffs: '2003-04-19' },
  '2010-11': { season: '2010-10-26', deadline: '2011-02-24', playoffs: '2011-04-16', finals: '2011-05-31' },
  // LeBron Era: 2011 lockout (free agency on Dec 9, 66-game season from Christmas Day), then the usual calendar.
  '2011-12': { freeAgency: '2011-12-09', season: '2011-12-25', deadline: '2012-03-15', playoffs: '2012-04-28', finals: '2012-06-12' },
  '2012-13': { season: '2012-10-30', deadline: '2013-02-21', playoffs: '2013-04-20', finals: '2013-06-06' },
  '2013-14': { season: '2013-10-29', deadline: '2014-02-20', playoffs: '2014-04-19', finals: '2014-06-05' },
  '2014-15': { season: '2014-10-28', deadline: '2015-02-19', playoffs: '2015-04-18', finals: '2015-06-04' },
  '2015-16': { season: '2015-10-27', deadline: '2016-02-18', playoffs: '2016-04-16', finals: '2016-06-02' },
  // Modern Era: 2022–23 to 2025–26 (real schedules) and the season being played (dates announced by the NBA).
  '2022-23': { season: '2022-10-18', deadline: '2023-02-09', playoffs: '2023-04-15' },
  '2023-24': { season: '2023-10-24', deadline: '2024-02-08', playoffs: '2024-04-20' },
  '2024-25': { season: '2024-10-22', deadline: '2025-02-06', playoffs: '2025-04-19' },
  '2025-26': { season: '2025-10-21', deadline: '2026-02-05', playoffs: '2026-04-18' },
  '2026-27': { season: '2026-10-20', deadline: '2027-02-11', playoffs: '2027-04-17' },
  '1998-99': { season: '1999-02-05', playoffs: '1999-05-08', finals: '1999-06-25' },
};

/**
 * Season phases for the date picker and the progress rail. Draft night is exact; the trade
 * deadline is the day of the last mid-season trade on record (it is almost always deadline day);
 * the rest are approximate starts of each phase.
 */
export function seasonMilestones(season: SeasonId): Milestone[] {
  const y = startYear(season);
  const sp = SPECIAL[season] ?? {};
  const midTrades = HISTORICAL_TRADES.filter(
    (m) => m.season === season && m.date >= `${y + 1}-01-15` && m.date <= `${y + 1}-03-31`
  ).map((m) => m.date.slice(0, 10));
  const deadline = midTrades.length ? midTrades.sort()[midTrades.length - 1] : null;
  return [
    { key: 'draft', label: 'Draft', date: DRAFT_DATES[y] ?? `${y}-06-25`, approx: !DRAFT_DATES[y] },
    { key: 'freeAgency', label: 'Free agency', date: sp.freeAgency ?? `${y}-07-01`, approx: false },
    { key: 'season', label: 'Regular season', date: sp.season ?? `${y}-11-01`, approx: !sp.season },
    { key: 'deadline', label: 'Trade deadline', date: sp.deadline ?? deadline ?? `${y + 1}-02-20`, approx: !sp.deadline && !deadline },
    { key: 'playoffs', label: 'Playoffs', date: sp.playoffs ?? `${y + 1}-04-20`, approx: !sp.playoffs },
    { key: 'finals', label: 'Finals', date: sp.finals ?? `${y + 1}-06-05`, approx: true },
  ];
}

/** Moves of the season that are due on `day` and not yet executed or skipped. */
export function dueCount(items: AgendaItem[], day: string) {
  return items.filter((i) => !isDecided(i.status) && isDue(i, day)).length;
}
