/**
 * Cloud sync of your saves between devices (Firebase: Google sign-in + Firestore).
 *
 * The app keeps saving everything in localStorage exactly as before; this module watches the keys
 * that make up each era's save and mirrors them to users/{uid}/saves/{eraId}:
 *  - a change on this device is uploaded a moment later;
 *  - a change made on another device is written into localStorage and the era is reloaded
 *    (CLOUD_APPLIED_EVENT), with a notice.
 * An upload never replaces a copy this device has not seen (see writeSave). If two devices changed an
 * era without syncing in between, what only one of them changed is taken from it; if both changed the
 * same part, or the first time a device meets the cloud and both have a different save, nothing is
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
const RETRY_DELAY = 30_000;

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
  /** Fingerprint of each key in that copy: tells which ones have changed here or there since. */
  base?: Record<string, string>;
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

/** Short fingerprint of a saved value (cyrb53), so the copy itself is not kept twice. */
function fingerprint(value: string | null | undefined): string {
  if (value === null || value === undefined) return '';
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `${value.length}-${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
}
const fingerprints = (data: Record<string, string | null>) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, fingerprint(v)]));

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
/** Last answer of the cloud */
let latest: Record<string, CloudSave> = {};
const uploading = new Set<EraId>();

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
  latest = {};
  pendingCloud = {};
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
  latest = saves;
  let applied = false;
  setState({ error: null });
  for (const era of ERA_ORDER) {
    const cloud = saves[era];
    if (cloud) applied = receive(era, cloud) || applied;
    else if (!uploading.has(era)) {
      const m = eraMeta(era);
      if ((m.syncedAt === undefined || m.dirty) && Object.values(localData(era)).some((v) => v !== null)) schedulePush(era, 0);
    }
  }
  saveMeta();
  setState({
    status: state.error ? 'error' : 'synced',
    ...(applied || state.lastSync === null ? { lastSync: Date.now() } : {}),
  });
}

function setConflict(era: EraId, cloud: CloudSave | null) {
  if (cloud) pendingCloud[era] = cloud;
  else delete pendingCloud[era];
  const others = (state.conflict ?? []).filter((c) => c.era !== era);
  if (!cloud && others.length === (state.conflict?.length ?? 0)) return;
  const conflict = cloud ? [...others, { era, cloudAt: cloud.updatedAt }] : others;
  setState({ conflict: conflict.length ? conflict : null });
}

/** Compares the cloud's copy of an era with the one here. True if it changed something on this device. */
function receive(era: EraId, cloud: CloudSave): boolean {
  if (uploading.has(era)) return false; // looked at again when the upload ends
  const m = eraMeta(era);
  const here = localData(era);
  if (cloud.updatedAt === m.syncedAt) {
    if (m.dirty) schedulePush(era, 0);
    return false;
  }
  const settle = (dirty: boolean) => {
    meta[era] = { ...eraMeta(era), syncedAt: cloud.updatedAt, base: fingerprints(cloud.data), dirty };
    setConflict(era, null);
    if (dirty) schedulePush(era, 0);
  };
  if (sameData(cloud.data, here)) {
    settle(false);
    return false;
  }
  if (m.syncedAt === undefined) {
    // First time this device meets the cloud: take the cloud's save, unless this device has its own
    // progress too (then the person chooses). Saves the app makes by itself on opening don't count.
    if (hasProgress(era, here)) {
      setConflict(era, cloud);
      return false;
    }
  } else if (cloud.device === deviceId()) {
    // Our own upload, whose answer never came, while we changed something else since: upload again.
    settle(true);
    return false;
  }

  const next: Record<string, string | null> = {};
  for (const key of eraKeys(era)) {
    // Saved by a version of the app that did not know this key: keep what this device has.
    if (!(key in cloud.data)) continue;
    const theirs = cloud.data[key] ?? null;
    const mine = here[key];
    if (theirs === mine) continue;
    // Without the fingerprints (synced by an older version of the app) any change here may be in any key.
    const changedHere = m.syncedAt !== undefined && (m.base ? fingerprint(mine) !== (m.base[key] ?? '') : !!m.dirty);
    if (!changedHere) next[key] = theirs;
    else if (!m.base || fingerprint(theirs) !== (m.base[key] ?? '')) {
      setConflict(era, cloud); // both changed it
      return false;
    }
  }
  if (!write(next)) {
    setState({ error: NO_SPACE });
    return false;
  }
  settle(!sameData(cloud.data, localData(era)));
  if (!Object.keys(next).length) return false;
  announce(era);
  return true;
}

const NO_SPACE = 'Not enough space on this device to save what came from your other device.';

/** Writes values from the cloud here. False if they do not fit: this device must not count as up to date then. */
function write(data: Record<string, string | null>): boolean {
  applying = true;
  try {
    for (const [key, v] of Object.entries(data)) {
      if (v === null) localStorage.removeItem(key);
      else localStorage.setItem(key, v);
    }
    return true;
  } catch {
    return false;
  } finally {
    applying = false;
  }
}

/** Makes the app read again the era just written here. */
function announce(era: EraId) {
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
  if (!client || !user || uploading.has(era) || pendingCloud[era]) return;
  // Offline changes wait here: they are compared with the cloud when the network is back.
  if (!navigator.onLine) return setState({ status: 'offline' });
  const m = eraMeta(era);
  const changedAt = m.changedAt;
  const save: CloudSave = { data: localData(era), updatedAt: Date.now(), device: deviceId() };
  uploading.add(era);
  setState({ status: 'syncing' });
  try {
    const res = await client.writeSave(user.uid, era, save, m.syncedAt);
    uploading.delete(era);
    if (state.user?.uid !== user.uid) return;
    if ('newer' in res) latest[era] = res.newer;
    else {
      meta[era] = { ...eraMeta(era), syncedAt: res.updatedAt, base: fingerprints(save.data), dirty: eraMeta(era).changedAt !== changedAt };
      if (meta[era]!.dirty) schedulePush(era);
    }
    setState({ status: 'synced', lastSync: Date.now(), error: null });
    // Another device may have written while we did
    const cloud = latest[era];
    if (cloud && ('newer' in res || cloud.updatedAt > res.updatedAt)) receive(era, cloud);
    saveMeta();
  } catch (e) {
    uploading.delete(era);
    if (state.user?.uid !== user.uid) return;
    setState(navigator.onLine ? { status: 'error', error: errorText(e) } : { status: 'offline' });
    window.setTimeout(pushWaiting, RETRY_DELAY);
  }
}

function pushWaiting() {
  if (navigator.onLine) for (const era of ERA_ORDER) if (meta[era]?.dirty) schedulePush(era, 0);
}

/* Public API ------------------------------------------------------------------ */

/** Call once before the app renders. */
export function initCloudSync() {
  watchStorage();
  loadMeta();
  if (!FIREBASE_CONFIG) return;
  window.addEventListener('online', () => {
    if (state.status === 'offline') setState({ status: 'syncing' });
    pushWaiting();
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
  const copies = pendingCloud;
  pendingCloud = {};
  setState({ conflict: null });
  for (const { era } of list) {
    const cloud = copies[era];
    if (!cloud) continue;
    const settled = { syncedAt: cloud.updatedAt, base: fingerprints(cloud.data) };
    if (keep === 'cloud') {
      if (!write(Object.fromEntries(eraKeys(era).filter((k) => k in cloud.data).map((k) => [k, cloud.data[k] ?? null])))) {
        setState({ error: NO_SPACE });
        continue;
      }
      meta[era] = settled;
      announce(era);
    } else {
      meta[era] = { ...eraMeta(era), ...settled, dirty: true };
      schedulePush(era, 0);
    }
  }
  saveMeta();
}

export const cloudSyncAvailable = () => FIREBASE_CONFIG !== null;
