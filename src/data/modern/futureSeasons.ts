import type { SeasonId } from '../../types/nba';
import { MODERN_SEASONS } from './teams2026';

/**
 * The Current Season goes on in your save: closing 2026–27 opens 2027–28, and so on. Those seasons have
 * no real data (moves, schedule, rosters to compare with): only what you simulate.
 */

const FIRST = 2026;
const LEDGER_KEY = 'modern-era-trade-ledger-v1';
const HISTORY_KEY = 'ui-history-modern';

const idOf = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, '0')}` as SeasonId;

/** Start year of a season id of this era; null if it is not one. */
function yearOf(id: unknown): number | null {
  if (typeof id !== 'string' || !/^20\d\d-\d\d$/.test(id)) return null;
  const y = Number(id.slice(0, 4));
  return y >= FIRST && idOf(y) === id ? y : null;
}

const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};

/**
 * Leaves in MODERN_SEASONS the seasons of your save: up to the one you are in, and the one after the
 * last you closed. `also` is a season that must be there (one that comes in a backup).
 */
export function syncModernSeasons(also?: unknown) {
  const ledger = read(LEDGER_KEY) as { activeSeason?: unknown } | null;
  const history = read(HISTORY_KEY);
  const closed = history && typeof history === 'object' ? Object.keys(history) : [];
  const last = Math.max(FIRST, yearOf(ledger?.activeSeason) ?? 0, yearOf(also) ?? 0, ...closed.map((s) => (yearOf(s) ?? 0) + 1));
  MODERN_SEASONS.length = 1;
  for (let y = FIRST + 1; y <= last; y++) {
    const short = idOf(y).replace('-', '–');
    MODERN_SEASONS.push({
      id: idOf(y),
      label: `${short} Season`,
      shortLabel: short,
      eraNote: 'A season of your save, beyond the real NBA: only what you simulate counts.',
    });
  }
}
