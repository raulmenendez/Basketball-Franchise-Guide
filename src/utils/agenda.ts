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
  // Steph Era (2016–17 to 2025–26, real schedules) and the Modern Era (the season being played).
  '2016-17': { season: '2016-10-25', deadline: '2017-02-23', playoffs: '2017-04-15', finals: '2017-06-01' },
  '2017-18': { season: '2017-10-17', deadline: '2018-02-08', playoffs: '2018-04-14', finals: '2018-05-31' },
  '2018-19': { season: '2018-10-16', deadline: '2019-02-07', playoffs: '2019-04-13', finals: '2019-05-30' },
  // 2019–20: suspended on Mar 11, 2020 and finished in the Orlando bubble.
  '2019-20': { season: '2019-10-22', deadline: '2020-02-06', playoffs: '2020-08-17', finals: '2020-09-30' },
  // 2020–21: draft Nov 18 and free agency Nov 20, 2020; a 72-game season from Dec 22.
  '2020-21': { freeAgency: '2020-11-20', season: '2020-12-22', deadline: '2021-03-25', playoffs: '2021-05-22', finals: '2021-07-06' },
  '2021-22': { freeAgency: '2021-08-02', season: '2021-10-19', deadline: '2022-02-10', playoffs: '2022-04-16', finals: '2022-06-02' },
  '2022-23': { season: '2022-10-18', deadline: '2023-02-09', playoffs: '2023-04-15', finals: '2023-06-01' },
  '2023-24': { season: '2023-10-24', deadline: '2024-02-08', playoffs: '2024-04-20', finals: '2024-06-06' },
  '2024-25': { season: '2024-10-22', deadline: '2025-02-06', playoffs: '2025-04-19', finals: '2025-06-05' },
  '2025-26': { season: '2025-10-21', deadline: '2026-02-05', playoffs: '2026-04-18' },
  '2026-27': { season: '2026-10-20', deadline: '2027-02-11', playoffs: '2027-04-17' },
  // The rest: first day of the real playoffs (src/data/playoffs/real.json).
  '1984-85': { playoffs: '1985-04-17' },
  '1985-86': { playoffs: '1986-04-17' },
  '1986-87': { playoffs: '1987-04-23' },
  '1987-88': { playoffs: '1988-04-28' },
  '1988-89': { playoffs: '1989-04-27' },
  '1989-90': { playoffs: '1990-04-26' },
  '1990-91': { playoffs: '1991-04-25' },
  '1992-93': { playoffs: '1993-04-29' },
  '1993-94': { playoffs: '1994-04-28' },
  '1994-95': { playoffs: '1995-04-27' },
  '1995-96': { playoffs: '1996-04-25' },
  '1996-97': { playoffs: '1997-04-24' },
  '1997-98': { playoffs: '1998-04-23' },
  '1999-00': { playoffs: '2000-04-22' },
  '2000-01': { playoffs: '2001-04-21' },
  '2001-02': { playoffs: '2002-04-20' },
  '2003-04': { playoffs: '2004-04-17' },
  '2004-05': { playoffs: '2005-04-23' },
  '2005-06': { playoffs: '2006-04-22' },
  '2006-07': { playoffs: '2007-04-21' },
  '2007-08': { playoffs: '2008-04-19' },
  '2008-09': { playoffs: '2009-04-18' },
  '2009-10': { playoffs: '2010-04-17' },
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
    { key: 'season', label: 'Regular season', date: sp.season ?? (y > 2026 ? `${y}-10-20` : `${y}-11-01`), approx: !sp.season },
    { key: 'deadline', label: 'Trade deadline', date: sp.deadline ?? deadline ?? `${y + 1}-02-20`, approx: !sp.deadline && !deadline },
    { key: 'playoffs', label: 'Playoffs', date: sp.playoffs ?? `${y + 1}-04-20`, approx: !sp.playoffs },
    { key: 'finals', label: 'Finals', date: sp.finals ?? `${y + 1}-06-05`, approx: true },
  ];
}

/** Day the playoffs start in the app's calendar. */
export const playoffsStart = (season: SeasonId) => seasonMilestones(season).find((m) => m.key === 'playoffs')!.date;

/** First day after the regular season: the play-in (from 2020–21, four days before) or the playoffs. */
export const postseasonStart = (season: SeasonId) => addDays(playoffsStart(season), startYear(season) >= 2020 ? -4 : 0);

/** Last day a Finals game can be on (the 'finals' milestone is only the approximate day they start). */
export const postseasonEnd = (season: SeasonId) => addDays(seasonMilestones(season).find((m) => m.key === 'finals')!.date, 25);

/** Moves of the season that are due on `day` and not yet executed or skipped. */
export function dueCount(items: AgendaItem[], day: string) {
  return items.filter((i) => !isDecided(i.status) && isDue(i, day)).length;
}
