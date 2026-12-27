import { Database, FileText, Gauge, History, Layers, Printer, Sliders, UserMinus, Wrench } from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { SliderSetting } from '../data/gameplaySliders';
import { SEASON_SLIDER_PROFILES } from '../data/era';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { Rich } from '../i18n/Rich';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { PWAInstallButton } from './PWAInstallButton';
import { automationSettings, eraControlSettings, GAME_SPEED_TIP, SettingRow, Tone } from '../data/eraSetup';
import { DossierModal, usePrintDossier } from './EraDossier';

type EraSetupSection = 'league' | 'sliders' | 'retirements' | 'roadmap';

interface TimelineViewProps {
  state: LeagueLedgerState;
  onOpenHistory: () => void;
  onOpenData: () => void;
}

const SECTIONS: { id: EraSetupSection; num: string; Icon: typeof Wrench; label: string; short: string }[] = [
  { id: 'league', num: '01', Icon: Wrench, label: 'League & Drafts', short: 'League' },
  { id: 'sliders', num: '02', Icon: Sliders, label: 'Gameplay Sliders', short: 'Sliders' },
  { id: 'retirements', num: '03', Icon: UserMinus, label: 'Retirements', short: 'Retirements' },
  { id: 'roadmap', num: '04', Icon: Layers, label: 'Season Roadmap', short: 'Roadmap' },
];

const sectionDomId = (id: EraSetupSection) => `era-setup-${id}`;

