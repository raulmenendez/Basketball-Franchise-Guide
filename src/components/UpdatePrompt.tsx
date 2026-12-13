import { RefreshCw, X } from 'lucide-react';
import { usePrefs } from '../i18n/PreferencesContext';
import { applyUpdate, dismissUpdate, useNeedRefresh } from '../pwaUpdate';

/** Floating card shown when a new version of the app has been downloaded. */
export function UpdatePrompt() {
  const needRefresh = useNeedRefresh();
  const { t } = usePrefs();
  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-50 left-3 right-3 bottom-[calc(4.75rem+var(--dock,0px)+env(safe-area-inset-bottom))] sm:left-auto sm:right-5 sm:w-96 lg:bottom-5 flex items-center gap-3 rounded-xl bg-brand-navy text-brand-cream shadow-2xl ring-1 ring-brand-cream/10 pl-4 pr-2 py-2.5 dark:bg-[#1b2d4d]"
    >
      <RefreshCw className="w-5 h-5 text-brand-orange shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">{t('New version available')}</div>
        <div className="hidden sm:block text-xs text-brand-cream/70">{t('Your progress is kept.')}</div>
      </div>
      <button
        type="button"
        onClick={applyUpdate}
        className="shrink-0 h-10 px-4 rounded-md bg-brand-orange text-brand-navy text-sm font-semibold hover:brightness-110 cursor-pointer"
      >
        {t('Update')}
      </button>
      <button
        type="button"
        onClick={dismissUpdate}
        aria-label={t('Later')}
        title={t('Later')}
        className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-md text-brand-cream/70 hover:text-brand-cream hover:bg-brand-cream/10 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
