import { useEffect, useState } from 'react';
import type { EraId } from '../data/eras';
import { TEAM_MAP } from '../data/era';
import { Conference, SeasonId } from '../types/nba';
import { teamAlignment } from './rosterEngine';
import type { RealGame } from './gameDay';

/* ------------------------------------------------------------------ */
/* Saved standings: W-L of each team in your save, by season           */
/* ------------------------------------------------------------------ */

export interface WL {
  w: number;
  l: number;
}

export interface SeasonStandings {
  /** W-L by team id. Teams you never read or typed are left out. */
  rows: Record<string, WL>;
  /** When they were last saved (ISO). */
  updated: string;
}

type Stored = Record<string, SeasonStandings>;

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
    for (const [id, wl] of Object.entries(s.rows)) if (isWL(wl)) rows[id] = { w: Math.round(wl.w), l: Math.round(wl.l) };
    if (Object.keys(rows).length)
      out[season] = {
        rows,
        updated: typeof s.updated === 'string' ? s.updated : new Date().toISOString(),
      };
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

/** The standings you saved for that season (null when there are none). */
export function useStandings(era: EraId, season: SeasonId): SeasonStandings | null {
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return read(era)[season] ?? null;
}

/** Merges these W-L into the season (teams not given keep what they had). */
export function saveStandings(era: EraId, season: SeasonId, rows: Record<string, WL>) {
  const all = read(era);
  const merged = { ...(all[season]?.rows ?? {}), ...rows };
  write(era, {
    ...all,
    [season]: { rows: merged, updated: new Date().toISOString() },
  });
}

/** Takes one team out of the season's standings. */
export function removeStandingsTeam(era: EraId, season: SeasonId, teamId: string) {
  const all = read(era);
  const current = all[season];
  if (!current?.rows[teamId]) return;
  const rows = { ...current.rows };
  delete rows[teamId];
  const next = { ...all };
  if (Object.keys(rows).length) next[season] = { rows, updated: new Date().toISOString() };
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

/** Sorted best first: win %, then wins. */
export function sortStandings<T extends { wl: WL }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => winPct(b.wl) - winPct(a.wl) || b.wl.w - a.wl.w || a.wl.l - b.wl.l);
}

/**
 * Lines drawn in a conference table: the last playoff seed and, from 2020-21, the play-in
 * (7th to 10th). 1983-84 sent six teams per conference to the playoffs; later, eight.
 */
export function conferenceCuts(season: SeasonId): {
  direct: number;
  playIn?: number;
} {
  const start = Number(season.slice(0, 4));
  if (start >= 2020) return { direct: 6, playIn: 10 };
  if (start <= 1983) return { direct: 6 };
  return { direct: 8 };
}

/** Window event that takes the app to the Standings tab. */
export const OPEN_STANDINGS_EVENT = 'hoops:open-standings';
export const openStandings = () => window.dispatchEvent(new Event(OPEN_STANDINGS_EVENT));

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
  const byConf: Record<string, { id: string; wl: WL }[]> = {};
  for (const [id, wl] of Object.entries(saved.rows)) {
    const team = TEAM_MAP[id];
    if (!team) continue;
    const { conference } = teamAlignment(team, season);
    (byConf[conference] ??= []).push({ id, wl });
  }
  const out: Record<string, TeamStanding> = {};
  for (const [conference, list] of Object.entries(byConf)) {
    sortStandings(list).forEach((r, i) => (out[r.id] = { wl: r.wl, rank: i + 1, conference: conference as Conference }));
  }
  return out;
}
