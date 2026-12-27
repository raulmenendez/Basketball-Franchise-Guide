/**
 * Cloud sync of your saves between devices (Firebase: Google sign-in + Firestore).
 *
 * The app keeps saving everything in localStorage exactly as before; this module watches the keys
 * that make up each era's save and mirrors them to users/{uid}/saves/{eraId}:
 *  - a change on this device is uploaded a moment later;
 *  - a change made on another device is written into localStorage and the era is reloaded
 *    (CLOUD_APPLIED_EVENT), with a notice.
 * The first time a device meets the cloud and both have a different save of an era, nothing is
 * overwritten: the person chooses which one to keep (`conflict`).
 * Logos (IndexedDB) and display preferences stay on each device.
 */
import { useSyncExternalStore } from 'react';
import { ERA_DATASETS, ERA_ORDER, EraId } from '../data/eras';
import { forgetGameDayCache } from '../utils/gameDay';
import { forgetPlayoffsCache } from '../utils/playoffs';
import { forgetGoalsCache, goalsKey } from '../utils/goals';
import { forgetHistoryCache } from '../utils/seasonHistory';
import { forgetStandingsCache } from '../utils/standings';
import { FIREBASE_CONFIG } from './config';
import type { CloudClient, CloudSave, CloudUser } from './firebaseClient';

export type SyncStatus = 'off' | 'signed-out' | 'connecting' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncState {
  status: SyncStatus;
  user: CloudUser | null;
  /** Time of the last upload or download. */
  lastSync: number | null;
  /** English source text of the last problem (translated by the UI). */
  error: string | null;
  /** Eras whose save differs between this device and the cloud, waiting for a choice. */
  conflict: { era: EraId; cloudAt: number }[] | null;
}

/** Fired on window with detail { era } after a save from another device was written here. */
export const CLOUD_APPLIED_EVENT = 'cloud-sync-applied';

const ON_KEY = 'cloud-sync-on';
const META_KEY = 'cloud-sync-meta';
const DEVICE_KEY = 'cloud-sync-device';
const PUSH_DELAY = 1200;

/* localStorage keys of each era's save ------------------------------------ */

const eraKeys = (era: EraId) => [ERA_DATASETS[era].meta.storageKey, `ui-my-team-${era}`, `ui-game-day-${era}`, `ui-standings-${era}`, `ui-playoffs-${era}`, `ui-history-${era}`, goalsKey(era)];
const KEY_ERA = new Map<string, EraId>(ERA_ORDER.flatMap((era) => eraKeys(era).map((k) => [k, era] as const)));

function get(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function localData(era: EraId): Record<string, string | null> {
  return Object.fromEntries(eraKeys(era).map((k) => [k, get(k)]));
}

function sameData(a: Record<string, string | null>, b: Record<string, string | null>) {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => (a[k] ?? null) === (b[k] ?? null));
}

/** True when the era has real progress here (marked moves, Agenda day, games, standings…). */
function hasProgress(era: EraId, data = localData(era)): boolean {
  const [ledgerKey, , gameDayKey, standingsKey, playoffsKey] = eraKeys(era);
  if (data[gameDayKey] || data[standingsKey] || data[playoffsKey]) return true;
  const raw = data[ledgerKey];
  if (!raw) return false;
  try {
    const s = JSON.parse(raw) as Record<string, unknown>;
    const size = (v: unknown) => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0);
    return (
      s.activeSeason !== ERA_DATASETS[era].meta.startSeason ||
      ['decisions', 'signingDecisions', 'retirementDecisions', 'manualRetirements', 'customTrades', 'customPlayers', 'rosterMoves', 'agendaDates'].some(
        (k) => size(s[k]) > 0
      )
    );
  } catch {
    return false;
  }
}

/* Per-era sync bookkeeping (kept on the device) ---------------------------- */

interface EraMeta {
  /** Changed here and not uploaded yet. */
  dirty?: boolean;
  changedAt?: number;
  /** updatedAt of the cloud copy this device holds; missing = never synced on this device. */
  syncedAt?: number;
}
let meta: Partial<Record<EraId, EraMeta>> = {};

function loadMeta() {
  try {
    meta = JSON.parse(get(META_KEY) ?? '{}') ?? {};
  } catch {
    meta = {};
  }
}
function saveMeta() {
  try {
    rawSet?.call(localStorage, META_KEY, JSON.stringify(meta));
  } catch {
    /* ignore */
  }
}
const eraMeta = (era: EraId): EraMeta => (meta[era] ??= {});

function deviceId(): string {
  let id = get(DEVICE_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    try {
      localStorage.setItem(DEVICE_KEY, id);
    } catch {
      /* ignore */
    }
  }
  return id;
}

/* Observable state for the UI ---------------------------------------------- */

