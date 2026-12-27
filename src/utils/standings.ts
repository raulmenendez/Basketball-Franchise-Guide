import { useEffect, useMemo, useState } from 'react';
import type { EraId } from '../data/eras';
import { TEAMS } from '../data/era';
import { useMyTeam } from '../myTeam';
import { Conference, SeasonId } from '../types/nba';
import { addDays, postseasonStart, seasonMilestones } from './agenda';
import { teamAlignment } from './rosterEngine';
import { Game, notedGamesOf, RealGame, useGameDaySaved } from './gameDay';

/* ------------------------------------------------------------------ */
/* Saved standings: W-L of each team in your save, by season           */
/* ------------------------------------------------------------------ */

export interface WL {
  w: number;
  l: number;
  /**
   * Place in the conference when the standings were last saved. It only breaks ties: the game's
   * tiebreakers are not known, so level teams keep the order of the photo or the one you set.
   */
  tie?: number;
}

export interface SeasonStandings {
  /** W-L by team id. Teams you never read or typed are left out. */
  rows: Record<string, WL>;
  /** When they were last saved (ISO). */
  updated: string;
  /**
   * Your team's results (noted in Game Day) that these rows already count, from when they were saved:
   * results you note later are added on top (to your team and the rival), so the table follows your games.
   */
  base?: { team: string; results: NotedResults };
  /** Day your save was on when they were read (missing in the ones saved before this was noted). */
  day?: string;
  /** The ones read on other days of the season, oldest first: how each team has moved. */
  before?: Snapshot[];
}

/** The standings of a day, from best to worst, with the level teams in their order. */
export interface Snapshot {
  day: string;
  rows: [id: string, w: number, l: number][];
}

/** Results of your team by day: [rival, W or L]. */
export type NotedResults = Record<string, [string, 'W' | 'L']>;

type Stored = Record<string, SeasonStandings>;

/** The tab you left open in your league, and in the real one. */
export const STANDINGS_TAB_KEY = { mine: 'ui-standings-tab', real: 'ui-real-tab' };

/** Standings kept for a season: with more, the ones closest to another are dropped first. */
const MAX_SNAPSHOTS = 40;

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

const storeKey = (era: EraId) => `ui-standings-${era}`;
const listeners = new Set<() => void>();
const snapshots: Partial<Record<EraId, Stored>> = {};

const isWL = (v: unknown): v is WL =>
  !!v && typeof v === 'object' && Number.isFinite((v as WL).w) && Number.isFinite((v as WL).l) && (v as WL).w >= 0 && (v as WL).l >= 0;

