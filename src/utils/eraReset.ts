import { ERA_DATASETS, EraId } from '../data/eras';
import { clearGameDaySaved } from './gameDay';
import { clearGoals } from './goals';
import { clearPlayoffs } from './playoffs';
import { clearHistory } from './seasonHistory';
import { clearSetupTicks } from './setupTicks';
import { clearStandings } from './standings';

/**
 * Starts the era's simulation over on this device: marked moves, Agenda day,
 * Game Day games/results/OVR, closed seasons, goals, ticked settings and the team you play with. Other eras are untouched.
 */
export function resetEraSave(eraId: EraId) {
  try {
    const meta = ERA_DATASETS[eraId].meta;
    localStorage.removeItem(meta.storageKey);
    (meta.legacyStorageKeys ?? []).forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem(`ui-my-team-${eraId}`);
  } catch {
    /* ignore */
  }
  clearGameDaySaved(eraId);
  clearStandings(eraId);
  clearPlayoffs(eraId);
  clearHistory(eraId);
  clearGoals(eraId);
  clearSetupTicks(eraId);
}