let state: SyncState = {
  status: FIREBASE_CONFIG ? 'signed-out' : 'off',
  user: null,
  lastSync: null,
  error: null,
  conflict: null,
};
const listeners = new Set<() => void>();
function setState(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useCloudSync(): SyncState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );
}

/* Watching localStorage ----------------------------------------------------- */

let rawSet: ((this: Storage, key: string, value: string) => void) | null = null;
let applying = false;

function noteLocalChange(key: string) {
  const era = KEY_ERA.get(key);
  if (!era || applying) return;
  const m = eraMeta(era);
  m.dirty = true;
  m.changedAt = Date.now();
  saveMeta();
  schedulePush(era);
}

/** Every save of the app goes through localStorage.setItem/removeItem: notice the ones that matter. */
function watchStorage() {
  if (rawSet || typeof Storage === 'undefined') return;
  const proto = Storage.prototype;
  const set = proto.setItem;
  const remove = proto.removeItem;
  rawSet = set;
  proto.setItem = function (this: Storage, key: string, value: string) {
    const watched = this === window.localStorage && KEY_ERA.has(key);
    const before = watched ? this.getItem(key) : null;
    set.call(this, key, value);
    if (watched && before !== String(value)) noteLocalChange(key);
  };
  proto.removeItem = function (this: Storage, key: string) {
    const watched = this === window.localStorage && KEY_ERA.has(key);
    const before = watched ? this.getItem(key) : null;
    remove.call(this, key);
    if (watched && before !== null) noteLocalChange(key);
  };
}

/* Firebase ------------------------------------------------------------------ */

let client: CloudClient | null = null;
let clientPromise: Promise<CloudClient> | null = null;
let unsubSaves: (() => void) | null = null;
const timers: Partial<Record<EraId, number>> = {};
let pendingCloud: Partial<Record<EraId, CloudSave>> = {};

function loadClient(): Promise<CloudClient> {
  if (!FIREBASE_CONFIG) return Promise.reject(new Error('not configured'));
  clientPromise ??= import('./firebaseClient').then((mod) => {
    client = mod.createClient(FIREBASE_CONFIG!);
    client.onUser(onUser);
    return client;
  });
  return clientPromise;
}

function errorText(e: unknown): string {
  const code = String((e as { code?: string })?.code ?? '');
  if (code.includes('unauthorized-domain')) return 'This site is not in the Firebase authorized domains.';
  if (code.includes('permission-denied')) return 'Firestore rules do not allow access to your saves.';
  if (code.includes('network') || code.includes('unavailable')) return 'No connection. It will sync when you are back online.';
  if (code.includes('not-found') || code.includes('failed-precondition')) return 'Firestore database not created yet in Firebase.';
  return code ? `Sync failed (${code}).` : 'Sync failed.';
}

function onUser(user: CloudUser | null) {
  unsubSaves?.();
  unsubSaves = null;
  if (!user) {
    setState({ status: 'signed-out', user: null, conflict: null });
    return;
  }
  try {
    localStorage.setItem(ON_KEY, '1');
  } catch {
    /* ignore */
  }
  setState({ status: navigator.onLine ? 'syncing' : 'offline', user, error: null });
  unsubSaves = client!.watchSaves(user.uid, onCloudSaves, (e) => setState({ status: 'error', error: errorText(e) }));
}

function onCloudSaves(saves: Record<string, CloudSave>, fromCache: boolean) {
  // A copy from the local cache may be empty or old: wait for the server before deciding anything.
  if (fromCache) {
    if (!navigator.onLine) setState({ status: 'offline' });
    return;
  }
  const me = deviceId();
  const conflict: { era: EraId; cloudAt: number }[] = [];
  pendingCloud = {};
  let applied = false;
  for (const era of ERA_ORDER) {
    const cloud = saves[era];
    const m = eraMeta(era);
    const here = localData(era);
    if (!cloud) {
      if ((m.syncedAt === undefined || m.dirty) && Object.values(here).some((v) => v !== null)) schedulePush(era, 0);
      continue;
    }
    if (cloud.updatedAt === m.syncedAt) {
      if (m.dirty) schedulePush(era, 0);
      continue;
    }
    if (sameData(cloud.data, here)) {
      m.syncedAt = cloud.updatedAt;
      m.dirty = false;
      continue;
    }
    // Our own upload coming back while we changed something else since: upload again.
    if (cloud.device === me) {
      schedulePush(era, 0);
      continue;
    }
    // First time this device meets the cloud: take the cloud's save, unless this device has its own
    // progress too (then the person chooses). Saves the app makes by itself on opening don't count.
    if (m.syncedAt === undefined) {
      if (hasProgress(era, here)) {
        conflict.push({ era, cloudAt: cloud.updatedAt });
        pendingCloud[era] = cloud;
      } else {
        apply(era, cloud);
        applied = true;
      }
      continue;
    }
    if (m.dirty && (m.changedAt ?? 0) > cloud.updatedAt) schedulePush(era, 0);
    else {
      apply(era, cloud);
      applied = true;
    }
  }
  saveMeta();
  setState({
    status: 'synced',
    error: null,
    conflict: conflict.length ? conflict : null,
    ...(applied ? { lastSync: Date.now() } : {}),
    ...(state.lastSync === null ? { lastSync: Date.now() } : {}),
  });
}

