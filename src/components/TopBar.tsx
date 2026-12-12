import { AArrowUp, CalendarDays, Menu, Moon, Settings, Sun, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { SeasonPill } from './SeasonSwitcher';
import { BackupActions, BackupActionsProps } from './BackupActions';
import { badgeLabel, NavBadges } from '../utils/pendingBadges';

export type ActiveTab = 'queue' | 'signings' | 'retirements' | 'rosters' | 'freeAgents' | 'draft' | 'log' | 'timeline' | 'history';

interface TopBarProps extends Omit<BackupActionsProps, 'onDone'> {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  /** Still to do in the active season, per section */
  badges?: NavBadges;
  /** Opens the season Agenda (by date). It took the place of the "Custom Trade" button, which is
   * still reachable from each trade card (Customize) and from a player's action sheet. */
  onOpenAgenda: () => void;
  agendaOpen?: boolean;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  state: LeagueLedgerState;
  onSelectSeason: (season: SeasonId) => void;
}

export const NAV_ITEMS: { id: ActiveTab; label: string; short: string; shortEs: string }[] = [
  { id: 'queue', label: 'Trades', short: 'Trades', shortEs: 'Traspasos' },
  { id: 'signings', label: 'Signings', short: 'Signings', shortEs: 'Fichajes' },
  { id: 'retirements', label: 'Retirements', short: 'Retire', shortEs: 'Retiradas' },
  { id: 'rosters', label: 'League Rosters', short: 'Rosters', shortEs: 'Plantillas' },
  { id: 'freeAgents', label: 'Free Agents', short: 'Free Agents', shortEs: 'Libres' },
  { id: 'draft', label: 'Draft', short: 'Draft', shortEs: 'Draft' },
  { id: 'log', label: 'Transaction Log', short: 'Log', shortEs: 'Registro' },
  { id: 'timeline', label: 'Era Setup', short: 'Era Setup', shortEs: 'Era' },
];

export function LanguageToggle({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { lang, setLang, t } = usePrefs();
  const base =
    tone === 'dark'
      ? 'bg-brand-cream/10 text-brand-cream/70'
      : 'bg-slate-100 text-slate-600';
  const active =
    tone === 'dark' ? 'bg-brand-cream text-brand-navy' : 'bg-white text-slate-900 shadow-xs';
  return (
    <div
      role="group"
      aria-label={t('Language')}
      className={`inline-flex items-center p-0.5 rounded-md text-[11px] font-semibold ${base}`}
    >
      {(
        [
          { id: 'en', label: 'EN', title: 'English' },
          { id: 'es', label: 'ES', title: 'Español (España)' },
        ] as const
      ).map((opt) => (
        <button
          key={opt.id}
          type="button"
          title={opt.title}
          aria-pressed={lang === opt.id}
          onClick={() => setLang(opt.id)}
          className={`min-w-9 h-8 px-2 rounded cursor-pointer transition-colors ${
            lang === opt.id ? active : 'hover:opacity-100 opacity-90'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function ThemeToggle({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { theme, setTheme, t } = usePrefs();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? t('Switch to light mode') : t('Switch to dark mode')}
      title={isDark ? t('Switch to light mode') : t('Switch to dark mode')}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-md cursor-pointer transition-colors ${
        tone === 'dark'
          ? 'text-brand-cream/80 hover:text-brand-cream hover:bg-brand-cream/10'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
      }`}
    >
      {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
    </button>
  );
}

type TextSize = 'normal' | 'large' | 'xlarge';
const TEXT_SIZES: { id: TextSize; label: string }[] = [
  { id: 'normal', label: 'A' },
  { id: 'large', label: 'A+' },
  { id: 'xlarge', label: 'A++' },
];

function applyTextSize(size: TextSize) {
  const cl = document.documentElement.classList;
  cl.remove('text-large', 'text-xlarge');
  if (size !== 'normal') cl.add(`text-${size}`);
  localStorage.setItem('ui-text-size', size);
}

export function TextSizeToggle({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { t } = usePrefs();
  const [size, setSize] = useState<TextSize>(() => {
    const s = localStorage.getItem('ui-text-size');
    return s === 'large' || s === 'xlarge' ? s : 'normal';
  });

  const cycle = useCallback(() => {
    const idx = TEXT_SIZES.findIndex((s) => s.id === size);
    const next = TEXT_SIZES[(idx + 1) % TEXT_SIZES.length];
    applyTextSize(next.id);
    setSize(next.id);
  }, [size]);

  useEffect(() => {
    applyTextSize(size);
  }, []);

  const label = TEXT_SIZES.find((s) => s.id === size)!.label;
  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={t('Text size: {size}', { size: label })}
      title={t('Text size: {size}', { size: label })}
      className={`inline-flex items-center justify-center gap-0.5 min-w-9 h-9 px-1.5 rounded-md cursor-pointer transition-colors text-xs font-bold ${
        tone === 'dark'
          ? 'text-brand-cream/80 hover:text-brand-cream hover:bg-brand-cream/10'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
      }`}
    >
      <AArrowUp className="w-4 h-4" />
      {size !== 'normal' && <span className="text-[10px]">{label}</span>}
    </button>
  );
}

/** Language, text size and theme grouped behind one icon (tablet and up). */
function SettingsMenu(backup: Omit<BackupActionsProps, 'onDone'>) {
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t('Settings')}
        title={t('Settings')}
        className="inline-flex items-center justify-center w-10 h-10 rounded-md text-brand-cream/80 hover:text-brand-cream hover:bg-brand-cream/10 cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-orange"
      >
        <Settings className="w-5 h-5" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-64 max-h-[calc(100vh-80px)] overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl p-3 space-y-3 text-slate-900">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">{t('Language')}</span>
            <LanguageToggle tone="light" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">{t('Text size')}</span>
            <TextSizeToggle tone="light" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">{t('Theme')}</span>
            <ThemeToggle tone="light" />
          </div>
          <div className="pt-3 border-t border-slate-200">
            <BackupActions {...backup} onDone={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

export function TopBar({
  activeTab,
  onSelectTab,
  badges = {},
  onOpenAgenda,
  agendaOpen = false,
  mobileMenuOpen,
  onToggleMobileMenu,
  state,
  onSelectSeason,
  onExportJson,
  onImportJson,
  onResetLedger,
}: TopBarProps) {
  const { t, lang } = usePrefs();
  const iconUrl = `${import.meta.env.BASE_URL}icon.svg`;

  return (
    <header className="sticky top-0 z-30 bg-brand-navy text-brand-cream dark:bg-brand-navy-deep shadow-sm">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-3 lg:gap-8">
        {/* Brand */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 lg:shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-1 rounded-md text-brand-cream/80 hover:text-brand-cream hover:bg-brand-cream/10 focus-visible:outline-2 focus-visible:outline-brand-orange cursor-pointer"
            aria-label={mobileMenuOpen ? t('Close menu') : t('Open menu')}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('queue');
            }}
            className="flex items-center gap-2.5 min-w-0"
          >
            <img src={iconUrl} alt="" className="w-8 h-8 lg:w-9 lg:h-9 rounded-lg shrink-0" />
            <span className="hidden sm:block min-w-0 leading-none">
              <span className="block font-condensed text-[11px] font-semibold tracking-[0.18em] uppercase text-brand-orange">
                NBA 2K Eras
              </span>
              <span className="block font-display text-[15px] sm:text-lg font-bold tracking-tight truncate">
                Franchise Guide
              </span>
            </span>
          </a>
          <div className="lg:hidden min-w-0 ml-1 sm:ml-3">
            <SeasonPill state={state} onSelectSeason={onSelectSeason} />
          </div>
        </div>

        {/* Primary navigation (desktop) */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-6 h-full" aria-label={t('Primary sections')}>
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const badge = badges[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-full text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand-orange cursor-pointer ${
                  isActive ? 'text-brand-cream' : 'text-brand-cream/60 hover:text-brand-cream'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="xl:hidden">{lang === 'es' ? item.shortEs : item.short}</span>
                  <span className="hidden xl:inline">{t(item.label)}</span>
                  {badge &&
                    ('dot' in badge ? (
                      <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#f59e0b]" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="min-w-[18px] h-[18px] px-[5px] rounded-full bg-[#dc2626] text-[#fff] text-[11px] font-bold leading-[18px] text-center tabular-nums"
                      >
                        {badge.count > 99 ? '99+' : badge.count}
                      </span>
                    ))}
                  {badge && <span className="sr-only">, {badgeLabel(badge, t)}</span>}
                </span>
                {isActive && (
                  <span
                    className="absolute left-0 right-0 bottom-0 h-[3px] rounded-t bg-brand-orange"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Preferences + primary action */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden sm:block">
            <SettingsMenu onExportJson={onExportJson} onImportJson={onImportJson} onResetLedger={onResetLedger} />
          </div>
          <button
            type="button"
            onClick={onOpenAgenda}
            aria-pressed={agendaOpen}
            aria-label={
              badges.history && 'count' in badges.history
                ? `${t('Season agenda')}, ${badgeLabel(badges.history, t)}`
                : badges.history
                  ? `${t('Season agenda')}, ${t('Set the day your save is on')}`
                  : t('Season agenda')
            }
            className={`inline-flex items-center justify-center gap-2 w-11 h-11 sm:h-10 md:w-auto md:px-4 lg:w-10 lg:px-0 xl:w-auto xl:px-4 rounded-md bg-brand-orange hover:brightness-110 text-brand-navy text-sm font-semibold transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cream cursor-pointer ${
              agendaOpen ? 'ring-2 ring-brand-cream ring-offset-2 ring-offset-brand-navy' : ''
            }`}
          >
            <span className="relative inline-flex">
              <CalendarDays className="w-5 h-5 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.25} />
              {badges.history && 'count' in badges.history && (
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 -right-3 min-w-[17px] h-[17px] px-1 rounded-full bg-[#dc2626] text-[#fff] text-[10.5px] font-bold leading-[17px] text-center tabular-nums ring-2 ring-brand-orange"
                >
                  {badges.history.count > 99 ? '99+' : badges.history.count}
                </span>
              )}
              {badges.history && 'dot' in badges.history && (
                <span aria-hidden="true" className="absolute -top-1 -right-1.5 w-[9px] h-[9px] rounded-full bg-[#dc2626] ring-2 ring-brand-orange" />
              )}
            </span>
            <span className="hidden md:inline lg:hidden xl:inline">{t('Agenda')}</span>
          </button>
        </div>
      </div>
      <div className="h-1 retro-stripes" aria-hidden="true" />
    </header>
  );
}
