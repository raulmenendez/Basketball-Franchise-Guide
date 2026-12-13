import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePrefs } from '../i18n/PreferencesContext';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { t } = usePrefs();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-[calc(5rem+var(--dock,0px))] lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 shadow-sm"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
      <span>{t('Offline Mode — Saved ledger & rosters active')}</span>
    </div>
  );
}
