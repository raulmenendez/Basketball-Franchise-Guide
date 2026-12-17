import { useSyncExternalStore } from 'react';

/**
 * MyNBA Eras starts the Modern Era in the season that was being played when each NBA 2K came
 * out, with that season's real schedule. The app's Modern Era (rosters, moves, Agenda) is
 * 2026–27 (2K27); for now only Game Day's schedule follows the edition you play.
 * `opening` is Opening Night (always a Tuesday, so the shift to 2026–27 is whole weeks).
 */
export const MODERN_EDITIONS = [
  { id: '2K23', season: '2022-23', opening: '2022-10-18' },
  { id: '2K24', season: '2023-24', opening: '2023-10-24' },
  { id: '2K25', season: '2024-25', opening: '2024-10-22' },
  { id: '2K26', season: '2025-26', opening: '2025-10-21' },
  { id: '2K27', season: '2026-27', opening: '2026-10-20' },
] as const;

export type ModernEditionId = (typeof MODERN_EDITIONS)[number]['id'];
export type ModernEdition = (typeof MODERN_EDITIONS)[number];

/** The edition the app's Modern Era is built on. */
export const MODERN_BASE_EDITION: ModernEdition = MODERN_EDITIONS[MODERN_EDITIONS.length - 1];

const KEY = 'ui-modern-edition';
const listeners = new Set<() => void>();

function readId(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function modernEdition(): ModernEdition {
  const id = readId();
  return MODERN_EDITIONS.find((e) => e.id === id) ?? MODERN_BASE_EDITION;
}

export function setModernEdition(id: ModernEditionId | null) {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The NBA 2K edition you play the Modern Era in (2K27 until you choose another). */
export function useModernEdition(): ModernEdition {
  return useSyncExternalStore(subscribe, modernEdition, () => MODERN_BASE_EDITION);
}

const DAY = 86400000;
/** Days from the edition's Opening Night to 2026–27's (a whole number of weeks). */
export const editionShift = (e: ModernEdition) =>
  Math.round((Date.parse(MODERN_BASE_EDITION.opening) - Date.parse(e.opening)) / DAY);

/** Moves a YYYY-MM-DD day by `days`. */
export function shiftDay(day: string, days: number) {
  if (!days) return day;
  return new Date(Date.parse(`${day}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}
