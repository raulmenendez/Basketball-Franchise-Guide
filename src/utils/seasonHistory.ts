import { useEffect, useReducer, useSyncExternalStore } from 'react';
import { ERA, SEASONS, TEAMS } from '../data/era';
import type { EraId } from '../data/eras';
import awardsJson from '../data/awards/real.json';
import { Conference, Division, LeagueLedgerState, SeasonId } from '../types/nba';
import { agendaItems } from './agenda';
import { notedGamesOf, savedLineupOf, subscribeGameDay, totalRecord, typedRecordOf } from './gameDay';
import { allSeries, Bracket, conferenceRows, finalSeeds, myBracket, mySeeds, savedPlayoffs, seedOrder, seriesOfTeam, subscribePlayoffs } from './playoffs';
import type { RealTeamSeason } from './realRosters';
import { computeLeagueRosters, isTeamActiveInSeason, resolvePlayer, teamAlignment } from './rosterEngine';
import { notedResults, standingsNow, subscribeStandings, WL } from './standings';

/**
 * The seasons of your save, next to the real ones (Agenda → Seasons and Franchise). Closing a season
 * keeps how it ended (W-L, playoffs, champion, awards), what you did and the rosters as they were.
 */

/** How far a team got, from best to worst. */
export const RESULTS = ['champion', 'final', 'conf', 'semis', 'first', 'playin', 'out'] as const;
export type Result = (typeof RESULTS)[number];
/** Results that mean the team played in the playoffs proper. */
export const inPlayoffs = (r?: Result) => Boolean(r) && r !== 'playin' && r !== 'out';
export const wonConference = (r?: Result) => r === 'champion' || r === 'final';

export interface Award {
  name: string;
  /** Team he played for, when known. */
  team?: string;
}

/** How a team's season ended, in your save or in real life. */
export interface SeasonOutcome {
  w?: number;
  l?: number;
  /** Place in its conference. */
  place?: number;
  result?: Result;
  /** Team of its last series, and that series' score (the team's wins first). */
  rival?: string;
  score?: [number, number];
  /** Playoff games won and lost, when every series is known. */
  po?: WL;
  champion?: string;
  mvp?: Award;
  fmvp?: Award;
}

/** What you did that season. */
export interface SeasonMoves {
  /** Real moves you made, out of all the ones listed. */
  done: number;
  total: number;
  /** Real trades you skipped (not counting those you did in your own way). */
  skipped: number;
  /** Players who really retired and stayed in your save. */
  kept: string[];
  /** Titles of your own trades. */
  trades: string[];
  /** Free agents you signed on your own. */
  signings: number;
}

export interface SeasonRecord extends SeasonOutcome {
  team: string;
  moves: SeasonMoves;
  /** Starting five of your team when it was closed (names). */
  five: string[];
  /** Every team's players when it was closed (names). */
  rosters: Record<string, string[]>;
  note?: string;
  closedAt: string;
}

type Stored = Record<string, SeasonRecord>;

/* ------------------------------------------------------------------ */
/* Store                                                                */
/* ------------------------------------------------------------------ */

const storeKey = (era: EraId) => `ui-history-${era}`;
const listeners = new Set<() => void>();
const snapshots: Partial<Record<EraId, Stored>> = {};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.round(v)) : undefined);
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const texts = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x) : []);
const award = (v: unknown): Award | undefined => {
  const name = isObj(v) ? text(v.name) : undefined;
  if (!name) return undefined;
  const team = text((v as Record<string, unknown>).team);
  return team ? { name, team } : { name };
};

/** Drops the keys without a value, so saves stay small and comparable. */
const tidy = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

