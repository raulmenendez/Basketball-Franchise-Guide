import { useCallback, useEffect, useSyncExternalStore, useState } from 'react';
import type { EraId } from '../data/eras';
import { Conference, SeasonId } from '../types/nba';
import { addDays, daysBetween, playoffsStart, postseasonEnd, postseasonStart } from './agenda';
import type { Game } from './gameDay';
import { conferenceCuts, sortStandings, winPct, WL } from './standings';

/**
 * Playoff bracket (Standings → Playoffs): your save's, worked out from its standings and the
 * results you note, and the real one of each season (built by scripts/build-playoffs.ts).
 *
 * Series keys: conference (E|W) + round (1-3) + place in the bracket from top to bottom, and F for
 * the Finals. In a conference series `a` is the upper team of the bracket; in the Finals, the West.
 */

export type Conf = 'E' | 'W';
export const CONFS: Conf[] = ['W', 'E'];
export const conferenceOf = (c: Conf): Conference => (c === 'E' ? 'East' : 'West');

/** Seeds from top to bottom of each half of the bracket (fixed: teams are never reseeded). */
export const SEED_SLOTS = [1, 8, 4, 5, 3, 6, 2, 7];

/* ------------------------------------------------------------------ */
/* Format of each season                                                */
/* ------------------------------------------------------------------ */

const startYear = (season: SeasonId) => Number(season.slice(0, 4));

/** From 2020–21 the 7th to 10th play for the last two seeds. */
export const hasPlayIn = (season: SeasonId) => startYear(season) >= 2020;

/** Wins needed: the first round was best of five until 2002. */
export const winsNeeded = (season: SeasonId, round: number) => (round === 1 && startYear(season) < 2002 ? 3 : 4);

/** Who hosts each game: true = the team with home-court advantage. The Finals were 2-3-2 from 1985 to 2013. */
export function homePattern(season: SeasonId, round: number): boolean[] {
  const y = startYear(season) + 1;
  if (winsNeeded(season, round) === 3) return [true, true, false, false, true];
  if (round === 4 && y >= 1985 && y <= 2013) return [true, true, false, false, false, true, true];
  return [true, true, false, false, true, false, true];
}

export interface SeedRow {
  id: string;
  division: string;
  wl: WL;
}

/**
 * The conference in seed order. Division winners were guaranteed the top places until 2015:
 * the first ones up to 2005–06, and one of the first four afterwards. Teams level on wins keep the
 * order of the standings (the app does not know the tiebreakers: the seeds can be corrected).
 */
export function seedOrder(rows: SeedRow[], season: SeasonId): string[] {
  const sorted = sortStandings(rows);
  const y = startYear(season);
  if (y >= 2015) return sorted.map((r) => r.id);
  const seen = new Set<string>();
  const winners = sorted.filter((r) => !seen.has(r.division) && seen.add(r.division));
  const rest = sorted.filter((r) => !winners.includes(r));
  if (y <= 2005) return [...winners, ...rest].map((r) => r.id);
  const top = sortStandings([...winners, ...rest.slice(0, 4 - winners.length)]);
  return [...top, ...rest.filter((r) => !top.includes(r))].map((r) => r.id);
}

/** Where a team would be if the regular season ended now. */
export interface Spot {
  /** Straight into the playoffs, or in the play-in; missing when out. */
  spot?: 'in' | 'playIn';
  /** Leads its division, in the seasons when that improved the seed (until 2014–15). */
  leader?: boolean;
}

/** Until 2014–15 the division winners had a top seed guaranteed: the last place it could be. */
export const divisionSeed = (season: SeasonId): number | null => {
  const y = startYear(season);
  return y >= 2015 ? null : y >= 2006 ? 4 : y >= 2004 ? 3 : 2;
};

