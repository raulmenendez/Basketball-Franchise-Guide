import { X } from 'lucide-react';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TeamCrest } from './components/TeamCrest';
import { ERA, TEAMS } from './data/era';
import { usePrefs } from './i18n/PreferencesContext';
import { resolveIdentity } from './teamLook';
import { heroPalette, teamPalette } from './teamTheme';
import { SeasonId } from './types/nba';
import { signInToSync, useCloudSync } from './cloud/sync';

/**
 * The team the player runs in their MyNBA save, one per era. The interface
 * takes that team's colours, as the team looked in the simulated season.
 * Stored value: a team id, '' for "no team" (app colours), missing = never asked.
 */
const keyFor = (eraId: string) => `ui-my-team-${eraId}`;

function readMyTeam(): string | null {
  try {
    return localStorage.getItem(keyFor(ERA.id));
  } catch {
    return null;
  }
}

const MY_TEAM_EVENT = 'my-team-changed';

/** Sets the team of this era from outside the provider (e.g. importing a backup). */
export function setStoredMyTeam(id: string) {
  try {
    localStorage.setItem(keyFor(ERA.id), id);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(MY_TEAM_EVENT));
}

interface MyTeamValue {
  /** Team id, or null when playing with the app's own colours. */
  teamId: string | null;
  season: SeasonId | null;
  openPicker: () => void;
}

const MyTeamContext = createContext<MyTeamValue>({ teamId: null, season: null, openPicker: () => undefined });

export const useMyTeam = () => useContext(MyTeamContext);

const THEME_VARS = [
  '--color-brand-navy',
  '--color-brand-navy-deep',
  '--color-brand-orange',
  '--team-ink-light',
  '--team-ink-dark',
  '--stripe-1',
  '--stripe-2',
  '--stripe-3',
  '--hero-bg',
  '--hero-slab',
  '--hero-on-slab',
  '--hero-accent',
];

export function MyTeamProvider({ season, children }: { season: SeasonId; children: ReactNode }) {
  const { theme } = usePrefs();
  const [stored, setStored] = useState<string | null>(readMyTeam);
  // First visit to this era: ask which team they play with.
  const [pickerOpen, setPickerOpen] = useState(() => stored === null);
  const teamId = stored || null;
  useEffect(() => {
    const sync = () => {
      const v = readMyTeam();
      setStored(v);
      if (v !== null) setPickerOpen(false);
    };
    window.addEventListener(MY_TEAM_EVENT, sync);
    return () => window.removeEventListener(MY_TEAM_EVENT, sync);
  }, []);

  const choose = useCallback((id: string | null) => {
    try {
      localStorage.setItem(keyFor(ERA.id), id ?? '');
    } catch {
      /* ignore */
    }
    setStored(id ?? '');
    setPickerOpen(false);
  }, []);

  // Paint the brand colours with the team's look for this season (rebrands included).
  const identity = teamId ? resolveIdentity(teamId, season) : null;
  const primary = identity?.primary;
  const secondary = identity?.secondary;
  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!primary || !secondary) {
      THEME_VARS.forEach((v) => root.style.removeProperty(v));
      meta?.setAttribute('content', theme === 'dark' ? '#0B1628' : '#13233F');
      return;
    }
    const p = teamPalette(primary, secondary);
    root.style.setProperty('--color-brand-navy', p.navy);
    root.style.setProperty('--color-brand-navy-deep', p.navyDeep);
    root.style.setProperty('--color-brand-orange', p.accent);
    root.style.setProperty('--team-ink-light', p.inkLight);
    root.style.setProperty('--team-ink-dark', p.inkDark);
    root.style.setProperty('--stripe-1', p.stripes[0]);
    root.style.setProperty('--stripe-2', p.stripes[1]);
    root.style.setProperty('--stripe-3', p.stripes[2]);
    const h = heroPalette(primary, secondary);
    root.style.setProperty('--hero-bg', h.bg);
    root.style.setProperty('--hero-slab', h.slab);
    root.style.setProperty('--hero-on-slab', h.onSlab);
    root.style.setProperty('--hero-accent', h.accent);
    meta?.setAttribute('content', h.bg);
  }, [primary, secondary, theme]);

  // Leaving the era (back to the start screen) restores the app colours.
  useEffect(
    () => () => {
      THEME_VARS.forEach((v) => document.documentElement.style.removeProperty(v));
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', document.documentElement.classList.contains('dark') ? '#0B1628' : '#13233F');
    },
    []
  );

  const value = useMemo(() => ({ teamId, season, openPicker: () => setPickerOpen(true) }), [teamId, season]);

  return (
    <MyTeamContext.Provider value={value}>
      {children}
      {pickerOpen && (
        <MyTeamPicker
          season={season}
          current={teamId}
          firstTime={stored === null}
          onChoose={choose}
          onClose={() => (stored === null ? choose(null) : setPickerOpen(false))}
        />
      )}
    </MyTeamContext.Provider>
  );
}

