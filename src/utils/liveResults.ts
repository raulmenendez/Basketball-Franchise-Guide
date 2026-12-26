import type { GameDetail } from './gameDay';

/**
 * Real results of the Modern Era season in progress, refreshed every 3 hours by
 * scripts/build-real-results.mjs (GitHub Actions, Wikipedia game logs, CC BY-SA 4.0) and published
 * on the repository's `data-results` branch. The app ships a copy from its last build; this file
 * brings newer days without a new version. The last file read is kept on this device for offline use.
 */
export const LIVE_RESULTS_KEY = 'modern:2026-27';
export const LIVE_RESULTS_URL =
  'https://raw.githubusercontent.com/raulmenendez/Basketball-Franchise-Guide/data-results/schedule-modern-2026-27.json';
const STORAGE_KEY = 'hoops-era-modern-results-v1';
/** Do not ask again within this time (the file is rebuilt every 3 hours). */
const MIN_INTERVAL_MS = 30 * 60 * 1000;
export const LIVE_RESULTS_EVENT = 'hoops-era-live-results';

type Game = [string, string, number, number?, number?, ([string, number, number?, number?] | null)?, GameDetail?];
export interface LiveResults {
  updatedAt: string;
  lastDay?: string;
  checkedAt?: string;
  teams: Record<string, Game[]>;
}

export function readLiveResults(): LiveResults | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LiveResults) : null;
  } catch {
    return null;
  }
}

/** Games with a score, counted once per team. */
export const playedCount = (teams: Record<string, Game[]>) =>
  Object.values(teams).reduce((n, list) => n + list.filter((g) => g[3] !== undefined).length, 0);

let pending: Promise<LiveResults | null> | null = null;

/** Reads the latest file (unless read a moment ago). Null when offline or on error. */
export function refreshLiveResults(): Promise<LiveResults | null> {
  const prev = readLiveResults();
  if (prev?.checkedAt && Date.now() - Date.parse(prev.checkedAt) < MIN_INTERVAL_MS) return Promise.resolve(prev);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(null);
  pending ??= (async () => {
    try {
      const res = await fetch(LIVE_RESULTS_URL, { cache: 'no-cache' });
      if (!res.ok) return null;
      const json = (await res.json()) as LiveResults;
      if (!json.teams || typeof json.teams !== 'object') return null;
      const live: LiveResults = { ...json, checkedAt: new Date().toISOString() };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(live));
      } catch {
        /* storage full: still use it */
      }
      window.dispatchEvent(new Event(LIVE_RESULTS_EVENT));
      return live;
    } catch {
      return null;
    } finally {
      pending = null;
    }
  })();
  return pending;
}