function jumpTo(id: EraSetupSection) {
  document.getElementById(sectionDomId(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Section shortcuts: a card index under the page header, plus a compact bar
 * that sticks under the app header once the index scrolls away, highlighting
 * the section on screen. Every section stays on the page; tapping just jumps.
 */
function SectionNav({ current }: { current: EraSetupSection | null }) {
  const { t } = usePrefs();
  const indexRef = useRef<HTMLElement>(null);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    const el = indexRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <nav ref={indexRef} aria-label={t('Jump to section')} className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {SECTIONS.map(({ id, num, Icon, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => jumpTo(id)}
            className="group flex items-center gap-3 min-h-14 px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:border-slate-400 text-left cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-red-50 text-red-700 shrink-0">
              <Icon className="w-4.5 h-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block font-condensed text-sm font-bold text-red-700 leading-none">{num}</span>
              <span className="block text-sm font-semibold text-slate-900 leading-tight mt-0.5">{t(label)}</span>
            </span>
          </button>
        ))}
      </nav>

      <div
        aria-hidden={!showBar}
        className={`fixed left-0 right-0 top-[60px] lg:top-[117px] lg:left-[max(0px,calc((100vw-1440px)/2))] lg:right-[calc(max(0px,calc((100vw-1440px)/2))+var(--agenda-w,360px))] xl:right-[calc(max(0px,calc((100vw-1440px)/2))+var(--agenda-w,420px))] z-20 transition-all duration-200 ${
          showBar ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        <div className="bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
          <div className="max-w-[1440px] mx-auto px-2 sm:px-6 py-1.5 grid grid-cols-4 gap-1">
            {SECTIONS.map(({ id, num, short }) => {
              const active = current === id;
              return (
                <button
                  key={id}
                  type="button"
                  tabIndex={showBar ? 0 : -1}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => jumpTo(id)}
                  className={`h-10 px-1 rounded-md text-[13px] font-medium whitespace-nowrap truncate cursor-pointer transition-colors ${
                    active ? 'bg-brand-navy text-brand-cream dark:bg-brand-orange dark:text-brand-navy' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-condensed font-bold mr-1 opacity-80">{num}</span>
                  {t(short)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

/** Which section is under the sticky bars right now. */
function useCurrentSection() {
  const [current, setCurrent] = useState<EraSetupSection | null>(null);
  useEffect(() => {
    const onScroll = () => {
      const line = window.innerWidth >= 1024 ? 272 : 200;
      let found: EraSetupSection | null = null;
      for (const { id } of SECTIONS) {
        const el = document.getElementById(sectionDomId(id));
        if (el && el.getBoundingClientRect().top <= line) found = id;
      }
      setCurrent(found);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return current;
}

const TONE_CLASS: Record<Tone, string> = {
  off: 'text-red-700',
  on: 'text-emerald-700',
  neutral: 'text-slate-900',
};

function SettingsBlock({
  title,
  path,
  rows,
  showMenu = false,
}: {
  title: string;
  path: string;
  rows: (SettingRow & { whyVars?: Record<string, string> })[];
  showMenu?: boolean;
}) {
  const { t } = usePrefs();
  return (
    <div className="pt-4 border-t border-slate-100 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
        <h4 className="font-display text-xs font-semibold text-slate-900 tracking-wide">{title}</h4>
        <span className="font-mono text-[11px] text-slate-500">{path}</span>
      </div>

      {/* Phone: stacked */}
      <ul className="sm:hidden divide-y divide-slate-100 border-y border-slate-100">
        {rows.map((row) => (
          <li key={row.setting} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium text-slate-900">
                {row.setting}
                {showMenu && <span className="ml-1.5 text-[11px] font-normal text-slate-500">{t(row.menu)}</span>}
              </span>
              <span className={`font-mono text-xs font-semibold shrink-0 text-right ${TONE_CLASS[row.tone]}`}>
                {t(row.value)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              <Rich text={t(row.why, row.whyVars)} />
            </p>
          </li>
        ))}
      </ul>

      {/* Tablet+: table */}
      <div className="hidden sm:block overflow-x-auto -mx-6 px-6">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 tracking-wide uppercase">
              {showMenu && <th className="py-2 pr-3 whitespace-nowrap">{t('Menu')}</th>}
              <th className={`py-2 ${showMenu ? 'px-3' : 'pr-3'} whitespace-nowrap`}>{t('MyNBA Setting')}</th>
              <th className="py-2 px-3 whitespace-nowrap">{t('Recommended Value')}</th>
              <th className="py-2 pl-3">{t('Why It Keeps Total Control')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {rows.map((row) => (
              <tr key={row.setting} className="hover:bg-slate-50/70">
                {showMenu && <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap align-top">{t(row.menu)}</td>}
                <td className={`py-2.5 ${showMenu ? 'px-3' : 'pr-3'} font-medium text-slate-900 whitespace-nowrap align-top`}>
                  {row.setting}
                </td>
                <td className={`py-2.5 px-3 font-mono font-semibold whitespace-nowrap align-top ${TONE_CLASS[row.tone]}`}>
                  {t(row.value)}
                </td>
                <td className="py-2.5 pl-3 text-slate-600 leading-relaxed align-top">
                  <Rich text={t(row.why, row.whyVars)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StepBlock({ step, title, children }: { step: string; title: string; children: ReactNode }) {
  return (
    <div>
      <div className="font-mono text-xs font-semibold text-red-700 mb-1">{step}</div>
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{children}</p>
    </div>
  );
}

function SectionHeader({
  num,
  Icon,
  title,
  aside,
}: {
  num: string;
  Icon: typeof Wrench;
  title: string;
  aside?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-red-700 shrink-0" />
        <h2 className="font-display text-base font-semibold text-slate-900">
          <span className="font-condensed text-lg font-bold text-red-700 mr-2">{num}</span>
          {title}
        </h2>
      </div>
      {aside && <span className="text-xs text-slate-500 hidden sm:inline">{aside}</span>}
    </div>
  );
}

export function TimelineView({ state, onOpenHistory, onOpenData }: TimelineViewProps) {
  const { t, seasonLabel } = usePrefs();
  const currentSection = useCurrentSection();
  const [dossierOpen, setDossierOpen] = useState(false);
  const { print, portal: printPortal } = usePrintDossier();

  const [selectedSliderSeason, setSelectedSliderSeason] = useState<SeasonId>(state.activeSeason);

  useEffect(() => {
    setSelectedSliderSeason(state.activeSeason);
  }, [state.activeSeason]);

  const activeSliderProfile =
    SEASON_SLIDER_PROFILES.find((p) => p.seasonId === selectedSliderSeason) ??
    SEASON_SLIDER_PROFILES[0];


  const categoryLabel = (c: SliderSetting['category']) => t(c);
  const controlSettings = eraControlSettings();
  const g = ERA.guide;
  const range = { range: ERA.range };

  const benchmarks = [
    { label: 'NBA Avg PPG', value: activeSliderProfile.nbaBenchmarks.ppg },
    { label: 'League Pace', value: activeSliderProfile.nbaBenchmarks.pace },
    { label: '2K Game Speed', value: activeSliderProfile.nbaBenchmarks.gameSpeed },
    { label: '3PA / Game', value: activeSliderProfile.nbaBenchmarks.threePa, accent: true },
    { label: 'League 3P%', value: activeSliderProfile.nbaBenchmarks.threePct },
    { label: 'FTA / Game', value: activeSliderProfile.nbaBenchmarks.fta },
  ];

  return (
    <div className="space-y-8">
      <DossierModal open={dossierOpen} onClose={() => setDossierOpen(false)} onPrint={print} />
      {printPortal}
      {/* Page Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500 mb-1">
              {t('NBA 2K MyNBA {era} Blueprint', { era: t(ERA.name) })}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
              {t('Era Setup & Simulation Guide ({range})', range)}
            </h1>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              {t('Organized step-by-step from pre-save roster settings and annual draft classes to gameplay sliders, player retirements, and your decade roadmap.')}
            </p>
          </div>
          <div className="shrink-0 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDossierOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              {t('Printable Dossier')}
            </button>
            <button
              type="button"
              onClick={print}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t('Export PDF')}
            </button>
            <PWAInstallButton variant="compact" />
          </div>
        </div>

        <SectionNav current={currentSection} />
      </div>

      {/* 01 · LEAGUE SETUP & ANNUAL DRAFTS */}
      {(
        <section id={sectionDomId('league')} className="space-y-3 scroll-mt-32 lg:scroll-mt-48">
          <SectionHeader
            num="01"
            Icon={Wrench}
            title={t('League Settings & Annual Draft Classes')}
            aside={t('Pre-Tipoff & Offseason Prep')}
          />

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {/* Part A */}
            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {t('A. MyNBA Settings (Zero Pre-Edit Roster Method)')}
                </h3>
                <span className="text-xs text-slate-500">{t('Set once at save creation')}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-slate-100">
                <StepBlock step={t(g.step1Label)} title={t(g.step1Title)}>
                  <Rich text={t(g.step1Body)} />
                </StepBlock>
                <StepBlock step={t('Step 2 · Prevent CPU Chaos')} title={t('Enable Trade Override & Approval')}>
                  <Rich text={t('In **MyNBA Settings > Trade**, turn **Trade Override ON** and **Trade Approval ON** (or turn CPU Trades OFF). This stops AI teams from making random swaps while letting you force exact real-life trades.')} />
                </StepBlock>
                <StepBlock step={t('Step 3 · Execute Season Ledger')} title={t('Follow Trades & Deadlines')}>
                  <Rich text={t('As you sim to each date or trade deadline, check the **Trades** tab. Choose **Mark Executed** for historical accuracy, **Skip** for alternate timelines, or **Edit & Apply** if draft classes shifted.')} />
                </StepBlock>
              </div>

              {/* Control settings */}
              <SettingsBlock
                title={t('Trade & Commissioner Control Settings (Prevent CPU-CPU Trades)')}
                path="MyNBA Settings > Trade / League"
                rows={controlSettings}
                showMenu
              />

              {/* Team automation */}
              <SettingsBlock
                title={t('Team Automation Settings (Configured for All Teams)')}
                path="MyNBA Settings > Team Automation"
                rows={automationSettings()}
              />
            </div>

            {/* Part B */}
            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {t(g.partBTitle)}
                </h3>
                <span className="text-xs text-slate-500">{t(g.partBRange)}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-slate-100">
                {g.partBSteps.map((st) => (
                  <StepBlock key={st.label} step={t(st.label)} title={t(st.title)}>
                    <Rich text={t(st.body)} />
                  </StepBlock>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
                {g.resources.map((r) => (
                  <div key={r.label}>
                    <span className="font-semibold text-slate-800">{t(r.label)}</span>{' '}
                    <Rich text={t(r.body)} />
                  </div>
                ))}
              </div>
            </div>

            {/* Team logos */}
            <div className="p-4 sm:p-6 space-y-3 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {t('C. Team Logos (Optional · Device Only)')}
                </h3>
                <span className="text-xs text-slate-500">{t('Stored on this device')}</span>
              </div>
              <button
                type="button"
                onClick={onOpenData}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                {t('Import or remove logos in Data and league')}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 02 · GAMEPLAY & SIM SLIDERS */}
      {(
        <section id={sectionDomId('sliders')} className="space-y-3 scroll-mt-32 lg:scroll-mt-48">
          <SectionHeader
            num="02"
            Icon={Sliders}
            title={t('Gameplay & Sim Sliders by Year ({range})', range)}
            aside={t('0–100 Scale · 12-Min Quarters')}
          />

          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
            <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
              {t('Tune these NBA 2K gameplay and simulation sliders at the start of each season so 3-point attempts, game speed/rhythm, pace, foul calls, and defense reflect real NBA history.')}
            </p>

            <div className="flex gap-3 rounded-lg border border-red-200 bg-red-50 p-3 sm:p-4">
              <Gauge className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-900">{t('Game Speed Pro Tip (42–45 Setting):')}</span>{' '}
                <Rich text={t(GAME_SPEED_TIP)} />
              </p>
            </div>

            {/* Season selector */}
            <div>
              <div
                className="grid grid-cols-4 sm:flex sm:flex-wrap gap-1.5 p-1 bg-slate-100 rounded-md"
                role="tablist"
                aria-label={t('Select season slider preset')}
              >
                {SEASON_SLIDER_PROFILES.map((profile) => {
                  const isSelected = profile.seasonId === activeSliderProfile.seasonId;
                  const isCurrentSimSeason =
                    profile.seasonId ===
                    state.activeSeason;
                  return (
                    <button
                      key={profile.seasonId}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedSliderSeason(profile.seasonId)}
                      className={`px-2.5 py-1.5 min-h-10 sm:min-h-8 rounded text-xs font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'bg-white text-slate-900 font-semibold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {profile.shortLabel}
                      {isCurrentSimSeason && <span className="ml-1 text-red-700">●</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Benchmarks */}
            <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 py-3.5 border-y border-slate-100">
              {benchmarks.map((b) => (
                <div key={b.label}>
                  <div className="text-[11px] font-medium text-slate-500">{t(b.label)}</div>
                  <div
                    className={`font-mono text-base sm:text-lg font-semibold tabular-nums ${
                      b.accent ? 'text-red-700' : 'text-slate-900'
                    }`}
                  >
                    {b.value}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">
                {t('{season} focus:', { season: seasonLabel(activeSliderProfile.seasonId) })}
              </span>{' '}
              {activeSliderProfile.eraRuleNote}
            </p>

            {/* Phone: stacked sliders */}
            <ul className="sm:hidden divide-y divide-slate-100 border-y border-slate-100">
              {activeSliderProfile.sliders.map((row) => (
                <li key={row.sliderName} className="py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-slate-900">{row.sliderName}</span>
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                      {row.value}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-500">{categoryLabel(row.category)}</span>
                    {row.deltaNote && <span className="font-mono font-medium text-red-700">{row.deltaNote}</span>}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{row.effect}</p>
                </li>
              ))}
            </ul>

            {/* Tablet+: table */}
            <div className="hidden sm:block overflow-x-auto -mx-6 px-6">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 tracking-wide uppercase">
                    <th className="py-2 pr-3 whitespace-nowrap">{t('Area')}</th>
                    <th className="py-2 px-3 whitespace-nowrap">{t('2K Slider')}</th>
                    <th className="py-2 px-3 whitespace-nowrap">{t('Recommended')}</th>
                    <th className="py-2 pl-3">{t('Why / Simulation Impact')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {activeSliderProfile.sliders.map((row) => (
                    <tr key={row.sliderName} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap align-top">
                        {categoryLabel(row.category)}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap align-top">
                        {row.sliderName}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap align-top">
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">{row.value}</span>
                        {row.deltaNote && (
                          <span className="ml-2 font-mono text-[11px] font-medium text-red-700">{row.deltaNote}</span>
                        )}
                      </td>
                      <td className="py-2.5 pl-3 text-slate-600 leading-relaxed align-top">{row.effect}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-800">{t('Quarter Length & Normalization:')}</span>{' '}
                <Rich text={t('Use **12-Min Sim & Played Quarters** (Normalization OFF), or enable **Normalize Played to Sim Minutes** if you play shorter 6–8 min games.')} />
              </div>
              <div>
                <span className="font-semibold text-slate-800">{t('Key Era Turning Points:')}</span>{' '}
                <Rich text={t(g.turningPoints)} />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 03 · RETIREMENTS WORKFLOW */}
      {(
        <section id={sectionDomId('retirements')} className="space-y-3 scroll-mt-32 lg:scroll-mt-48">
          <SectionHeader
            num="03"
            Icon={UserMinus}
            title={t('Player Retirements Workflow (Real-life & Manual)')}
            aside={t('Reversible Anytime')}
          />

          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StepBlock step={t('Step 1 · Real-life Moves')} title={t('Follow Real-Life Departures')}>
                <Rich text={t(g.retireStep1)} />
              </StepBlock>
              <StepBlock step={t('Step 2 · Sync 2K Offseasons')} title={t('Force or Delay CPU Retirements')}>
                <Rich text={t(g.retireStep2)} />
              </StepBlock>
              <StepBlock step={t('Step 3 · Manual Retire & Comebacks')} title={t('Retire or Restore Any Player')}>
                <Rich text={t('In **Rosters > Live Simulated > Team Detail**, click **Retire** next to any player (including custom additions) to retire them immediately. Click **Restore** in the team’s **Retired From** list—or **Undo** in the Log—for comebacks.')} />
              </StepBlock>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-800">{t('Locked Starting Baseline:')}</span>{' '}
                <Rich text={t('Retiring players only updates your **Live Simulated** rosters; your **2K Start ({start})** baseline remains untouched.', { start: ERA.startLabel })} />
              </div>
              <div>
                <span className="font-semibold text-slate-800">{t(g.extraNote.label)}</span>{' '}
                {t(g.extraNote.body)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 04 · SEASON ROADMAP: lives in its own view now (strip button) */}
      <section id={sectionDomId('roadmap')} className="space-y-3 scroll-mt-32 lg:scroll-mt-48">
        <SectionHeader
          num="04"
          Icon={Layers}
          title={t('Season-by-Season Trade & Retirement Roadmap')}
          aside={ERA.range}
        />
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-slate-600 max-w-2xl">
            {t('The season-by-season story, yours and the real one, is in the Agenda (calendar button at the top), under «Seasons».')}
          </p>
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-11 sm:min-h-9 rounded-md bg-brand-orange hover:brightness-110 text-brand-navy text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            <History className="w-4 h-4" />
            {t('Open Seasons')}
          </button>
        </div>
      </section>
    </div>
  );
}