function clean(input: unknown): Stored {
  const out: Stored = {};
  if (!isObj(input)) return out;
  for (const [season, raw] of Object.entries(input)) {
    if (!/^\d{4}-\d{2}$/.test(season) || !isObj(raw) || !text(raw.team)) continue;
    const m = isObj(raw.moves) ? raw.moves : {};
    const score = Array.isArray(raw.score) ? [num(raw.score[0], 4), num(raw.score[1], 4)] : [];
    const po = isObj(raw.po) ? { w: num(raw.po.w, 28), l: num(raw.po.l, 28) } : {};
    out[season] = tidy<SeasonRecord>({
      team: text(raw.team)!,
      w: num(raw.w, 82),
      l: num(raw.l, 82),
      place: num(raw.place, 15) || undefined,
      result: RESULTS.find((r) => r === raw.result),
      rival: text(raw.rival),
      score: score[0] !== undefined && score[1] !== undefined ? [score[0], score[1]] : undefined,
      po: po.w !== undefined && po.l !== undefined ? { w: po.w, l: po.l } : undefined,
      champion: text(raw.champion),
      mvp: award(raw.mvp),
      fmvp: award(raw.fmvp),
      moves: {
        done: num(m.done, 9999) ?? 0,
        total: num(m.total, 9999) ?? 0,
        skipped: num(m.skipped, 9999) ?? 0,
        kept: texts(m.kept),
        trades: texts(m.trades),
        signings: num(m.signings, 9999) ?? 0,
      },
      five: texts(raw.five),
      rosters: isObj(raw.rosters) ? Object.fromEntries(Object.entries(raw.rosters).map(([id, list]) => [id, texts(list)])) : {},
      note: text(raw.note),
      closedAt: text(raw.closedAt) ?? new Date().toISOString(),
    });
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

/** Returns false when the device has no room left: what was saved before stays as it was. */
function write(era: EraId, next: Stored): boolean {
  try {
    if (Object.keys(next).length) localStorage.setItem(storeKey(era), JSON.stringify(next));
    else localStorage.removeItem(storeKey(era));
  } catch {
    return false;
  }
  snapshots[era] = next;
  listeners.forEach((l) => l());
  return true;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** The seasons you closed, by id. */
export const useHistory = (era: EraId) => useSyncExternalStore(subscribe, () => read(era));

export const saveSeason = (era: EraId, season: SeasonId, record: SeasonRecord) => write(era, { ...read(era), [season]: tidy(record) });

/** Opens a closed season again: it goes back to what your standings and bracket say. */
export function reopenSeason(era: EraId, season: SeasonId) {
  const next = { ...read(era) };
  delete next[season];
  write(era, next);
}

export const clearHistory = (era: EraId) => void write(era, {});

/** For the full backup (⚙ Export). */
export const historyBackup = (era: EraId): Stored | null => (Object.keys(read(era)).length ? read(era) : null);

/** Restores a full backup (replaces what the era had); without closed seasons in it, leaves what there was. */
export function restoreHistoryBackup(era: EraId, input: unknown) {
  const data = clean(input);
  if (Object.keys(data).length) write(era, data);
}

/** Drops what was read from localStorage, after a save from another device was written there. */
export function forgetHistoryCache(era: EraId) {
  delete snapshots[era];
  listeners.forEach((l) => l());
}

/** Draws again when your standings, bracket or games change (they are read outside React here). */
export function useSaveChanges(): number {
  const [n, bump] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    const offs = [subscribeStandings(bump), subscribePlayoffs(bump), subscribeGameDay(bump)];
    return () => offs.forEach((off) => void off());
  }, []);
  return n;
}

/* ------------------------------------------------------------------ */
/* How a season ended                                                   */
/* ------------------------------------------------------------------ */

export const teamsOf = (season: SeasonId): { id: string; conference: Conference; division: Division }[] =>
  TEAMS.filter((t) => isTeamActiveInSeason(t.id, season)).map((t) => ({ id: t.id, ...teamAlignment(t, season) }));

const LOST_IN: Result[] = ['first', 'semis', 'conf', 'final'];

/** The team's path through a bracket; `seeded` = every place of the bracket is known. */
function pathOf(b: Bracket, team: string, seeded: boolean): SeasonOutcome {
  const champion = b.final.winner;
  const last = seriesOfTeam(b, team);
  if (!last) return tidy({ champion, result: seeded ? ('out' as const) : undefined });
  const mine = allSeries(b).filter((s) => s.a === team || s.b === team);
  const over = Boolean(last.winner) && (last.winner !== team || last.round === 4);
  const own = (s: typeof last): [number, number] => (s.a === team ? [s.x, s.y] : [s.y, s.x]);
  const [w, l] = mine.map(own).reduce(([a, c], [x, y]) => [a + x, c + y], [0, 0]);
  if (!over) return tidy({ champion });
  return tidy({
    champion,
    result: last.winner === team ? 'champion' : LOST_IN[last.round - 1],
    rival: last.a === team ? last.b : last.a,
    score: own(last),
    po: { w, l },
  });
}

/** Your season as your standings, bracket and Game Day say (what «Close season» fills in). */
export function myOutcome(season: SeasonId, team: string): SeasonOutcome {
  const era = ERA.id;
  const teams = teamsOf(season);
  const games = notedGamesOf(era, team);
  const rows = standingsNow(era, season);
  const saved = savedPlayoffs(era, season);
  const bracket = myBracket({ season, teams, rows, saved, games, myTeam: team });
  const conf = teams.find((t) => t.id === team)?.conference;
  const c = conf === 'East' ? 'E' : 'W';

  let wl: WL | undefined = rows[team];
  if (!wl) {
    const noted = Object.values(notedResults(games, team, season));
    wl = totalRecord(typedRecordOf(era, team, season), {
      w: noted.filter(([, r]) => r === 'W').length,
      l: noted.filter(([, r]) => r === 'L').length,
    });
  }
  const played = wl.w + wl.l > 0;

  // The place only means something with the whole conference in the table (or in the seeds you fixed).
  const list = conferenceRows(teams, rows, c);
  const whole = list.length > 0 && list.length === teams.filter((t) => t.conference === conf).length;
  const seeds = mySeeds({ season, teams, rows, saved });
  const fixed = saved.seeds?.[c] ? seeds[c].indexOf(team) : -1;
  const place = fixed >= 0 ? fixed + 1 : whole ? seedOrder(list, season).indexOf(team) + 1 : 0;

  // Not in the bracket: out of it, or lost in the play-in. Only once the playoffs have results.
  const seeded = Boolean(saved.series) && (fixed >= 0 || whole) && finalSeeds(seeds[c], saved.playIn?.[c], season).every(Boolean);
  const path = pathOf(bracket, team, seeded);
  if (path.result === 'out' && seeds[c].indexOf(team) >= 6) path.result = 'playin';
  return tidy({ ...(played ? { w: wl.w, l: wl.l } : {}), place: place || undefined, ...path });
}

/** The series two teams played in the playoffs of your save that season, once it was over. */
export function playoffMeeting(season: SeasonId, team: string, rival: string): { winner: string; score: [number, number] } | undefined {
  const era = ERA.id;
  const saved = savedPlayoffs(era, season);
  if (!saved.series) return undefined;
  const bracket = myBracket({ season, teams: teamsOf(season), rows: standingsNow(era, season), saved, games: notedGamesOf(era, team), myTeam: team });
  const s = allSeries(bracket).find((x) => x.winner && [x.a, x.b].includes(team) && [x.a, x.b].includes(rival));
  return s?.winner ? { winner: s.winner, score: [Math.max(s.x, s.y), Math.min(s.x, s.y)] } : undefined;
}

const AWARDS = awardsJson as unknown as Record<string, { mvp: [string, string]; fmvp: [string, string] }>;

/** The real season of a team; null when there is no such season (or the team did not exist). */
export function realOutcome(season: SeasonId, team: string | null, real: Record<string, Pick<RealTeamSeason, 'w' | 'l'>> | undefined, bracket: Bracket | null): SeasonOutcome | null {
  const prize = AWARDS[season];
  const awards = prize ? { mvp: { name: prize.mvp[0], team: prize.mvp[1] }, fmvp: { name: prize.fmvp[0], team: prize.fmvp[1] } } : {};
  if (!team) return bracket ? tidy({ champion: bracket.final.winner, ...awards }) : null;
  const mine = real?.[team];
  if (!mine || mine.w === null || mine.l === null) return bracket ? tidy({ champion: bracket.final.winner, ...awards }) : null;
  const teams = teamsOf(season);
  const conf = teams.find((t) => t.id === team)?.conference === 'East' ? 'E' : 'W';
  const rows = Object.fromEntries(Object.entries(real).flatMap(([id, r]) => (r.w === null || r.l === null ? [] : [[id, { w: r.w, l: r.l }]])));
  const place = bracket?.seedOf[team] ?? seedOrder(conferenceRows(teams, rows, conf), season).indexOf(team) + 1;
  return tidy({ w: mine.w, l: mine.l, place: place || undefined, ...(bracket ? pathOf(bracket, team, true) : {}), ...awards });
}

/** What you did in a season: real moves made or skipped, and your own. */
export function movesOf(state: LeagueLedgerState, season: SeasonId, showAllMoves: boolean): SeasonMoves {
  const items = agendaItems(state, season, showAllMoves);
  const own = state.customTrades.filter((c) => c.season === season);
  const redone = new Set(own.map((c) => c.basedOnHistoricalTradeId).filter(Boolean));
  return {
    done: items.filter((i) => i.status === 'executed').length,
    total: items.length,
    skipped: items.filter((i) => i.kind === 'trade' && i.status === 'skipped' && !redone.has(i.id)).length,
    kept: items.flatMap((i) => (i.kind === 'retirement' && i.status === 'skipped' ? [resolvePlayer(i.move.playerId, state.customPlayers)?.name ?? ''] : [])).filter(Boolean),
    trades: own.map((c) => c.title),
    signings: (state.rosterMoves ?? []).filter((m) => m.season === season && m.kind === 'sign' && !m.basedOnSigningId).length,
  };
}

const POS = ['PG', 'SG', 'SF', 'PF', 'C'];

/** The rosters of your league that season, and your team's starting five. */
export function rostersOf(state: LeagueLedgerState, season: SeasonId, team: string): Pick<SeasonRecord, 'five' | 'rosters'> {
  const snaps = computeLeagueRosters({ ...state, activeSeason: season }, 'live');
  const rosters: Record<string, string[]> = {};
  for (const { id } of teamsOf(season)) rosters[id] = (snaps[id]?.activePlayers ?? []).map((e) => e.player.name);
  const lineup = savedLineupOf(ERA.id, team, season)?.ids.map((id) => resolvePlayer(id, state.customPlayers)?.name).filter((n): n is string => !!n) ?? [];
  const starters = (snaps[team]?.activePlayers ?? []).slice(0, 5).sort((a, b) => POS.indexOf(a.player.pos) - POS.indexOf(b.player.pos));
  return { rosters, five: lineup.length === 5 ? lineup : starters.map((e) => e.player.name) };
}

/* ------------------------------------------------------------------ */
/* All the seasons together                                             */
/* ------------------------------------------------------------------ */

export interface Totals {
  seasons: number;
  w: number;
  l: number;
  po: WL;
  playoffs: number;
  /** Seasons of each trophy. */
  rings: SeasonId[];
  conference: SeasonId[];
  /** Awards won by players of the team. */
  mvp: { name: string; season: SeasonId }[];
  fmvp: { name: string; season: SeasonId }[];
}

export function totalsOf(list: { season: SeasonId; team: string; o: SeasonOutcome }[]): Totals {
  const sum = (f: (o: SeasonOutcome) => number | undefined) => list.reduce((n, x) => n + (f(x.o) ?? 0), 0);
  const won = (k: 'mvp' | 'fmvp') => list.flatMap(({ season, team, o }) => (o[k] && o[k].team === team ? [{ name: o[k].name, season }] : []));
  return {
    seasons: list.length,
    w: sum((o) => o.w),
    l: sum((o) => o.l),
    po: { w: sum((o) => o.po?.w), l: sum((o) => o.po?.l) },
    playoffs: list.filter((x) => inPlayoffs(x.o.result)).length,
    rings: list.filter((x) => x.o.result === 'champion').map((x) => x.season),
    conference: list.filter((x) => wonConference(x.o.result)).map((x) => x.season),
    mvp: won('mvp'),
    fmvp: won('fmvp'),
  };
}

/** Longest run of titles in seasons that follow each other. */
export function titleStreak(rings: SeasonId[]): number {
  const years = rings.map((s) => Number(s.slice(0, 4))).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  years.forEach((y, i) => {
    run = i && y === years[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

export const nextSeasonOf = (season: SeasonId): SeasonId | null => {
  if (ERA.id === 'modern') {
    const y = Number(season.slice(0, 4)) + 1;
    return `${y}-${String((y + 1) % 100).padStart(2, '0')}` as SeasonId;
  }
  const i = SEASONS.findIndex((s) => s.id === season);
  return SEASONS[i + 1]?.id ?? null;
};
