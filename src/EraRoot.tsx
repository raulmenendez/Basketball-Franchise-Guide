import { useCallback, useEffect, useMemo, useState } from 'react';
import App from './App';
import { EraHome } from './components/EraHome';
import type { ActiveTab } from './components/TopBar';
import { setActiveEra } from './data/era';
import { ERA_DATASETS, EraId } from './data/eras';
import { EraContext } from './eraContext';
import { resetEraSave } from './utils/eraReset';

const ERA_KEY = 'ui-era';
/** Set once the start screen has been passed in this app session (tab or PWA launch). */
const HOME_SEEN_KEY = 'ui-home-seen';

function readHomeSeen(): boolean {
  try {
    return sessionStorage.getItem(HOME_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function readEra(): EraId {
  try {
    const stored = localStorage.getItem(ERA_KEY);
    if (stored && stored in ERA_DATASETS) return stored as EraId;
  } catch {
    /* ignore */
  }
  return 'jordan';
}

/**
 * Holds the selected era. Swapping era swaps the active data set and remounts
 * <App>, which then loads that era's own saved ledger (each era saves separately).
 */
export function EraRoot() {
  const [eraId, setEraId] = useState<EraId>(readEra);
  // The start screen shows when the app is opened, then stays out of the way
  // until it is asked for again (reloads in the same session skip it).
  const [showHome, setShowHome] = useState(() => !readHomeSeen());
  // Tab the app opens on after leaving the start screen ('timeline' = Era Setup).
  const [startTab, setStartTab] = useState<ActiveTab>('history');

  // Must run before <App> renders so every component reads this era's data.
  setActiveEra(eraId);

  useEffect(() => {
    try {
      localStorage.setItem(ERA_KEY, eraId);
    } catch {
      /* ignore */
    }
  }, [eraId]);

  const switchEra = useCallback((id: EraId) => {
    setEraId(id);
    window.scrollTo({ top: 0 });
  }, []);

  const openHome = useCallback(() => {
    setShowHome(true);
    window.scrollTo({ top: 0 });
  }, []);

  // Era just reset, to confirm it on the start screen (n makes each reset a new notice).
  const [resetNotice, setResetNotice] = useState<{ id: EraId; n: number } | null>(null);
  const resetEra = useCallback((id: EraId) => {
    resetEraSave(id);
    setResetNotice((prev) => ({ id, n: (prev?.n ?? 0) + 1 }));
    setShowHome(true);
    window.scrollTo({ top: 0 });
  }, []);

  const enterEra = useCallback((id: EraId, tab: ActiveTab = 'history') => {
    try {
      sessionStorage.setItem(HOME_SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
    setEraId(id);
    setStartTab(tab);
    setShowHome(false);
    setResetNotice(null);
    window.scrollTo({ top: 0 });
  }, []);

  const value = useMemo(() => ({ eraId, switchEra, openHome, resetEra }), [eraId, switchEra, openHome, resetEra]);

  return (
    <EraContext.Provider value={value}>
      {showHome ? <EraHome eraId={eraId} onEnter={enterEra} onReset={resetEra} resetNotice={resetNotice} /> : <App key={eraId} initialTab={startTab} />}
    </EraContext.Provider>
  );
}
