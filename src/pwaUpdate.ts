import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Service-worker updates. The worker waits instead of taking over on its own
 * ("prompt" mode), so the app can tell the player a new version is ready and
 * reload only when they tap Update; nothing reloads mid-decision.
 */

const CHECK_EVERY_MS = 30 * 60 * 1000;

let needRefresh = false;
let applyUpdateFn: ((reload?: boolean) => Promise<void>) | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function initPwaUpdates() {
  applyUpdateFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      needRefresh = true;
      emit();
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Installed apps on phones can stay open for days: look for a new
      // version whenever the app comes back to the foreground and every 30 min.
      const check = () => {
        if (document.visibilityState !== 'visible' || !navigator.onLine) return;
        if (registration.installing) return;
        registration.update().catch(() => {
          /* offline or server hiccup: try again next time */
        });
      };
      document.addEventListener('visibilitychange', check);
      window.addEventListener('online', check);
      setInterval(check, CHECK_EVERY_MS);
    },
  });
}

export function useNeedRefresh() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => needRefresh
  );
}

/** Activates the waiting worker and reloads the page on the new version. */
export function applyUpdate() {
  if (applyUpdateFn) void applyUpdateFn(true);
  else window.location.reload();
}

export function dismissUpdate() {
  needRefresh = false;
  emit();
}

/** "2026-12-12 · bb47447" — build date and commit, shown in settings. */
export const APP_VERSION = `${__APP_BUILD_DATE__} · ${__APP_COMMIT__}`;

/** In-app disclaimer: the app name carries no NBA/2K marks; the game is only named here. */
export const UNOFFICIAL_NOTICE =
  'Unofficial guide for playing MyNBA Eras in NBA 2K. Not affiliated with the NBA, 2K or Take-Two; trademarks belong to their owners.';