function clean(input: unknown): Stored {
  const out: Stored = {};
  if (!input || typeof input !== 'object') return out;
  for (const [season, raw] of Object.entries(input as Record<string, unknown>)) {
    const s = raw as Partial<SeasonStandings> | null;
    if (!s || typeof s !== 'object' || !s.rows || typeof s.rows !== 'object') continue;
    const rows: Record<string, WL> = {};
    for (const [id, wl] of Object.entries(s.rows)) 
      if (isWL(wl)) rows[id] = { w: Math.round(wl.w), l: Math.round(wl.l), ...(Number.isFinite(wl.tie) ? { tie: wl.tie } : {}) };
    if (!Object.keys(rows).length) continue;
    out[season] = {
      rows,
      updated: typeof s.updated === 'string' ? s.updated : new Date().toISOString(),
    };
    if (isDay(s.day)) out[season].day = s.day;
    const older = (Array.isArray(s.before) ? s.before : []).filter((x) => x && isDay(x.day) && Array.isArray(x.rows));
    if (older.length)
      out[season].before = older.map((x) => ({ day: x.day, rows: x.rows.filter((r) => Array.isArray(r) && typeof r[0] === 'string' && isWL({ w: r[1], l: r[2] })) }));
    const base = s.base;
    if (base && typeof base.team === 'string' && base.results && typeof base.results === 'object') {
      const results: NotedResults = {};
      for (const [day, r] of Object.entries(base.results))
        if (Array.isArray(r) && typeof r[0] === 'string' && (r[1] === 'W' || r[1] === 'L')) results[day] = [r[0], r[1]];
      out[season].base = { team: base.team, results };
    }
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

/* Results you note after saving the standings move them too ------------ */

function storedMyTeam(era: EraId): string {
  try {
    return localStorage.getItem(`ui-my-team-${era}`) ?? '';
  } catch {
    return '';
  }
}

/** Your team's results in the season's games. The play-in and the playoffs do not count in the standings. */
export function notedResults(games: Record<string, Game>, team: string, season: SeasonId): NotedResults {
  const out: NotedResults = {};
  if (!team) return out;
  const milestones = seasonMilestones(season);
  const from = milestones.find((m) => m.key === 'season')?.date ?? '';
  const end = postseasonStart(season);
  for (const [day, g] of Object.entries(games)) {
    if (day >= from && day < end && g.result && g.rival !== team) out[day] = [g.rival, g.result];
  }
  return out;
}

/**
 * The saved rows plus what changed in your results since they were saved: each new win adds a W to
 * your team and an L to the rival (and the other way round); a result changed or deleted is undone.
 * Only teams already in the table move.
 */
function withNoted(s: SeasonStandings, team: string, now: NotedResults, end: string): SeasonStandings {
  if (!team || !s.base || s.base.team !== team) return s;
  // Playoff results counted by an older version are left as they were.
  const before = Object.fromEntries(Object.entries(s.base.results).filter(([day]) => day < end));
  const rows = { ...s.rows };
  let changed = false;
  const bump = (id: string, r: 'W' | 'L', by: number) => {
    const wl = rows[id];
    if (!wl) return;
    rows[id] = r === 'W' ? { ...wl, w: Math.max(0, wl.w + by) } : { ...wl, l: Math.max(0, wl.l + by) };
    changed = true;
  };
  const other = (r: 'W' | 'L') => (r === 'W' ? 'L' : 'W');
  for (const day of new Set([...Object.keys(before), ...Object.keys(now)])) {
    const was = before[day];
    const is = now[day];
    if (was && is && was[0] === is[0] && was[1] === is[1]) continue;
    if (was) {
      bump(team, was[1], -1);
      bump(was[0], other(was[1]), -1);
    }
    if (is) {
      bump(team, is[1], 1);
      bump(is[0], other(is[1]), 1);
    }
  }
  return changed ? { ...s, rows } : s;
}

/** The season as it stands now (saved rows + results noted since), ready to save again from here. */
function current(era: EraId, season: SeasonId) {
  const team = storedMyTeam(era);
  const now = notedResults(notedGamesOf(era, team), team, season);
  const saved = read(era)[season];
  return { rows: saved ? withNoted(saved, team, now, postseasonStart(season)).rows : {}, base: team ? { team, results: now } : undefined };
}

/** W-L of every team you have that season, with your results so far, read outside React. */
export const standingsNow = (era: EraId, season: SeasonId): Record<string, WL> => current(era, season).rows;

/** The standings of that season as you saved them, without the results noted since. */
export const savedStandings = (era: EraId, season: SeasonId): SeasonStandings | null => read(era)[season] ?? null;

export const subscribeStandings = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/**
 * The standings of that season (null when there are none): the W-L you saved, plus the results of
 * your team that you noted afterwards, so every view shows the same table.
 */
export function useStandings(era: EraId, season: SeasonId): SeasonStandings | null {
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  const team = useMyTeam().teamId ?? '';
  const { games } = useGameDaySaved(era, team).saved;
  const saved = read(era)[season] ?? null;
  const now = useMemo(() => notedResults(games, team, season), [games, team, season]);

  // Standings saved before results counted: from now on, results noted after today are added.
  useEffect(() => {
    if (!saved || saved.base || !team) return;
    const all = read(era);
    write(era, { ...all, [season]: { ...saved, base: { team, results: now } } });
  }, [era, season, saved, team, now]);

  return useMemo(() => (saved ? withNoted(saved, team, now, postseasonStart(season)) : null), [saved, team, now, season]);
}

/* The order of level teams --------------------------------------------- */

/** The teams with a W-L, by conference and in the order of the table. */
export function conferenceOrder(rows: Record<string, WL>, season: SeasonId): Record<Conference, { id: string; wl: WL }[]> {
  const out: Record<Conference, { id: string; wl: WL }[]> = { East: [], West: [] };
  for (const team of TEAMS) if (rows[team.id]) out[teamAlignment(team, season).conference].push({ id: team.id, wl: rows[team.id] });
  return { East: sortStandings(out.East), West: sortStandings(out.West) };
}

/** Teams of the same conference with the same W-L as this one, itself included, in the order of the table. */
export function tiedWith(rows: Record<string, WL>, season: SeasonId, id: string): { ids: string[]; first: number } {
  const wl = rows[id];
  for (const list of Object.values(conferenceOrder(rows, season))) {
    if (!wl || !list.some((x) => x.id === id)) continue;
    const level = list.filter((x) => x.wl.w === wl.w && x.wl.l === wl.l);
    return { ids: level.map((x) => x.id), first: list.indexOf(level[0]) + 1 };
  }
  return { ids: [], first: 0 };
}

/**
 * Joins the lists read from several photos (each from top to bottom) into as few as possible: two
 * photos of the same table share teams, or one starts where the other ends. A list is cut where the
 * win % goes up, because another table starts there (a photo by divisions).
 */
function joinLists(lists: string[][], rows: Record<string, WL>): string[][] {
  const pct = (id: string) => winPct(rows[id]);
  const runs: string[][] = [];
  for (const list of lists) {
    let run: string[] = [];
    for (const id of list) {
      if (run.length && pct(id) > pct(run[run.length - 1])) {
        runs.push(run);
        run = [];
      }
      run.push(id);
    }
    if (run.length) runs.push(run);
  }
  const last = (run: string[]) => run[run.length - 1];
  runs.sort((a, b) => pct(b[0]) - pct(a[0]) || pct(last(b)) - pct(last(a)));
  const out: string[][] = [];
  for (const run of runs) {
    const into = out.find((o) => run.some((id) => o.includes(id)) || pct(last(o)) >= pct(run[0]));
    if (!into) {
      out.push([...run]);
      continue;
    }
    // Each new team goes right after the one above it in its photo (or before the first one they share).
    let at = into.indexOf(run.find((id) => into.includes(id)) ?? '');
    if (at < 0) at = into.length;
    for (const id of run) {
      const known = into.indexOf(id);
      if (known < 0) into.splice(at++, 0, id);
      else at = known + 1;
    }
  }
  return out;
}

/**
 * Notes the place of every team, with the level ones in the order of these lists (each from top to
 * bottom: a photo of the table, or the order you set). Teams in no list keep the order they had.
 */
function placed(rows: Record<string, WL>, season: SeasonId, lists: string[][]): Record<string, WL> {
  const out = { ...rows };
  for (const table of Object.values(conferenceOrder(rows, season))) {
    const order = table.map((x) => x.id);
    const here = new Set(order);
    for (const list of joinLists(lists.map((l) => l.filter((id) => here.has(id))), rows)) {
      // Within each group of level teams, those in the list take the places they had among them, in its order.
      const groups = new Map<string, string[]>();
      for (const id of list) {
        const key = `${rows[id].w}-${rows[id].l}`;
        groups.set(key, [...(groups.get(key) ?? []), id]);
      }
      for (const ids of groups.values()) {
        const places = ids.map((id) => order.indexOf(id)).sort((a, b) => a - b);
        ids.forEach((id, i) => (order[places[i]] = id));
      }
    }
    order.forEach((id, i) => (out[id] = { ...rows[id], tie: i }));
  }
  return out;
}

const snapshotOf = (day: string, rows: Record<string, WL>, season: SeasonId): Snapshot => ({
  day,
  rows: Object.values(conferenceOrder(rows, season)).flat().map(({ id, wl }) => [id, wl.w, wl.l]),
});

/** The standings of the season before new ones, of this day, take their place: the ones there were join the older ones. */
function olderStandings(s: SeasonStandings | undefined, season: SeasonId, day: string | undefined): Snapshot[] | undefined {
  if (!s) return undefined;
  const byDay = new Map((s.before ?? []).map((x) => [x.day, x]));
  if (s.day) byDay.set(s.day, snapshotOf(s.day, s.rows, season));
  // Read twice on the same day, only the last ones count.
  if (day) byDay.delete(day);
  const list = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
  while (list.length > MAX_SNAPSHOTS) {
    const gap = (i: number) => Date.parse(list[i + 1].day) - Date.parse(list[i - 1].day);
    let drop = 1;
    for (let i = 2; i < list.length - 1; i++) if (gap(i) < gap(drop)) drop = i;
    list.splice(drop, 1);
  }
  return list.length ? list : undefined;
}

/** A week is far enough to compare places. */
const WEEK = 6;
/** Your standings of about a week before the last ones, if you had read them. */
export const weekBefore = (s: SeasonStandings | null): Snapshot | undefined =>
  s?.day ? (s.before ?? []).filter((x) => x.day <= addDays(s.day!, -WEEK)).pop() : undefined;

/** W-L by team of older standings, with the order of the level ones. */
export const rowsOf = (s: Snapshot): Record<string, WL> => Object.fromEntries(s.rows.map(([id, w, l], tie) => [id, { w, l, tie }]));

/**
 * Merges these W-L into the season (teams not given keep what they had, with your results so far).
 * `lists` give the order of the level teams: see `placed`. `day`: the one your save is on.
 */
export function saveStandings(era: EraId, season: SeasonId, rows: Record<string, WL>, lists: string[][] = [], day?: string) {
  const all = read(era);
  const { rows: before, base } = current(era, season);
  const next = { ...before };
  for (const [id, wl] of Object.entries(rows)) next[id] = { ...before[id], ...wl };
  const older = olderStandings(all[season], season, day);
  write(era, {
    ...all,
    [season]: {
      rows: placed(next, season, lists),
      updated: new Date().toISOString(),
      ...(base ? { base } : {}),
      ...(day ? { day } : {}),
      ...(older ? { before: older } : {}),
    },
  });
}

/** Takes one team out of the season's standings. */
export function removeStandingsTeam(era: EraId, season: SeasonId, teamId: string) {
  const all = read(era);
  if (!all[season]?.rows[teamId]) return;
  const { rows: before, base } = current(era, season);
  const rows = { ...before };
  delete rows[teamId];
  const next = { ...all };
  if (Object.keys(rows).length) next[season] = { ...all[season], rows, updated: new Date().toISOString(), base };
  else delete next[season];
  write(era, next);
}

/** Forgets the season's standings. */
export function clearSeasonStandings(era: EraId, season: SeasonId) {
  const all = { ...read(era) };
  delete all[season];
  write(era, all);
}

/** Starting an era over forgets its standings too. */
export function clearStandings(era: EraId) {
  write(era, {});
}

/** For the full backup (⚙ Export). */
export function standingsBackup(era: EraId): Stored | null {
  const all = read(era);
  return Object.keys(all).length ? all : null;
}

/** Restores a full backup (replaces what the era had). Returns false if there was nothing to restore. */
export function restoreStandingsBackup(era: EraId, input: unknown): boolean {
  const data = clean(input);
  if (!Object.keys(data).length) return false;
  write(era, data);
  return true;
}

/* ------------------------------------------------------------------ */
/* Comparison with the real NBA                                         */
/* ------------------------------------------------------------------ */

export interface RealCompare {
  /** Real W-L after the same number of games (or all real games played so far, if fewer). */
  real: WL;
  /** True when real life has played fewer games than your save: the ± is scaled. */
  partial: boolean;
  /** Your wins minus what the real team's win rate gives over your games. */
  diff: number;
}

/** How a team's W-L in your save compares with the same team in real life, game for game. */
export function compareWithReal(mine: WL, realGames: RealGame[] | undefined): RealCompare | null {
  if (!realGames) return null;
  const n = mine.w + mine.l;
  if (n === 0) return null;
  const played = realGames.filter((g) => g[3] !== undefined && g[4] !== undefined);
  if (!played.length) return null;
  const slice = played.slice(0, n);
  const w = slice.filter((g) => (g[3] as number) > (g[4] as number)).length;
  const real = { w, l: slice.length - w };
  const partial = slice.length < n;
  const diff = partial ? Math.round(mine.w - (w / slice.length) * n) : mine.w - w;
  return { real, partial, diff };
}

/** Games behind a leader (half games). */
export const gamesBehind = (leader: WL, team: WL) => (leader.w - team.w + (team.l - leader.l)) / 2;

export const winPct = (r: WL) => (r.w + r.l ? r.w / (r.w + r.l) : 0);

/** Sorted best first: win %, then wins; level teams, in the order of the photo or the one you set. */
export function sortStandings<T extends { wl: WL }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => winPct(b.wl) - winPct(a.wl) || b.wl.w - a.wl.w || a.wl.l - b.wl.l || (a.wl.tie ?? 99) - (b.wl.tie ?? 99));
}

