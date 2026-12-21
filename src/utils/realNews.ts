import { useEffect, useMemo, useState } from 'react';
import { ERA, TEAMS } from '../data/era';
import { hasLiveRumors } from '../data/modern/rumors';
import type { EraId } from '../data/eras';
import { SeasonId } from '../types/nba';
import { RealGame, useRealSchedule } from './gameDay';
import { playedCount, refreshLiveResults } from './liveResults';
import { lastPlayedDay, realTable } from './realLeague';
import { isTeamActiveInSeason, teamAlignment } from './rosterEngine';
import { sortStandings } from './standings';

/**
 * Real NBA news since your last look at Clasificación (Modern Era, season being played):
 * new real results, teams that moved up or down their conference, and the games of the coming week.
 * What you last saw is kept on this device; the cup in the navigation counts the new results.
 */

const SEEN_KEY = 'hoops-era-real-seen-v1';
const SEEN_EVENT = 'hoops-era-real-seen';

export interface RealSeen {
  /** Real games with a score when you last looked (each counted once per team, as playedCount). */
  played: number;
  /** Last day with results then. */
  day: string | null;
  /** Place of each team in its conference then. */
  places: Record<string, number>;
}

export function readRealSeen(): RealSeen | null {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? (JSON.parse(raw) as RealSeen) : null;
  } catch {
    return null;
  }
}

/** Whether the real news apply: the Modern Era season being played now. */
export const hasRealNews = (eraId: EraId, season: SeasonId) => hasLiveRumors(eraId, season);

/** Place of each team in its conference on the last day with results. */
export function conferencePlaces(schedule: Record<string, RealGame[]>, season: SeasonId): Record<string, number> {
  const day = lastPlayedDay(schedule);
  if (!day) return {};
  const lines = realTable(schedule, day);
  const out: Record<string, number> = {};
  for (const conf of ['East', 'West']) {
    const ids = new Set(
      TEAMS.filter((t) => isTeamActiveInSeason(t.id, season) && teamAlignment(t, season).conference === conf).map((t) => t.id),
    );
    sortStandings(lines.filter((l) => ids.has(l.id))).forEach((l, i) => (out[l.id] = i + 1));
  }
  return out;
}

export function snapshotOf(schedule: Record<string, RealGame[]>, season: SeasonId): RealSeen {
  return { played: playedCount(schedule), day: lastPlayedDay(schedule), places: conferencePlaces(schedule, season) };
}

export function markRealSeen(seen: RealSeen) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(SEEN_EVENT));
}

/** Real games played since `seen` (scores are in both teams' logs, so halve the count). */
export function newGamesSince(schedule: Record<string, RealGame[]>, seen: RealSeen | null): number {
  const now = playedCount(schedule);
  if (!seen) {
    // First time: only the last night's games count as new.
    const day = lastPlayedDay(schedule);
    return day ? Object.values(schedule).reduce((n, l) => n + l.filter((g) => g[0] === day && g[3] !== undefined).length, 0) / 2 : 0;
  }
  return Math.max(0, Math.round((now - seen.played) / 2));
}

/** Teams whose conference place changed since `seen`: positive = places up. */
export function placeChanges(now: Record<string, number>, seen: RealSeen | null): Record<string, number> {
  if (!seen) return {};
  const out: Record<string, number> = {};
  for (const [id, place] of Object.entries(now)) {
    const before = seen.places[id];
    if (before && before !== place) out[id] = before - place;
  }
  return out;
}

/**
 * New real results since your last look at Clasificación, for the cup in the navigation.
 * Checks the live file again when the app comes back to the foreground and every 30 minutes.
 */
export function useNewRealResults(season: SeasonId): number {
  const enabled = hasRealNews(ERA.id, season);
  const schedule = useRealSchedule(enabled ? ERA.id : ('none' as EraId), season);
  const [seen, setSeen] = useState(readRealSeen);
  useEffect(() => {
    if (!enabled) return;
    const onSeen = () => setSeen(readRealSeen());
    const check = () => void refreshLiveResults();
    const onVisible = () => document.visibilityState === 'visible' && check();
    window.addEventListener(SEEN_EVENT, onSeen);
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(check, 30 * 60 * 1000);
    return () => {
      window.removeEventListener(SEEN_EVENT, onSeen);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [enabled]);
  return useMemo(() => (enabled && schedule ? newGamesSince(schedule, seen) : 0), [enabled, schedule, seen]);
}

export interface UpcomingGame {
  day: string;
  away: string;
  home: string;
}

/** Real games not played yet in the 7 days from `from` (each once, from the visiting team's log). */
export function upcomingWeek(schedule: Record<string, RealGame[]>, from: string): UpcomingGame[] {
  const end = addDays(from, 6);
  const out: UpcomingGame[] = [];
  for (const [id, list] of Object.entries(schedule))
    for (const g of list) if (g[2] === 1 && g[0] >= from && g[0] <= end && g[3] === undefined) out.push({ day: g[0], away: id, home: g[1] });
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.home.localeCompare(b.home));
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Today on this device, as YYYY-MM-DD. */
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