/** The playoff spot of every team, by conference. */
export function spotsOf(
  teams: { id: string; conference: Conference; division: string }[],
  rows: Record<string, WL> | undefined,
  season: SeasonId,
): Record<string, Spot> {
  const out: Record<string, Spot> = {};
  const { direct, playIn } = conferenceCuts(season);
  for (const conf of ['East', 'West'] as const) {
    const list = teams
      .filter((x) => x.conference === conf && rows?.[x.id] && rows[x.id].w + rows[x.id].l > 0)
      .map((x) => ({ id: x.id, division: x.division, wl: rows![x.id] }));
    seedOrder(list, season).forEach((id, i) => {
      out[id] = i < direct ? { spot: 'in' } : playIn && i < playIn ? { spot: 'playIn' } : {};
    });
    if (divisionSeed(season) === null) continue;
    const seen = new Set<string>();
    for (const x of sortStandings(list))
      if (!seen.has(x.division)) {
        seen.add(x.division);
        out[x.id].leader = true;
      }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* What you note                                                        */
/* ------------------------------------------------------------------ */

/** Winners of the play-in games: 7th v 8th, 9th v 10th, and the game for the 8th seed. */
export interface PlayIn {
  high?: string;
  low?: string;
  last?: string;
}

export interface SeriesScore {
  a: string;
  b: string;
  x: number;
  y: number;
}

/** Final score of a playoff game between other teams (yours are in Game Day). */
export interface NotedGame {
  away: string;
  home: string;
  /** Which game of the series it is, from 1. */
  n: number;
  /** Points of the visitors and of the home team. */
  score: [number, number];
}

export interface SeasonPlayoffs {
  /**
   * Teams by seed (10 with play-in, else 8; '' = unknown). Until there is one, the bracket follows
   * the standings; they are noted with the first result or when the seeds are corrected.
   */
  seeds?: Partial<Record<Conf, string[]>>;
  /**
   * The seeds were noted along with a result, not corrected by hand: the bracket still follows the
   * standings, and these are only used when the standings no longer have all those teams.
   */
  auto?: boolean;
  /** Seeds the standings gave when you corrected yours (or chose to keep them), not to ask again. */
  seen?: Partial<Record<Conf, string[]>>;
  playIn?: Partial<Record<Conf, PlayIn>>;
  /** By series key. A score only counts while the same two teams meet in that series. */
  series?: Record<string, SeriesScore>;
  /** Games of other teams. Two teams meet in one series at most, so a game is known by them and its number. */
  games?: NotedGame[];
}

type Stored = Record<string, SeasonPlayoffs>;

const storeKey = (era: EraId) => `ui-playoffs-${era}`;
const listeners = new Set<() => void>();
const snapshots: Partial<Record<EraId, Stored>> = {};
const NOTHING: SeasonPlayoffs = {};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');

function clean(input: unknown): Stored {
  const out: Stored = {};
  if (!isObj(input)) return out;
  for (const [season, raw] of Object.entries(input)) {
    if (!isObj(raw)) continue;
    const s: SeasonPlayoffs = {};
    for (const c of CONFS) {
      const seeds = isObj(raw.seeds) ? raw.seeds[c] : undefined;
      if (Array.isArray(seeds)) (s.seeds ??= {})[c] = seeds.slice(0, 10).map(str);
      const seen = isObj(raw.seen) ? raw.seen[c] : undefined;
      if (Array.isArray(seen)) (s.seen ??= {})[c] = seen.slice(0, 10).map(str);
      const pi = isObj(raw.playIn) ? raw.playIn[c] : undefined;
      if (isObj(pi)) {
        const p: PlayIn = {};
        for (const k of ['high', 'low', 'last'] as const) if (str(pi[k])) p[k] = str(pi[k]);
        (s.playIn ??= {})[c] = p;
      }
    }
    for (const [key, v] of Object.entries(isObj(raw.series) ? raw.series : {})) {
      if (!isObj(v) || !str(v.a) || !str(v.b)) continue;
      const wins = (n: unknown) => Math.max(0, Math.min(4, Math.round(Number(n)) || 0));
      (s.series ??= {})[key] = { a: str(v.a), b: str(v.b), x: wins(v.x), y: wins(v.y) };
    }
    for (const g of Array.isArray(raw.games) ? raw.games : []) {
      if (!isObj(g) || !str(g.away) || !str(g.home) || g.away === g.home || !Array.isArray(g.score)) continue;
      const n = Number(g.n);
      const score: [number, number] = [Number(g.score[0]), Number(g.score[1])];
      if (!Number.isInteger(n) || n < 1 || n > 7 || !score.every((x) => Number.isInteger(x) && x >= 0) || score[0] === score[1]) continue;
      s.games = withGame(s.games, { away: str(g.away), home: str(g.home), n, score });
    }
    if (s.seeds && raw.auto === true) s.auto = true;
    if (Object.keys(s).length) out[season] = s;
  }
  return out;
}

function read(era: EraId): Stored {
  const cached = snapshots[era];
  if (cached) return cached;
  let stored: Stored = {};
  try {
    stored = clean(JSON.parse(localStorage.getItem(storeKey(era)) ?? 'null'));
  } catch {
    /* ignore */
  }
  snapshots[era] = stored;
  return stored;
}

function write(era: EraId, next: Stored) {
  snapshots[era] = next;
  try {
    if (Object.keys(next).length) localStorage.setItem(storeKey(era), JSON.stringify(next));
    else localStorage.removeItem(storeKey(era));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** What you noted of that season's playoffs, and how to change it. */
export function usePlayoffs(era: EraId, season: SeasonId) {
  const saved = useSyncExternalStore(subscribe, () => read(era)[season] ?? NOTHING);
  return {
    saved,
    save: (patch: Partial<SeasonPlayoffs>) => write(era, { ...read(era), [season]: { ...read(era)[season], ...patch } }),
    clear: () => {
      const next = { ...read(era) };
      delete next[season];
      write(era, next);
    },
  };
}

/** What you noted of that season's playoffs, read outside its screen. */
export const savedPlayoffs = (era: EraId, season: SeasonId): SeasonPlayoffs => read(era)[season] ?? NOTHING;

export const subscribePlayoffs = subscribe;

/** Starting an era over forgets its playoffs too. */
export const clearPlayoffs = (era: EraId) => write(era, {});

/** For the full backup (⚙ Export). */
export const playoffsBackup = (era: EraId): Stored | null => (Object.keys(read(era)).length ? read(era) : null);

/** Restores a full backup (replaces what the era had); without playoffs in it, leaves what there was. */
export function restorePlayoffsBackup(era: EraId, input: unknown) {
  const data = clean(input);
  if (Object.keys(data).length) write(era, data);
}

/** Drops what was read from localStorage, after a save from another device was written there. */
export function forgetPlayoffsCache(era: EraId) {
  delete snapshots[era];
  listeners.forEach((l) => l());
}

/* ------------------------------------------------------------------ */
/* The bracket                                                          */
/* ------------------------------------------------------------------ */

export interface Series {
  key: string;
  conf: Conf | null;
  /** 1 to 4 (the Finals). */
  round: number;
  /** Team ids; undefined while they are not known. */
  a?: string;
  b?: string;
  /** Games won by each. */
  x: number;
  y: number;
  need: number;
  winner?: string;
}

export interface Bracket {
  /** Rounds 1 to 3 of each conference. */
  rounds: Record<Conf, Series[][]>;
  final: Series;
  /** Seed of each team in its conference. */
  seedOf: Record<string, number>;
}

/** The seeds 1 to 8 once the play-in is played ('' while unknown). */
export function finalSeeds(seeds: string[], playIn: PlayIn | undefined, season: SeasonId): string[] {
  if (!hasPlayIn(season)) return Array.from({ length: 8 }, (_, i) => seeds[i] ?? '');
  const g = playInGames(seeds, playIn);
  return [...Array.from({ length: 6 }, (_, i) => seeds[i] ?? ''), g[0].winner ?? '', g[2].winner ?? ''];
}

export interface PlayInGame {
  key: keyof PlayIn;
  a?: string;
  b?: string;
  winner?: string;
}

/** The three play-in games of a conference: 7 v 8 (for the 7th seed), 9 v 10, and loser v winner. */
export function playInGames(seeds: string[], p: PlayIn = {}): [PlayInGame, PlayInGame, PlayInGame] {
  const game = (key: keyof PlayIn, a?: string, b?: string): PlayInGame => {
    const w = p[key];
    return { key, a: a || undefined, b: b || undefined, winner: w && a && b && (w === a || w === b) ? w : undefined };
  };
  const high = game('high', seeds[6], seeds[7]);
  const low = game('low', seeds[8], seeds[9]);
  const loser = high.winner && (high.winner === high.a ? high.b : high.a);
  const last = game('last', loser, low.winner);
  // From a photo of the bracket: the loser of the first game got the 8th seed, whoever won the second.
  if (loser && p.last === loser) last.winner = loser;
  return [high, low, last];
}

/** Puts the bracket together round by round from the seeds and the score of each series. */
export function buildBracket(
  seeds: Record<Conf, string[]>,
  season: SeasonId,
  scoreOf: (key: string, a: string, b: string, round: number) => [number, number] | undefined,
): Bracket {
  const seedOf: Record<string, number> = {};
  const make = (key: string, conf: Conf | null, round: number, a?: string, b?: string): Series => {
    const need = winsNeeded(season, round);
    const [x, y] = (a && b && scoreOf(key, a, b, round)) || [0, 0];
    return { key, conf, round, a, b, x, y, need, winner: x >= need ? a : y >= need ? b : undefined };
  };
  const half = (c: Conf) => {
    seeds[c].forEach((id, i) => id && (seedOf[id] = i + 1));
    let teams: (string | undefined)[] = SEED_SLOTS.map((n) => seeds[c][n - 1] || undefined);
    return [1, 2, 3].map((round) => {
      const list: Series[] = [];
      for (let i = 0; i < teams.length; i += 2) list.push(make(`${c}${round}${i / 2}`, c, round, teams[i], teams[i + 1]));
      teams = list.map((s) => s.winner);
      return list;
    });
  };
  const rounds = { W: half('W'), E: half('E') };
  return { rounds, seedOf, final: make('F', null, 4, rounds.W[2][0].winner, rounds.E[2][0].winner) };
}

export const allSeries = (b: Bracket) => [...b.rounds.W.flat(), ...b.rounds.E.flat(), b.final];

interface MyBracketInput {
  season: SeasonId;
  teams: { id: string; conference: Conference; division: string }[];
  /** W-L of your save. */
  rows?: Record<string, WL>;
  saved: SeasonPlayoffs;
  /** Your team's games in Game Day. */
  games: Record<string, Game>;
  myTeam: string | null;
}

export const conferenceRows = (teams: MyBracketInput['teams'], rows: Record<string, WL> | undefined, c: Conf): SeedRow[] =>
  teams.filter((x) => x.conference === conferenceOf(c) && rows?.[x.id]).map((x) => ({ id: x.id, division: x.division, wl: rows![x.id] }));

type SeedsInput = Pick<MyBracketInput, 'season' | 'teams' | 'rows' | 'saved'>;

/** The seeds the standings give now; the noted ones where the standings have fewer teams than those. */
export function standingsSeeds({ season, teams, rows, saved }: SeedsInput): Record<Conf, string[]> {
  const of = (c: Conf) => {
    const now = seedOrder(conferenceRows(teams, rows, c), season).slice(0, hasPlayIn(season) ? 10 : 8);
    const noted = saved.seeds?.[c];
    return noted && now.length < noted.filter(Boolean).length ? noted : now;
  };
  return { W: of('W'), E: of('E') };
}

/** Your save's seeds: the ones you corrected by hand, or else the standings. */
export function mySeeds(input: SeedsInput): Record<Conf, string[]> {
  const now = standingsSeeds(input);
  const { seeds, auto } = input.saved;
  return auto || !seeds ? now : { W: seeds.W ?? now.W, E: seeds.E ?? now.E };
}

const sameSeeds = (a: string[], b: string[]) => Array.from({ length: 10 }, (_, i) => (a[i] ?? '') === (b[i] ?? '')).every(Boolean);

/** Conferences where the seeds you have are not the ones of the standings, and you have not said to keep them. */
export function seedsBehind(input: SeedsInput): Conf[] {
  const [mine, now] = [mySeeds(input), standingsSeeds(input)];
  return CONFS.filter((c) => !sameSeeds(mine[c], now[c]) && !(input.saved.seen?.[c] && sameSeeds(input.saved.seen[c], now[c])));
}

/** Scores you typed for two teams that do not meet in this bracket: they are kept, but do not count. */
export const strayScores = (b: Bracket, saved: SeasonPlayoffs): SeriesScore[] => {
  const list = allSeries(b);
  return Object.entries(saved.series ?? {})
    .filter(([key, v]) => !list.some((s) => s.key === key && ((s.a === v.a && s.b === v.b) || (s.a === v.b && s.b === v.a))))
    .map(([, v]) => v);
};

const samePair = (g: NotedGame, a: string, b: string) => (g.away === a && g.home === b) || (g.away === b && g.home === a);

/** The games noted of a series between other teams, in order. */
export const gamesBetween = (saved: SeasonPlayoffs, a: string, b: string): NotedGame[] =>
  (saved.games ?? []).filter((g) => samePair(g, a, b)).sort((g, h) => g.n - h.n);

/** The games with one more, in place of the one those teams had with that number. */
export const withGame = (games: NotedGame[] | undefined, g: NotedGame): NotedGame[] => [
  ...(games ?? []).filter((x) => !(x.n === g.n && samePair(x, g.away, g.home))),
  g,
];

/**
 * The score of a series with the noted games that come right after it: with 1-0, game 2 counts and
 * game 4 waits for the third. A game the score already includes changes nothing.
 */
export function scoreWithGames(typed: [number, number] | undefined, list: NotedGame[], a: string, need: number): [number, number] | undefined {
  let [x, y] = typed ?? [0, 0];
  for (const g of list) {
    if (x >= need || y >= need) break;
    if (g.n !== x + y + 1) continue;
    if ((g.score[0] > g.score[1] ? g.away : g.home) === a) x++;
    else y++;
  }
  return typed || x + y ? [x, y] : undefined;
}

/** Your save's bracket: the scores and games you noted and, in your series, the games of Game Day. */
export function myBracket(input: MyBracketInput): Bracket {
  const { season, saved, games, myTeam } = input;
  const seeds = mySeeds(input);
  return buildBracket(
    { W: finalSeeds(seeds.W, saved.playIn?.W, season), E: finalSeeds(seeds.E, saved.playIn?.E, season) },
    season,
    (key, a, b, round) => {
      const v = saved.series?.[key];
      const typed: [number, number] | undefined = !v ? undefined : v.a === a && v.b === b ? [v.x, v.y] : v.a === b && v.b === a ? [v.y, v.x] : undefined;
      if (myTeam !== a && myTeam !== b) return scoreWithGames(typed, gamesBetween(saved, a, b), a, winsNeeded(season, round));
      const [w, l] = playedScore(playoffGames(games, myTeam === a ? b : a, season), winsNeeded(season, round));
      if (typed && typed[0] + typed[1] > w + l) return typed;
      return myTeam === a ? [w, l] : [l, w];
    },
  );
}

/**
 * W-L of a team in these playoffs, every round added up. With `games` (your team's), a bracket that does
 * not have them yet gives way to the results you noted. Undefined when nothing is known of that team.
 */
export function playoffRecord(b: Bracket, team: string, games: Record<string, Game> | undefined, season: SeasonId): WL | undefined {
  const total = { w: 0, l: 0 };
  for (const s of allSeries(b)) {
    if (s.a !== team && s.b !== team) continue;
    total.w += s.a === team ? s.x : s.y;
    total.l += s.a === team ? s.y : s.x;
  }
  const noted = Object.entries(games ?? {}).filter(([d, g]) => g.result && d >= playoffsStart(season) && d <= postseasonEnd(season));
  if (noted.length > total.w + total.l) {
    const w = noted.filter(([, g]) => g.result === 'W').length;
    return { w, l: noted.length - w };
  }
  return games || allSeries(b).some((s) => s.a === team || s.b === team) ? total : undefined;
}

/** Your current series: the latest one with your team in it. */
export function seriesOfTeam(b: Bracket, team: string | null): Series | undefined {
  if (!team) return undefined;
  return allSeries(b)
    .filter((s) => s.a === team || s.b === team)
    .sort((s, r) => r.round - s.round)[0];
}

/**
 * The team with home-court advantage. Until 2003 the better seed of the conference; since then,
 * and always in the Finals, the better record (undefined when it is not known).
 */
export function homeCourt(s: Series, b: Bracket, season: SeasonId, rows: Record<string, WL> | undefined): string | undefined {
  if (!s.a || !s.b) return undefined;
  const [ra, rb] = [rows?.[s.a], rows?.[s.b]];
  if ((s.round === 4 || startYear(season) >= 2003) && ra && rb && winPct(ra) !== winPct(rb)) return winPct(ra) > winPct(rb) ? s.a : s.b;
  if (s.round === 4) return undefined;
  return b.seedOf[s.a] < b.seedOf[s.b] ? s.a : s.b;
}

/* ------------------------------------------------------------------ */
/* Your series, game by game (from Game Day)                            */
/* ------------------------------------------------------------------ */

/** Your games against that rival in the playoffs, in order. */
export function playoffGames(games: Record<string, Game>, rival: string, season: SeasonId): [string, Game][] {
  const from = playoffsStart(season);
  const to = postseasonEnd(season);
  return Object.entries(games)
    .filter(([d, g]) => g.rival === rival && d >= from && d <= to)
    .sort(([a], [b]) => a.localeCompare(b));
}

/** Wins and losses of your series, up to the game that decides it. */
export function playedScore(list: [string, Game][], need: number): [number, number] {
  let w = 0;
  let l = 0;
  for (const [, g] of list) {
    if (w >= need || l >= need) break;
    if (g.result === 'W') w++;
    else if (g.result === 'L') l++;
  }
  return [w, l];
}

/** Day proposed for your next playoff game: two days after the last one you noted. */
export function nextGameDay(games: Record<string, Game>, season: SeasonId, agendaDay: string | null): string {
  const from = playoffsStart(season);
  const to = postseasonEnd(season);
  const last = Object.entries(games)
    .filter(([d, g]) => d >= from && d <= to && g.result)
    .map(([d]) => d)
    .sort()
    .pop();
  let day = last ? addDays(last, 2) : from;
  if (agendaDay && agendaDay > day && agendaDay <= to) day = agendaDay;
  while (games[day] && day < to) day = addDays(day, 1);
  return day;
}

/* ------------------------------------------------------------------ */
/* Where your team is in its playoffs (Agenda and Game Day)             */
/* ------------------------------------------------------------------ */

/**
 * The regular season is over for your team: the save's day is in the playoffs (up to the last
 * Finals day), or your last regular-season game, days before them, has its result.
 */
export function inPostseason(games: Record<string, Game>, season: SeasonId, day: string): boolean {
  const start = postseasonStart(season);
  if (day >= start) return day <= postseasonEnd(season);
  if (daysBetween(day, start) > 7) return false;
  const last = Object.keys(games)
    .filter((d) => d < start && daysBetween(d, start) <= 7)
    .sort()
    .pop();
  return Boolean(last && last <= day && games[last].result);
}

export interface UpcomingGame {
  n: number;
  day: string;
  game?: Game;
  /** It is played whatever happens in the ones before; otherwise only if the series gets there. */
  sure: boolean;
}

export interface PlayoffRun {
  /**
   * unknown: the standings do not say who plays whom yet · missed: out of the playoffs ·
   * playIn: your play-in game · playing: a series going on · waiting: for your next rival ·
   * out: eliminated · champion.
   */
  stage: 'unknown' | 'missed' | 'playIn' | 'playing' | 'waiting' | 'out' | 'champion';
  conf: Conf;
  /** Your series by round (index 0 = first round), up to the current one. */
  path: (Series | undefined)[];
  /** The current series, or the last one you played. */
  series?: Series;
  rival?: string;
  /** Games won, yours first. */
  score: [number, number];
  /** Your games of that series with a result, in order. */
  played: [string, Game][];
  /** Whether you are at home in each game of the series (undefined when it is not known). */
  home: (boolean | undefined)[];
  /** Your next game: the one in your calendar, or else a proposed day. */
  next?: { n: number; day: string; game: Game; noted: boolean };
  /**
   * The games still to come of the current series, `next` included: the ones in your calendar and,
   * after them, one every two days. No `game` until the rival is known.
   */
  upcoming: UpcomingGame[];
  /** Your play-in game. */
  playIn?: PlayInGame;
  /** Series still going on whose winner will be your next rival (or lead to it). */
  feeders: Series[];
  /** Play-in games still to be played that lead to your rival. */
  playInFeeders: PlayInGame[];
}

/** Games left without a result against a rival you no longer play: that series is over. */
function leftovers(games: Record<string, Game>, path: (Series | undefined)[], myTeam: string, season: SeasonId): string[] {
  const from = playoffsStart(season);
  const to = postseasonEnd(season);
  const done = new Set(path.flatMap((s) => (s?.winner ? [s.a === myTeam ? s.b : s.a] : [])));
  return Object.keys(games).filter((d) => d >= from && d <= to && !games[d].result && done.has(games[d].rival));
}

/** The games left of a series, from the ones noted (in order) on: every two days, on free days. */
function gamesToCome(s: Series, noted: [string, Game][], first: string, home: (boolean | undefined)[], rival: string | undefined, games: Record<string, Game>, season: SeasonId): UpcomingGame[] {
  const end = postseasonEnd(season);
  const list: UpcomingGame[] = [];
  let day = first;
  for (let i = s.x + s.y; i < home.length; i++) {
    const mine = noted[list.length];
    if (mine) day = mine[0];
    else {
      if (list.length) day = addDays(day, 2);
      while (games[day] && day <= end) day = addDays(day, 1);
    }
    if (day > end) break;
    list.push({
      n: i + 1,
      day,
      game: mine?.[1] ?? (rival ? { rival, ...(home[i] === false ? { away: true } : {}) } : undefined),
      sure: i < s.need + Math.min(s.x, s.y),
    });
  }
  return list;
}

/** Your calendar with the playoff games to come, and without the ones a finished series left unplayed. */
export function playoffCalendar(games: Record<string, Game>, run: PlayoffRun | null, myTeam: string | null, season: SeasonId): Record<string, Game> {
  if (!run || !myTeam) return games;
  const all = { ...games };
  for (const d of leftovers(games, run.path, myTeam, season)) delete all[d];
  for (const { day, game } of run.upcoming) if (game) all[day] = game;
  return all;
}

/** Series going on that decide the teams of this one. */
function feedersOf(s: Series, b: Bracket): Series[] {
  if (s.round === 1) return [];
  const from =
    s.round === 4
      ? [b.rounds.W[2][0], b.rounds.E[2][0]]
      : [0, 1].map((k) => b.rounds[s.conf!][s.round - 2][Number(s.key.slice(2)) * 2 + k]);
  return from.flatMap((f) => (f.winner ? [] : f.a && f.b ? [f] : [...feedersOf(f, b), ...(f.round === 1 ? [f] : [])]));
}

/** The series the winner of this one goes to. */
const seriesAfter = (s: Series, b: Bracket): Series | undefined =>
  s.round === 4 ? undefined : s.round === 3 ? b.final : b.rounds[s.conf!][s.round][Number(s.key.slice(2)) >> 1];

export function playoffRun(input: MyBracketInput & { myTeam: string; day: string }): PlayoffRun | null {
  const { season, teams, rows, saved, myTeam, day } = input;
  const team = teams.find((x) => x.id === myTeam);
  if (!team) return null;
  const conf: Conf = team.conference === 'East' ? 'E' : 'W';
  const seeds = mySeeds(input)[conf];
  const count = hasPlayIn(season) ? 10 : 8;
  const base = { conf, path: [], score: [0, 0] as [number, number], played: [], home: [], upcoming: [], feeders: [], playInFeeders: [] };
  if (seeds.slice(0, count).filter(Boolean).length < count) return { ...base, stage: 'unknown' };
  if (!seeds.slice(0, count).includes(myTeam)) return { ...base, stage: 'missed' };

  const b = myBracket(input);
  const pending = hasPlayIn(season) ? playInGames(seeds, saved.playIn?.[conf]).filter((g) => !g.winner && g.a && g.b) : [];
  const s = seriesOfTeam(b, myTeam);
  if (!s) {
    // Seeds 7 to 10 until they win a place: their latest play-in game.
    const mine = playInGames(seeds, saved.playIn?.[conf]).filter((g) => g.a === myTeam || g.b === myTeam).pop();
    if (mine?.winner) return { ...base, stage: 'out' };
    if (mine?.a && mine.b) return { ...base, stage: 'playIn', playIn: mine };
    return { ...base, stage: 'waiting', playInFeeders: pending.filter((g) => g.key === 'low') };
  }

  const path = [1, 2, 3, 4].map((round) => allSeries(b).find((x) => x.round === round && (x.a === myTeam || x.b === myTeam)));
  // The days a finished series left unplayed are free again.
  const games = { ...input.games };
  for (const d of leftovers(games, path, myTeam, season)) delete games[d];
  const rival = s.a === myTeam ? s.b : s.a;
  const score: [number, number] = s.a === myTeam ? [s.x, s.y] : [s.y, s.x];
  if (!rival) {
    const seedToCome = s.round === 1 ? (b.seedOf[myTeam] === 2 ? 'high' : 'last') : null;
    const before = pending.filter((g) => seedToCome === null || g.key === seedToCome || seedToCome === 'last');
    // A game you already noted, against the rival you expect, takes the place of the first ones.
    const from = playoffsStart(season);
    const noted = Object.entries(games).filter(([d, g]) => d >= from && d <= postseasonEnd(season) && !g.result).sort(([x], [y]) => x.localeCompare(y));
    const unknown = homePattern(season, s.round).map(() => undefined);
    const upcoming = gamesToCome(s, noted, nextGameDay(games, season, day), unknown, undefined, games, season);
    return { ...base, stage: 'waiting', path, series: s, upcoming, feeders: feedersOf(s, b).filter((f) => f.a && f.b), playInFeeders: s.round === 1 ? before : [] };
  }
  const list = playoffGames(games, rival, season);
  const played = list.filter(([, g]) => g.result);
  const host = homeCourt(s, b, season, rows);
  const pattern = homePattern(season, s.round);
  const home = pattern.map((x, i) => (played[i] ? !played[i][1].away : host === undefined ? undefined : x === (host === myTeam)));
  const shared = { ...base, path, series: s, rival, score, played, home };
  if (s.winner) return { ...shared, stage: s.winner !== myTeam ? 'out' : 'champion' };

  const n = s.x + s.y + 1;
  const planned = list.filter(([, g]) => !g.result);
  const upcoming = gamesToCome(s, planned, nextGameDay(games, season, day), home, rival, games, season);
  const first = upcoming[0];
  const after = seriesAfter(s, b);
  return {
    ...shared,
    stage: 'playing',
    next: first?.game && { n, day: first.day, game: first.game, noted: planned.length > 0 },
    upcoming,
    feeders: after ? feedersOf(after, b).filter((f) => f.key !== s.key && f.a && f.b) : [],
  };
}

/** What to save when a series gets a score typed by hand (0-0 forgets it); the seeds are noted with it. */
export function withSeriesScore(saved: SeasonPlayoffs, seeds: Record<Conf, string[]>, s: Series, x: number, y: number): Partial<SeasonPlayoffs> {
  const series = { ...saved.series };
  if (x + y === 0) delete series[s.key];
  else series[s.key] = { a: s.a!, b: s.b!, x, y };
  // Games after that score would add up again: they go with the score that is corrected.
  const games = saved.games?.filter((g) => g.n <= x + y || g.n > s.x + s.y || !samePair(g, s.a!, s.b!));
  return { seeds, auto: saved.seeds ? saved.auto : true, series, ...(games ? { games } : {}) };
}

/**
 * What to save when the whole bracket is read from a photo: the seeds 1 to 8 of each conference and
 * the score of each series. Seeds that are already the ones of your bracket go on following the
 * standings; the others are kept as corrected by hand. The play-in is worked out from the 7th and 8th.
 */
export function withPhoto(
  input: SeedsInput & { games: Record<string, Game>; myTeam: string | null },
  read: Record<Conf, string[]>,
  scores: Record<string, SeriesScore>,
): Partial<SeasonPlayoffs> {
  const { season, saved, games, myTeam } = input;
  const mine = mySeeds(input);
  const seeds = { ...mine };
  const playIn = { ...saved.playIn };
  let corrected = false;
  for (const c of CONFS) {
    const now = finalSeeds(mine[c], saved.playIn?.[c], season);
    const next = now.map((id, i) => read[c][i] || id);
    if (next.every((id, i) => id === now[i])) continue;
    if (!hasPlayIn(season)) {
      seeds[c] = next;
      corrected = true;
      continue;
    }
    const [high, last] = [next[6], next[7]];
    const others = mine[c].filter((id) => id && !next.includes(id));
    const fits =
      next.slice(0, 6).every((id, i) => id === mine[c][i]) && mine[c].slice(6, 8).includes(high) && mine[c].slice(6, 10).includes(last);
    if (!fits) {
      seeds[c] = [...next, others[0] ?? '', others[1] ?? ''];
      corrected = true;
    }
    const low = seeds[c].slice(8, 10).includes(last) ? last : undefined;
    playIn[c] = { ...(high ? { high } : {}), ...(low ? { low } : {}), ...(last ? { last } : {}) };
  }
  const series = { ...saved.series };
  for (const [key, v] of Object.entries(scores)) {
    const old = series[key];
    // Another pairing now: that score was of a series that is not played.
    if (old && !((old.a === v.a && old.b === v.b) || (old.a === v.b && old.b === v.a))) delete series[key];
    if (v.x + v.y === 0) continue;
    if (myTeam === v.a || myTeam === v.b) {
      // Your games of Game Day say it already.
      const round = key === 'F' ? 4 : Number(key[1]);
      const [w, l] = playedScore(playoffGames(games, myTeam === v.a ? v.b : v.a, season), winsNeeded(season, round));
      if (w + l >= v.x + v.y) continue;
    }
    series[key] = v;
  }
  return {
    seeds,
    ...(corrected ? { auto: false, seen: standingsSeeds(input) } : { auto: saved.seeds ? saved.auto : true }),
    ...(Object.keys(playIn).length ? { playIn } : {}),
    series,
  };
}

/* ------------------------------------------------------------------ */
/* Real brackets                                                        */
/* ------------------------------------------------------------------ */

interface RealPlayoffs {
  start: string;
  seeds: { East: string[]; West: string[] };
  series: Record<string, [number, number]>;
}

let realCache: Record<string, RealPlayoffs> | null = null;

/** Every real bracket, loaded on demand (null while it loads). */
function useRealPlayoffs() {
  const [all, setAll] = useState(realCache);
  useEffect(() => {
    if (all) return;
    let alive = true;
    void import('../data/playoffs/real.json').then((m) => {
      realCache = m.default as unknown as Record<string, RealPlayoffs>;
      if (alive) setAll(realCache);
    });
    return () => {
      alive = false;
    };
  }, [all]);
  return all;
}

const realBracket = (real: RealPlayoffs | undefined, season: SeasonId): Bracket | null =>
  real ? buildBracket({ E: real.seeds.East, W: real.seeds.West }, season, (key) => real.series[key]) : null;

/** The real bracket of that season; null when it has not been played yet (or while it loads). */
export function useRealBracket(season: SeasonId): Bracket | null {
  return realBracket(useRealPlayoffs()?.[season], season);
}

/** The real bracket of any season, for the screens that show them all. */
export function useRealBrackets(): (season: SeasonId) => Bracket | null {
  const all = useRealPlayoffs();
  return useCallback((season) => realBracket(all?.[season], season), [all]);
}
