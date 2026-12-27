import { MyTeamSetting, useMyTeam } from '../myTeam';
import { useTeamLine } from '../hooks/useTeamLine';
import { useTeamLook } from '../teamLook';
import { AArrowUp, CalendarDays, ChevronDown, ClipboardList, Compass, Database, Menu, Moon, Settings, Sun, Trophy, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ERA, hasRealLeague, isCurrentSeason } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useLeagueLogo } from '../leagueLogo';
import '../leagueHero.css';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { SeasonNav, SeasonPill } from './SeasonSwitcher';
import { HeroCrest, useHeroInView } from './TeamHero';
import { BackupActions, BackupActionsProps } from './BackupActions';
import { badgeLabel, NavBadges } from '../utils/pendingBadges';

export type ActiveTab = 'queue' | 'signings' | 'retirements' | 'rosters' | 'freeAgents' | 'draft' | 'league' | 'standings' | 'log' | 'timeline' | 'history' | 'gameDay' | 'data';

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
  { id: 'rosters', label: 'Rosters', short: 'Rosters', shortEs: 'Plantillas' },
  { id: 'freeAgents', label: 'Free Agents', short: 'Free Agents', shortEs: 'Libres' },
  { id: 'draft', label: 'Draft', short: 'Draft', shortEs: 'Draft' },
  { id: 'league', label: 'Your league', short: 'League', shortEs: 'Liga' },
  { id: 'standings', label: 'Real NBA', short: 'Real', shortEs: 'Real' },
];
// Era Setup ('timeline'), the Transaction Log ('log') and Data and league ('data') have no tab: on tablet and PC they live in
// the settings menu (⚙), on phones in the menu drawer.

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

/** Era Setup, Transaction Log, Data and league, language, text size, theme and backups grouped behind one icon
 * (tablet and up). Era Setup and the Log moved here from the header tabs (Raúl, 19-dic). */
