import { normalizeName } from '../../utils/realRosters';
import { ERA_DATASETS } from '../eras';

/**
 * Modern Era rumors: headlines from Hoops Rumors and RealGM, gathered every hour by
 * scripts/build-rumors.mjs (GitHub Actions) and published on the repository's `data-rumors`
 * branch. Only the headline, its link, date and source are shown; the article opens on the
 * source's site. The last list read is kept on this device so it also shows offline.
 */
export const RUMORS_URL =
  'https://raw.githubusercontent.com/raulmenendez/NBA-2K-Eras-Franchise-Guide/data-rumors/rumors.json';
const STORAGE_KEY = 'hoops-era-modern-rumors-v1';
/** Do not ask again within this time (the list is rebuilt once an hour). */
const MIN_INTERVAL_MS = 10 * 60 * 1000;

export type RumorKind = 'trade' | 'signing' | 'injury' | 'other';

export interface Rumor {
  id: string;
  title: string;
  link: string;
  date: string; // ISO time
  source: string;
  kind: RumorKind;
  teams: string[];
  players: string[];
}

export interface RumorList {
  updatedAt: string; // when the list was built
  checkedAt?: string; // when this device last read it
  sources: string[];
  items: Rumor[];
}

export function readRumors(): RumorList | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RumorList) : null;
  } catch {
    return null;
  }
}

/** Reads the latest list (unless read a moment ago). Returns null when offline or on error. */
export async function refreshRumors(force = false): Promise<RumorList | null> {
  const prev = readRumors();
  if (!force && prev?.checkedAt && Date.now() - Date.parse(prev.checkedAt) < MIN_INTERVAL_MS) return prev;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const res = await fetch(RUMORS_URL, { cache: 'no-cache' });
    if (!res.ok) return null;
    const json = (await res.json()) as RumorList;
    if (!Array.isArray(json.items)) return null;
    const list: RumorList = { ...json, checkedAt: new Date().toISOString() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      /* storage full: still show it */
    }
    window.dispatchEvent(new Event(RUMORS_CHANGED_EVENT));
    return list;
  } catch {
    return null;
  }
}

/**
 * The app's trade that made a rumor come true: a trade on the day of the headline or within the
 * following six weeks that moves one of the players it names.
 */
export function tradeForRumor(rumor: Rumor): { tradeId: string; player: string } | null {
  if (!rumor.players.length) return null;
  const modern = ERA_DATASETS.modern;
  const wanted = new Map(rumor.players.map((n) => [normalizeName(n), n]));
  const from = rumor.date.slice(0, 10);
  const until = new Date(Date.parse(rumor.date) + 42 * 86400e3).toISOString().slice(0, 10);
  for (const trade of modern.trades) {
    if (trade.date < from || trade.date > until) continue;
    for (const leg of trade.legs) {
      for (const pid of leg.playersIn) {
        const p = modern.playerMap[pid];
        const name = p && wanted.get(normalizeName(p.name));
        if (name) return { tradeId: trade.id, player: p.name };
      }
    }
  }
  return null;
}

/**
 * The season the rumors talk about: the one being played in the real NBA. Rumors only make
 * sense there (the Modern Era's earlier seasons are history). Move it on when a new season starts.
 */
export const RUMORS_SEASON = '2026-27';

/** Whether the Rumors tab shows: Modern Era, on the season being played now. */
export function hasLiveRumors(eraId: string, season: string): boolean {
  return eraId === 'modern' && season === RUMORS_SEASON;
}

// ── New since your last look ────────────────────────────────────────────────────────────────
// The ids of the headlines already seen in Traspasos → Rumores are kept on this device, so the
// app can say how many are new (notice on entering the era, counter on the tab, «New» on cards).
const SEEN_KEY = 'hoops-era-modern-rumors-seen-v1';
/** Fired on window when the seen set or the stored list changes, so counters update. */
export const RUMORS_CHANGED_EVENT = 'hoops-era-rumors-changed';
/** The first time (nothing seen yet), only the last day's headlines count as new. */
const FIRST_LOOK_WINDOW_MS = 24 * 3600e3;

const marketItems = (list: RumorList | null) => (list?.items ?? []).filter((r) => r.kind !== 'injury');

function readSeen(): Set<string> | null {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

/** Headlines not seen yet in the Rumors tab (injury reports never count). */
export function unseenRumorIds(list: RumorList | null = readRumors()): Set<string> {
  const seen = readSeen();
  const items = marketItems(list);
  if (!seen) {
    const since = Date.now() - FIRST_LOOK_WINDOW_MS;
    return new Set(items.filter((r) => Date.parse(r.date) >= since).map((r) => r.id));
  }
  return new Set(items.filter((r) => !seen.has(r.id)).map((r) => r.id));
}

/** Marks every headline in the list as seen (called when the Rumors tab shows it). */
export function markRumorsSeen(list: RumorList | null = readRumors()) {
  const ids = (list?.items ?? []).map((r) => r.id);
  if (!ids.length) return;
  try {
    // The list only keeps two weeks, so the current ids are all that is worth remembering.
    localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  } catch {
    /* storage full: they will show as new again */
  }
  window.dispatchEvent(new Event(RUMORS_CHANGED_EVENT));
}
