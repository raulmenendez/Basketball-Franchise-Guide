import { useSyncExternalStore } from 'react';
import type { EraId } from '../data/eras';
import type { SeasonId } from '../types/nba';

/** The goal you set for each season of your save (Home → Your team). The board and the news measure you by it. */

/** From the least to the most demanding. */
export const GOAL_IDS = ['rebuild', 'fight', 'playoffs', 'title'] as const;
export type GoalId = (typeof GOAL_IDS)[number];

export interface SeasonGoal {
  id: GoalId;
  /** Games you had played when you set it. */
  from: number;
  /** Place of your starting five in the league then, and how many teams there were. */
  roster?: number;
  of?: number;
  /** Young players on your roster when the season was closed (while it is open they are counted live). */
  young?: number;
}

type Stored = Record<string, SeasonGoal>;

export const goalsKey = (era: EraId) => `ui-goals-${era}`;
const listeners = new Set<() => void>();
const snapshots: Partial<Record<EraId, Stored>> = {};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : undefined);

function clean(input: unknown): Stored {
  const out: Stored = {};
  if (!isObj(input)) return out;
  for (const [season, raw] of Object.entries(input)) {
    if (!/^\d{4}-\d{2}$/.test(season) || !isObj(raw)) continue;
    const id = GOAL_IDS.find((x) => x === raw.id);
    if (!id) continue;
    const [roster, of, young] = [whole(raw.roster, 40), whole(raw.of, 40), whole(raw.young, 40)];
    out[season] = { id, from: whole(raw.from, 82) ?? 0, ...(roster && of ? { roster, of } : {}), ...(young !== undefined ? { young } : {}) };
  }
  return out;
}

function read(era: EraId): Stored {
  const cached = snapshots[era];
  if (cached) return cached;
  let stored: Stored = {};
  try {
    stored = clean(JSON.parse(localStorage.getItem(goalsKey(era)) ?? 'null'));
  } catch {
    /* ignore */
  }
  snapshots[era] = stored;
  return stored;
}

function write(era: EraId, next: Stored) {
  snapshots[era] = next;
  try {
    if (Object.keys(next).length) localStorage.setItem(goalsKey(era), JSON.stringify(next));
    else localStorage.removeItem(goalsKey(era));
  } catch {
    /* storage full: it stays for this visit */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Your goals, by season. */
export const useGoals = (era: EraId) => useSyncExternalStore(subscribe, () => read(era));
export const setGoal = (era: EraId, season: SeasonId, goal: SeasonGoal) => write(era, { ...read(era), [season]: goal });
export const goalOf = (era: EraId, season: SeasonId): SeasonGoal | undefined => read(era)[season];
export const clearGoals = (era: EraId) => write(era, {});

/** For the full backup (⚙ Export). */
export const goalsBackup = (era: EraId): Stored | null => (Object.keys(read(era)).length ? read(era) : null);

/** Restores a full backup; without goals in it, leaves what there was. */
export function restoreGoalsBackup(era: EraId, input: unknown) {
  const data = clean(input);
  if (Object.keys(data).length) write(era, data);
}

/** Drops what was read from localStorage, after a save from another device was written there. */
export function forgetGoalsCache(era: EraId) {
  delete snapshots[era];
  listeners.forEach((l) => l());
}