function MyTeamPicker({
  season,
  current,
  firstTime,
  onChoose,
  onClose,
}: {
  season: SeasonId;
  current: string | null;
  firstTime: boolean;
  onChoose: (id: string | null) => void;
  onClose: () => void;
}) {
  const { t } = usePrefs();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const conferences = useMemo(() => {
    const teams = TEAMS.filter((tm) => !tm.expansionSeason || tm.expansionSeason <= season)
      .map((tm) => ({ id: tm.id, conference: tm.conference, look: resolveIdentity(tm.id, season) }))
      .filter((tm) => tm.look)
      .sort((a, b) => a.look!.city.localeCompare(b.look!.city));
    return (['East', 'West'] as const).map((c) => ({ conf: c, teams: teams.filter((tm) => tm.conference === c) }));
  }, [season]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={t('Which team are you playing with?')}
    >
      <button type="button" className="absolute inset-0 bg-[#050a14]/55 cursor-default" aria-label={t('Close')} onClick={onClose} />
      <div className="relative w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl px-4 sm:px-6 pt-2 sm:pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl">
        <div className="w-10 h-1 rounded bg-slate-300 mx-auto mb-3 sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-condensed text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{t(ERA.name)}</div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">{t('Which team are you playing with?')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 -mr-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label={t('Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[13px] text-slate-500 mt-0.5 mb-4">
          {t('The app takes on its colours, as the team looked each season. You can change it under Settings.')}
        </p>
        {firstTime && <SyncHint />}

        {conferences.map(({ conf, teams }) => (
          <section key={conf} className="mb-4">
            <h3 className="font-condensed text-xs font-bold uppercase tracking-[0.14em] text-slate-500 mb-2">
              {t(conf === 'East' ? 'Eastern Conference' : 'Western Conference')}
            </h3>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {teams.map(({ id, look }) => {
                const on = id === current;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onChoose(id)}
                      aria-pressed={on}
                      className={`w-full flex items-center gap-2 min-h-11 px-2 py-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
                        on ? 'border-brand-orange bg-slate-50 ring-2 ring-brand-orange/30' : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <TeamCrest teamId={id} season={season} size="sm" />
                      <span className="min-w-0 leading-tight">
                        <span className="block text-[11px] text-slate-500 truncate">{look!.city}</span>
                        <span className="block text-[13.5px] font-semibold text-slate-900 truncate">{look!.name}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <button
          type="button"
          onClick={() => onChoose(null)}
          className={`w-full min-h-11 rounded-lg border text-sm font-semibold cursor-pointer ${
            !current && !firstTime ? 'border-brand-orange text-slate-900' : 'border-slate-200 text-slate-600 hover:border-slate-400'
          }`}
        >
          {t('No team · keep the app colours')}
        </button>
      </div>
    </div>
  );
}

/** New device: bring the save from your other devices instead of starting afresh. */
function SyncHint() {
  const { t } = usePrefs();
  const sync = useCloudSync();
  if (sync.status === 'off' || sync.user) return null;
  return (
    <div className="-mt-2 mb-4 flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] text-slate-600">
      <span>{t('Already playing on another device?')}</span>
      <button
        type="button"
        onClick={() => void signInToSync()}
        disabled={sync.status === 'connecting'}
        className="shrink-0 h-9 px-3 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-60"
      >
        {sync.status === 'connecting' ? t('Connecting…') : t('Sign in with Google')}
      </button>
    </div>
  );
}

/** Row for the settings menus: shows the current team and opens the picker. */
export function MyTeamSetting({ onOpen }: { onOpen?: () => void }) {
  const { t } = usePrefs();
  const { teamId, season, openPicker } = useMyTeam();
  const look = teamId ? resolveIdentity(teamId, season ?? ERA.startSeason) : null;
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        openPicker();
      }}
      className="w-full flex items-center justify-between gap-2 min-h-10 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-400 text-left cursor-pointer"
    >
      <span className="text-xs font-semibold text-slate-500">{t('Your team')}</span>
      <span className="inline-flex items-center gap-2 min-w-0">
        {teamId && <TeamCrest teamId={teamId} size="sm" />}
        <span className="text-[13px] font-semibold text-slate-900 truncate">{look ? look.name : t('No team')}</span>
      </span>
    </button>
  );
}