function apply(era: EraId, cloud: CloudSave) {
  applying = true;
  try {
    for (const key of eraKeys(era)) {
      // Saved by a version of the app that did not know this key: keep what this device has.
      if (!(key in cloud.data)) continue;
      const v = cloud.data[key] ?? null;
      if (v === null) localStorage.removeItem(key);
      else localStorage.setItem(key, v);
    }
  } catch {
    /* ignore */
  } finally {
    applying = false;
  }
  meta[era] = { syncedAt: cloud.updatedAt };
  saveMeta();
  forgetGameDayCache(era);
  forgetStandingsCache(era);
  forgetPlayoffsCache(era);
  forgetHistoryCache(era);
  forgetGoalsCache(era);
  window.dispatchEvent(new CustomEvent(CLOUD_APPLIED_EVENT, { detail: { era } }));
}

function schedulePush(era: EraId, delay = PUSH_DELAY) {
  if (!state.user || state.conflict?.some((c) => c.era === era)) return;
  window.clearTimeout(timers[era]);
  timers[era] = window.setTimeout(() => void push(era), delay);
}

async function push(era: EraId) {
  const user = state.user;
  if (!client || !user) return;
  const m = eraMeta(era);
  const changedAt = m.changedAt;
  const save: CloudSave = { data: localData(era), updatedAt: Date.now(), device: deviceId() };
  setState({ status: navigator.onLine ? 'syncing' : 'offline' });
  try {
    await client.writeSave(user.uid, era, save);
    const now = eraMeta(era);
    now.syncedAt = save.updatedAt;
    if (now.changedAt === changedAt) now.dirty = false;
    saveMeta();
    setState({ status: 'synced', lastSync: Date.now(), error: null });
  } catch (e) {
    setState({ status: 'error', error: errorText(e) });
  }
}

/* Public API ------------------------------------------------------------------ */

/** Call once before the app renders. */
export function initCloudSync() {
  watchStorage();
  loadMeta();
  if (!FIREBASE_CONFIG) return;
  window.addEventListener('online', () => {
    if (state.status === 'offline') setState({ status: 'syncing' });
    for (const era of ERA_ORDER) if (meta[era]?.dirty) schedulePush(era, 0);
  });
  window.addEventListener('offline', () => {
    if (state.user) setState({ status: 'offline' });
  });
  if (get(ON_KEY) === '1') {
    setState({ status: 'connecting' });
    loadClient().catch(() => setState({ status: 'offline' }));
  }
}

export async function signInToSync() {
  setState({ status: 'connecting', error: null });
  try {
    localStorage.setItem(ON_KEY, '1');
    const c = await loadClient();
    await c.signIn();
  } catch (e) {
    const code = String((e as { code?: string })?.code ?? '');
    const cancelled = code.includes('popup-closed') || code.includes('cancelled-popup');
    if (!state.user) {
      try {
        localStorage.setItem(ON_KEY, '0');
      } catch {
        /* ignore */
      }
    }
    setState({ status: state.user ? state.status : 'signed-out', error: cancelled ? null : errorText(e) });
  }
}

export async function signOutOfSync() {
  unsubSaves?.();
  unsubSaves = null;
  try {
    localStorage.setItem(ON_KEY, '0');
  } catch {
    /* ignore */
  }
  // Another account (or this one later) starts afresh: nothing is overwritten without asking.
  meta = {};
  saveMeta();
  await client?.signOut().catch(() => undefined);
  setState({ status: 'signed-out', user: null, conflict: null, lastSync: null, error: null });
}

/** Answer to `conflict`: keep the cloud's saves or this device's. */
export function resolveConflict(keep: 'cloud' | 'device') {
  const list = state.conflict ?? [];
  setState({ conflict: null });
  for (const { era } of list) {
    const cloud = pendingCloud[era];
    if (keep === 'cloud' && cloud) apply(era, cloud);
    else {
      eraMeta(era).syncedAt = 0;
      eraMeta(era).dirty = true;
      schedulePush(era, 0);
    }
  }
  pendingCloud = {};
  saveMeta();
}

export const cloudSyncAvailable = () => FIREBASE_CONFIG !== null;
