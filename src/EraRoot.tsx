import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import App from './App';
import { EraHome } from './components/EraHome';
import type { ActiveTab } from './components/TopBar';
import { setActiveEra } from './data/era';
import { ERA_DATASETS, EraId } from './data/eras';
import { applyModernLive, refreshModernLive } from './data/modern/live';
import { usePrefs } from './i18n/PreferencesContext';
import { EraContext } from './eraContext';
import { resetEraSave } from './utils/eraReset';
import { CLOUD_APPLIED_EVENT } from './cloud/sync';
import { CloudConflictDialog } from './components/CloudSync';
import { SourcesDialog } from './components/SourcesDialog';

const ERA_KEY = 'ui-era';

// Modern Era: moves read from the real NBA on an earlier visit (see data/modern/live.ts).
applyModernLive();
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

  // Modern Era (season being played): on entering, and when coming back to the app, look up the
  // real NBA's new trades and signings. If there are any, <App> is remounted on the same tab so
  // every list and count includes them, and a notice says how many arrived.
  const { t } = usePrefs();
  const [liveVersion, setLiveVersion] = useState(0);
  const [homeVersion, setHomeVersion] = useState(0);
  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const tabRef = useRef<ActiveTab>(startTab);
  const onTabChange = useCallback((tab: ActiveTab) => {
    tabRef.current = tab;
  }, []);
  useEffect(() => {
    if (eraId !== 'modern' || showHome) return;
    let cancelled = false;
    const check = () => {
      refreshModernLive().then((r) => {
        if (cancelled || !r || r.added === 0) return;
        setStartTab(tabRef.current);
        setLiveNotice(
          r.added === 1 ? t('1 new move from the real NBA added') : t('{n} new moves from the real NBA added', { n: r.added })
        );
        setLiveVersion((v) => v + 1);
      });
    };
    check();
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [eraId, showHome, t]);

  // Cloud sync: a save made on another device was just written here. Reload the era on the same
  // tab (or the start screen) so everything shows it.
  useEffect(() => {
    const onApplied = (e: Event) => {
      const era = (e as CustomEvent<{ era: EraId }>).detail?.era;
      if (era !== eraId) {
        setHomeVersion((v) => v + 1);
        return;
      }
      setStartTab(tabRef.current);
      setLiveNotice(t('Updated with your other device'));
      setLiveVersion((v) => v + 1);
    };
    window.addEventListener(CLOUD_APPLIED_EVENT, onApplied);
    return () => window.removeEventListener(CLOUD_APPLIED_EVENT, onApplied);
  }, [eraId, t]);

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
    tabRef.current = tab;
    setLiveNotice(null);
    setShowHome(false);
    setResetNotice(null);
    window.scrollTo({ top: 0 });
  }, []);

  const value = useMemo(() => ({ eraId, switchEra, openHome, resetEra }), [eraId, switchEra, openHome, resetEra]);

  return (
    <EraContext.Provider value={value}>
      <CloudConflictDialog />
      <SourcesDialog />
      {showHome ? <EraHome key={`${liveVersion}-${homeVersion}`} eraId={eraId} onEnter={enterEra} onReset={resetEra} resetNotice={resetNotice} /> : <App key={`${eraId}-${liveVersion}`} initialTab={startTab} initialToast={liveNotice} onTabChange={onTabChange} />}
    </EraContext.Provider>
  );
}
