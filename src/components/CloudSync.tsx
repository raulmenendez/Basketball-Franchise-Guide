import { Cloud, CloudOff, LogOut, RefreshCw } from 'lucide-react';
import { ERA_DATASETS } from '../data/eras';
import { usePrefs } from '../i18n/PreferencesContext';
import { resolveConflict, signInToSync, signOutOfSync, useCloudSync } from '../cloud/sync';

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

/** ⚙ block: sign in with Google to keep your saves the same on every device. Hidden if the build has no Firebase config. */
export function CloudSyncPanel() {
  const { t, lang } = usePrefs();
  const sync = useCloudSync();
  if (sync.status === 'off') return null;

  const time = sync.lastSync ? new Date(sync.lastSync).toLocaleTimeString(lang === 'es' ? 'es-ES' : 'en-US', { hour: '2-digit', minute: '2-digit' }) : null;
  const statusText =
    sync.status === 'connecting'
      ? t('Connecting…')
      : sync.status === 'syncing'
        ? t('Syncing…')
        : sync.status === 'offline'
          ? t('Offline · changes will upload when you reconnect')
          : sync.status === 'synced'
            ? time
              ? t('Synced · {time}', { time })
              : t('Synced')
            : null;

  const btn =
    'inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer disabled:opacity-60';

  return (
    <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {sync.status === 'offline' || sync.status === 'error' ? <CloudOff className="w-3.5 h-3.5" /> : <Cloud className="w-3.5 h-3.5" />}
        {t('Sync between devices')}
      </div>
      {sync.user ? (
        <>
          <div className="flex items-center gap-2 min-w-0">
            {sync.user.photo ? (
              <img src={sync.user.photo} alt="" referrerPolicy="no-referrer" className="w-7 h-7 rounded-full shrink-0" />
            ) : (
              <div className="w-7 h-7 rounded-full shrink-0 bg-slate-300" />
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-slate-700">{sync.user.name || sync.user.email}</div>
              {statusText && (
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  {sync.status === 'syncing' && <RefreshCw className="w-3 h-3 animate-spin" />}
                  <span className="truncate">{statusText}</span>
                </div>
              )}
            </div>
            <button type="button" onClick={() => void signOutOfSync()} className={`${btn} h-8 px-2`} title={t('Sign out')}>
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('Sign out')}</span>
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="text-[11px] leading-snug text-slate-500">
            {t('Your moves, Agenda day, games, results, standings and team, the same on your phone, tablet and PC.')}
          </div>
          <button type="button" onClick={() => void signInToSync()} disabled={sync.status === 'connecting'} className={`${btn} w-full`}>
            {sync.status === 'connecting' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <GoogleMark />}
            <span>{sync.status === 'connecting' ? t('Connecting…') : t('Sign in with Google')}</span>
          </button>
        </>
      )}
      {sync.error && (
        <div className="text-[11px] leading-snug text-red-600">
          {sync.error.startsWith('Sync failed (') ? `${t('Sync failed.')} ${sync.error.slice(12, -1)}` : t(sync.error)}
        </div>
      )}
    </div>
  );
}

/** Shown once per device when its saves and the cloud's differ: pick which to keep. */
export function CloudConflictDialog() {
  const { t, formatDate } = usePrefs();
  const { conflict } = useCloudSync();
  if (!conflict) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-slate-900/50 p-3" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-xl bg-white p-4 shadow-xl space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <Cloud className="w-4 h-4 text-brand-orange" />
          {t('Which save do you keep?')}
        </div>
        <p className="text-xs leading-snug text-slate-600">
          {t('This device and your account have a different save of:')}
        </p>
        <ul className="space-y-1">
          {conflict.map((c) => (
            <li key={c.era} className="flex items-baseline justify-between gap-2 rounded-md bg-slate-50 px-2.5 py-1.5 text-xs">
              <span className="font-semibold text-slate-700">{t(ERA_DATASETS[c.era].meta.name)}</span>
              <span className="text-slate-500">{t('cloud: {date}', { date: formatDate(new Date(c.cloudAt).toISOString()) })}</span>
            </li>
          ))}
        </ul>
        <p className="text-[11px] leading-snug text-slate-500">
          {t('The one you do not keep is replaced. If unsure, first Export a backup from ⚙.')}
        </p>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => resolveConflict('cloud')}
            className="h-10 rounded-md bg-brand-navy text-white text-xs font-semibold cursor-pointer"
          >
            {t('Use the one in my account')}
          </button>
          <button
            type="button"
            onClick={() => resolveConflict('device')}
            className="h-10 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
          >
            {t('Keep this device’s and upload it')}
          </button>
        </div>
      </div>
    </div>
  );
}