/**
 * Lines drawn in a conference table: the last playoff seed and, from 2020-21, the play-in
 * (7th to 10th). Eight teams per conference make the playoffs since 1983-84.
 */
export function conferenceCuts(season: SeasonId): {
  direct: number;
  playIn?: number;
} {
  const start = Number(season.slice(0, 4));
  if (start >= 2020) return { direct: 6, playIn: 10 };
  return { direct: 8 };
}

/** Window event that takes the app to your league. */
export const OPEN_STANDINGS_EVENT = 'hoops:open-standings';
export const openStandings = () => window.dispatchEvent(new Event(OPEN_STANDINGS_EVENT));

/** Opens the bracket of your save, in your league. */
export function openBracket() {
  try {
    localStorage.setItem(STANDINGS_TAB_KEY.mine, 'playoffs');
  } catch {
    /* ignore */
  }
  openStandings();
}

/** A team's place in your saved standings: its W-L and its rank in the conference. */
export interface TeamStanding {
  wl: WL;
  rank: number;
  conference: Conference;
}

/** Each team's W-L and conference rank from the standings you saved (empty when there are none). */
export function useTeamStandings(era: EraId, season: SeasonId): Record<string, TeamStanding> {
  const saved = useStandings(era, season);
  if (!saved) return {};
  const out: Record<string, TeamStanding> = {};
  for (const [conference, list] of Object.entries(conferenceOrder(saved.rows, season))) {
    list.forEach((r, i) => (out[r.id] = { wl: r.wl, rank: i + 1, conference: conference as Conference }));
  }
  return out;
}

/** Drops what was read from localStorage, after a save from another device was written there. */
export function forgetStandingsCache(era: EraId) {
  delete snapshots[era];
  listeners.forEach((l) => l());
}
