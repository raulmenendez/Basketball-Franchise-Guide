import { useEffect, useState } from 'react';
import { ERA } from '../data/era';
import { readRumors, refreshRumors, RUMORS_CHANGED_EVENT, unseenRumorIds } from '../data/modern/rumors';

/**
 * Modern Era: how many rumor headlines have not been seen yet in Traspasos → Rumores.
 * Reads the latest list when the era opens and when the app comes back to the foreground.
 */
export function useNewRumors(): number {
  const enabled = ERA.id === 'modern';
  const [count, setCount] = useState(() => (enabled ? unseenRumorIds().size : 0));
  useEffect(() => {
    if (!enabled) return;
    const recount = () => setCount(unseenRumorIds(readRumors()).size);
    const check = () => {
      refreshRumors().then(recount);
    };
    check();
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    window.addEventListener(RUMORS_CHANGED_EVENT, recount);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener(RUMORS_CHANGED_EVENT, recount);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled]);
  return count;
}
