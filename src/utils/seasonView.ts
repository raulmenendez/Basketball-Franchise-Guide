import type { EraId } from '../data/eras';
import type { SeasonId } from '../types/nba';
import { addDays } from './agenda';
import { type DatedGame, isWhole, type Voice } from './gameNews';
import type { SeasonGoal } from './goals';
import { spotsOf } from './playoffs';
import { type DatedRows, gamesOf, type LeagueTeam, placeIn, readings } from './progress';
import { conferenceOrder, gamesBehind, type SeasonStandings, type WL } from './standings';

/** Your season as it was after any number of games: its results, its record and the standings you had read by then. */

export interface TradedPlayer {
  name: string;
  ovr: number;
  /** Still plays for the team this trade sent him to. */
  there: boolean;
}
/** A trade of your team this season, real or your own. */
export interface MyTrade {
  id: string;
  day: string;
  partner: string;
  gone: TradedPlayer[];
  came: TradedPlayer[];
}

export interface SeasonInput {
  voice: Voice;
  era: EraId;
  season: SeasonId;
  me: string;
  teams: LeagueTeam[];
  /** Your games of the season, oldest first. */
  games: DatedGame[];
  /** Day your save is on. */
  day: string;
  /** Your standings as you read them, and with the results you noted since. */
  read: SeasonStandings | null;
  now: SeasonStandings | null;
  goal?: SeasonGoal;
  /** Young players on your roster; missing when their ages are not known. */
  young?: number;
  trades: MyTrade[];
}

export interface SeasonView extends Omit<SeasonInput, 'read' | 'now' | 'day'> {
  /** Games behind you: played, or before today with no result noted. */
  done: number;
  /** The place of a game in the list is its number in the season. */
  whole: boolean;
  /** Every standings you have read, oldest first; the last ones count the results you noted since. */
  tables: DatedRows[];
}

/** Days after which standings no longer say how things are. */
const FRESH = 10;

export function seasonView({ read, now, day, ...x }: SeasonInput): SeasonView {
  let done = 0;
  x.games.forEach(([d, g], i) => {
    if (d < day || g.result) done = i + 1;
  });
  const tables = readings(read);
  const mine = now?.rows[x.me];
  const last = tables[tables.length - 1];
  const noted = x.games.filter(([, g]) => g.result).pop()?.[0] ?? '';
  if (mine && !last) tables.push({ day: noted || day, rows: now!.rows });
  // Old standings with only your results on top would compare you with teams that have not played since.
  else if (mine && noted > addDays(last.day, FRESH)) tables.push({ day: noted, rows: { [x.me]: mine } });
  else if (mine && (last.rows[x.me]?.w !== mine.w || last.rows[x.me]?.l !== mine.l)) tables.push({ day: noted > last.day ? noted : last.day, rows: now!.rows });
  return { ...x, done, whole: isWhole(x.era, x.season, x.games), tables: tables.filter((y) => y.rows[x.me]) };
}

/** The standings read when you had played at most `n` games. */
export const tablesAt = (v: SeasonView, n: number): DatedRows[] =>
  v.tables.filter((x) => (v.whole ? gamesOf(x.rows[v.me]) <= n : n >= v.done || x.day <= (v.games[n]?.[0] ?? '9999')));

export interface Standing {
  day: string;
  /** 2: straight into the playoffs, 1: play-in, 0: out. */
  zone: 0 | 1 | 2;
  /** Games over the first team without a direct spot (2), or to the next step up: a direct spot (1) or the last place that keeps playing (0). */
  gap: number;
  /** Place in the conference. */
  rank: number;
}

/** Your place in some standings, once the whole conference is there and has played enough. */
export function standingIn(v: SeasonView, { day, rows }: DatedRows): Standing | undefined {
  const place = placeIn(v.teams, rows, v.season, v.me);
  if (!place) return undefined;
  const spots = spotsOf(v.teams, rows, v.season);
  const spot = spots[v.me]?.spot;
  const others = conferenceOrder(rows, v.season)[place.conference].filter((x) => x.id !== v.me);
  const mine = rows[v.me];
  const closest = (list: typeof others, distance: (wl: WL) => number) => Math.max(0, Math.min(...list.map((x) => distance(x.wl))));
  if (spot === 'in') return { day, zone: 2, rank: place.rank, gap: closest(others.filter((x) => spots[x.id]?.spot !== 'in'), (wl) => gamesBehind(mine, wl)) };
  const up = others.filter((x) => (spot ? spots[x.id]?.spot === 'in' : spots[x.id]?.spot));
  return { day, zone: spot ? 1 : 0, rank: place.rank, gap: closest(up, (wl) => gamesBehind(wl, mine)) };
}

/** Your place after `n` games, if you read the standings around then. */
export function standingAt(v: SeasonView, n: number): Standing | undefined {
  const last = tablesAt(v, n).pop();
  const game = v.games[n - 1];
  return last && game && last.day >= addDays(game[0], -FRESH) ? standingIn(v, last) : undefined;
}

export const isWin = ([, g]: DatedGame) => g.result === 'W';
export const addResult = (r: WL, game: DatedGame): WL => (isWin(game) ? { w: r.w + 1, l: r.l } : { w: r.w, l: r.l + 1 });

/** Your record after `n` games: from your results when they are all there, and if not from the last standings read by then. */
export function recordAt(v: SeasonView, n: number): WL {
  const list = v.games.slice(0, n);
  const add = (r: WL, x: DatedGame) => (x[1].result ? addResult(r, x) : r);
  const own = list.reduce(add, { w: 0, l: 0 });
  if (v.whole && list.every(([, g]) => g.result)) return own;
  const table = tablesAt(v, n).pop();
  if (!table) return own;
  const { w, l } = table.rows[v.me];
  return v.whole ? list.slice(w + l).reduce(add, { w, l }) : { w, l };
}