function SettingsMenu({
  activeTab,
  onSelectTab,
  ...backup
}: Omit<BackupActionsProps, 'onDone'> & { activeTab: ActiveTab; onSelectTab: (tab: ActiveTab) => void }) {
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
        className={`on-hero inline-flex items-center justify-center w-10 h-10 rounded-full border focus-visible:outline-2 focus-visible:outline-brand-orange cursor-pointer ${
          activeTab === 'timeline' || activeTab === 'log' || activeTab === 'data'
            ? 'bg-brand-orange text-brand-navy border-brand-orange'
            : 'bar-solid text-brand-cream'
        }`}
      >
        <Settings className="w-[22px] h-[22px]" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-64 max-h-[calc(100vh-80px)] overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl p-3 space-y-3 text-slate-900">
          <div className="space-y-1 pb-3 border-b border-slate-200">
            {(
              [
                { id: 'timeline', label: t('Era Setup'), icon: Compass },
                { id: 'log', label: t('Transaction Log'), icon: ClipboardList },
                { id: 'data', label: t('Data and league'), icon: Database },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    onSelectTab(id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 h-10 px-2 rounded-md text-sm font-medium cursor-pointer ${
                    isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-brand-orange' : 'text-slate-500'}`} />
                  {label}
                </button>
              );
            })}
          </div>
          <MyTeamSetting onOpen={() => setOpen(false)} />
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
  const { t, lang, seasonShort } = usePrefs();
  const { teamId } = useMyTeam();
  const { getLook } = useTeamLook();
  const leagueLogo = useLeagueLogo();
  const season = state.activeSeason;
  const look = teamId ? getLook(teamId, season) : null;
  const { record } = useTeamLine(teamId, season);
  // While the big header of the home screen is in view, which already says the team, the bar only has the season.
  const overHero = useHeroInView();
  const inBar = !overHero && look;
  const era = isCurrentSeason(season) ? t(ERA.name) : seasonShort(season);
  const wl = record && ` · ${record.w}-${record.l}`;

  return (
    <header className={`hero-bar sticky top-0 z-30 shadow-sm ${overHero ? 'over-hero' : ''}`}>
      {look && <span className="hero-slab" aria-hidden="true" />}
      <div className="hero-bar-in max-w-[1440px] mx-auto px-3 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-2 sm:gap-3 lg:gap-8">
        {/* Brand */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 lg:shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="lg:hidden on-hero bar-solid shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-full border focus-visible:outline-2 focus-visible:outline-brand-orange cursor-pointer text-brand-cream"
            aria-label={mobileMenuOpen ? t('Close menu') : t('Open menu')}
          >
            {mobileMenuOpen ? <X className="w-[22px] h-[22px]" /> : <Menu className="w-[22px] h-[22px]" />}
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('history');
            }}
            className={`${inBar ? 'hidden lg:flex bar-team' : look ? 'hidden lg:flex' : 'hidden sm:flex'} items-center min-w-0`}
          >
            {inBar ? (
              <>
                <HeroCrest look={look} />
                <span>
                  <b>{look.name}</b>
                  <small>{era}{wl}</small>
                </span>
              </>
            ) : (
              // Emblem hidden inside an era for now (Raúl, 12-dic); the start screen keeps it.
            <span className="block min-w-0 leading-none">
              <span className="block font-condensed text-[11px] font-semibold tracking-[0.18em] uppercase text-[var(--hero-accent)]">
                Basketball Guide
              </span>
              <span className="block font-display text-[15px] sm:text-lg font-bold tracking-tight truncate">
                Hoops Era
              </span>
            </span>
            )}
          </a>
        </div>

        {/* Phones and tablets: your team, which opens the seasons; on the home screen, and without a team, era · season */}
        <div className={`lg:hidden on-hero flex-1 min-w-0 h-full flex items-center ${look ? '' : 'justify-center'}`}>
          {inBar ? (
            <SeasonPill state={state} onSelectSeason={onSelectSeason} className="bar-team flex flex-1">
              <HeroCrest look={look} />
              <span>
                <b>{look.name}</b>
                <small>
                  {era}{wl}
                  <ChevronDown className="w-3.5 h-3.5" />
                </small>
              </span>
            </SeasonPill>
          ) : (
            <SeasonNav state={state} onSelectSeason={onSelectSeason} className={look ? 'bar-season bar-solid' : ''} />
          )}
        </div>

        {/* Primary navigation (desktop) */}
        <nav className="on-hero hidden lg:flex items-center gap-4 xl:gap-6 h-full" aria-label={t('Primary sections')}>
          {NAV_ITEMS.filter((item) => item.id !== 'standings' || hasRealLeague(state.activeSeason)).map((item) => {
            const isActive = activeTab === item.id;
            const badge = badges[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-full text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand-orange cursor-pointer ${
                  isActive ? 'text-brand-cream' : 'text-brand-cream/75 hover:text-brand-cream'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {item.id === 'standings' && leagueLogo && <img src={leagueLogo} alt="" className="lgh-item" />}
                  <span className="xl:hidden">{lang === 'es' ? item.shortEs : item.short}</span>
                  <span className="hidden xl:inline">{t(item.label)}</span>
                  {badge &&
                    ('dot' in badge ? (
                      <span aria-hidden="true" className="w-[18px] h-[18px] rounded-full bg-[#dc2626] ring-[1.5px] ring-[#fff]/90" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="min-w-[18px] h-[18px] px-[5px] rounded-full bg-[#dc2626] ring-[1.5px] ring-[#fff]/90 text-[#fff] text-[11px] font-bold leading-[18px] text-center tabular-nums"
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
            <SettingsMenu
              activeTab={activeTab}
              onSelectTab={onSelectTab}
              onExportJson={onExportJson} onImportJson={onImportJson} onResetLedger={onResetLedger} />
          </div>
          {/* Phones and tablets: the real NBA behind the cup; where there is none, its place keeps the season pill centred */}
          <button
            type="button"
            onClick={() => onSelectTab('standings')}
            aria-pressed={activeTab === 'standings'}
            aria-label={badges.standings ? `${t('Real NBA')}, ${badgeLabel(badges.standings, t)}` : t('Real NBA')}
            title={badges.standings ? `${t('Real NBA')} · ${badgeLabel(badges.standings, t)}` : t('Real NBA')}
            className={`${leagueLogo ? 'has-lgh-cup' : ''} on-hero relative lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border focus-visible:outline-2 focus-visible:outline-brand-orange cursor-pointer ${hasRealLeague(state.activeSeason) ? '' : 'invisible'} ${
              activeTab === 'standings'
                ? 'bg-brand-orange text-brand-navy border-brand-orange'
                : 'bar-solid text-brand-cream'
            }`}
          >
            {leagueLogo && <img src={leagueLogo} alt="" className="lgh-cup" />}
            <Trophy className="w-[20px] h-[20px]" strokeWidth={2} />
            {badges.standings && 'count' in badges.standings && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#dc2626] text-[#fff] text-[10.5px] font-bold leading-[17px] text-center tabular-nums ring-2 ring-brand-navy"
              >
                {badges.standings.count > 99 ? '99+' : badges.standings.count}
              </span>
            )}
          </button>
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
            className={`hidden items-center justify-center w-10 h-10 rounded-full border border-brand-cream/20 focus-visible:outline-2 focus-visible:outline-brand-orange cursor-pointer ${
              agendaOpen ? 'bg-brand-orange text-brand-navy border-brand-orange' : 'bg-brand-cream/10 hover:bg-brand-cream/15 text-brand-cream'
            }`}
          >
            <span className="relative inline-flex">
              <CalendarDays className="w-[22px] h-[22px] shrink-0" strokeWidth={2} />
              {badges.history && 'count' in badges.history && (
                <span
                  aria-hidden="true"
                  className="absolute -top-3.5 -right-3.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#dc2626] text-[#fff] text-[10.5px] font-bold leading-[17px] text-center tabular-nums ring-2 ring-brand-navy"
                >
                  {badges.history.count > 99 ? '99+' : badges.history.count}
                </span>
              )}
              {badges.history && 'dot' in badges.history && (
                <span aria-hidden="true" className="absolute -top-3.5 -right-3.5 w-[17px] h-[17px] rounded-full bg-[#dc2626] ring-2 ring-brand-navy" />
              )}
            </span>
          </button>
        </div>
      </div>
      {!look && <div className="h-1 retro-stripes" aria-hidden="true" />}
    </header>
  );
}
