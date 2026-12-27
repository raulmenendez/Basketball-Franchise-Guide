import { Check, ChevronDown, LayoutGrid, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ERA, isCurrentSeason, HISTORICAL_RETIREMENTS, HISTORICAL_SIGNINGS, HISTORICAL_TRADES, SEASONS } from '../data/era';
import { ERA_DATASETS, EraId, isSeasonReady } from '../data/eras';
import { isMoveShown } from '../data/keyMoves';
import { useEraSwitch } from '../eraContext';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, SeasonId } from '../types/nba';

interface SeasonNavProps {
  state: LeagueLedgerState;
  onSelectSeason: (season: SeasonId) => void;
}


function seasonProgress(state: LeagueLedgerState, season: SeasonId, showAll: boolean) {
  const trades = HISTORICAL_TRADES.filter((tr) => tr.season === season && isMoveShown(tr.id, showAll));
  const rets = HISTORICAL_RETIREMENTS.filter((r) => r.season === season && isMoveShown(r.id, showAll));
  const signings = HISTORICAL_SIGNINGS.filter((sg) => sg.season === season && isMoveShown(sg.id, showAll));
  const tradesDecided = trades.filter((tr) => state.decisions[tr.id]).length;
  const retsDecided = rets.filter((r) => state.retirementDecisions?.[r.id]).length;
  const signingsDecided = signings.filter((sg) => state.signingDecisions?.[sg.id]).length;
  const total = trades.length + rets.length + signings.length;
  const done = tradesDecided + retsDecided + signingsDecided;
  return { trades, rets, signings, tradesDecided, retsDecided, signingsDecided, total, done, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** "Jordan Era" -> "Jordan". Era names are proper nouns, except "Current Season", which is translated. */
function shortEraName(id: EraId, t: (text: string) => string) {
  if (id === 'modern') return t(ERA_DATASETS[id].meta.name);
  return ERA_DATASETS[id].meta.name.replace(/\s*Era\s*/i, '').trim();
}

/* ------------------------------------------------------------------ */
/* Pill: era + season, opens the picker                               */
/* ------------------------------------------------------------------ */

export function SeasonPill({ state, onSelectSeason, tone = 'dark', className = '', children }: SeasonNavProps & { tone?: 'dark' | 'light'; className?: string; /** Another look for the button: only `className` styles it. */ children?: ReactNode }) {
  const { t, seasonShort } = usePrefs();
  const { eraId } = useEraSwitch();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);


  const base =
    tone === 'dark'
      ? 'bg-brand-cream/10 border-brand-cream/20 text-brand-cream hover:bg-brand-cream/15'
      : 'bg-white border-slate-200 text-slate-900 hover:bg-slate-50';

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('Change era and season ({era} · {season})', { era: t(ERA.name), season: isCurrentSeason(state.activeSeason) ? '' : seasonShort(state.activeSeason) })}
        className={children ? className : `inline-flex items-center gap-1.5 h-10 pl-3 pr-2 max-[379px]:pl-2.5 max-[379px]:pr-1.5 max-[379px]:gap-1 rounded-full border whitespace-nowrap min-w-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-brand-orange ${base} ${className}`}
      >
        {children ?? (<>
        <span className="font-condensed font-bold uppercase tracking-wide text-[15px] text-brand-orange leading-none">
          {/* The Current Season's name says it all; the ones you simulate after it go by their year. */}
          {(eraId !== 'modern' || isCurrentSeason(state.activeSeason)) && shortEraName(eraId, t)}
        </span>
        {!isCurrentSeason(state.activeSeason) && (
          <span className="font-condensed font-extrabold text-[19px] leading-none tabular-nums">
            {seasonShort(state.activeSeason)}
          </span>
        )}
        <ChevronDown className={`w-4 h-4 shrink-0 max-[379px]:w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        </>)}
      </button>
      {open &&
        createPortal(
        <SeasonPickerPanel
          anchor={buttonRef.current}
          state={state}
          onSelectSeason={(s) => {
            onSelectSeason(s);
            setOpen(false);
          }}
          onClose={() => {
            setOpen(false);
            buttonRef.current?.focus();
          }}
        />,
          document.body
        )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Picker: bottom sheet on phones, anchored panel from 640px up       */
/* ------------------------------------------------------------------ */

function SeasonPickerPanel({
  anchor,
  state,
  onSelectSeason,
  onClose,
}: {
  anchor: HTMLElement | null;
  state: LeagueLedgerState;
  onSelectSeason: (s: SeasonId) => void;
  onClose: () => void;
}) {
  const { t, seasonShort, seasonLabel, showAllMoves } = usePrefs();
  const { openHome } = useEraSwitch();
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const place = useCallback(() => {
    if (!anchor || window.innerWidth < 640) return setPos(null);
    const r = anchor.getBoundingClientRect();
    const width = Math.min(520, window.innerWidth - 32);
    const left = Math.max(16, Math.min(r.left, window.innerWidth - width - 16));
    setPos({ top: r.bottom + 8, left });
  }, [anchor]);

  useLayoutEffect(() => {
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [place]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    panelRef.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
    // Lock page scroll behind the phone sheet.
    const prevOverflow = document.body.style.overflow;
    if (window.innerWidth < 640) document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const allTrades = HISTORICAL_TRADES.filter((tr) => isMoveShown(tr.id, showAllMoves));
  const allRets = HISTORICAL_RETIREMENTS.filter((r) => isMoveShown(r.id, showAllMoves));
  const allSignings = HISTORICAL_SIGNINGS.filter((sg) => isMoveShown(sg.id, showAllMoves));
  const executed = allTrades.filter((tr) => state.decisions[tr.id] === 'executed').length;
  const skipped = allTrades.filter((tr) => state.decisions[tr.id] === 'skipped').length;
  const pending = allTrades.length - executed - skipped;
  const retired = allRets.filter((r) => state.retirementDecisions?.[r.id] === 'executed').length;
  const signed = allSignings.filter((sg) => state.signingDecisions?.[sg.id] === 'executed').length;
  const manualRetired = Object.keys(state.manualRetirements ?? {}).length;



  const kpi = (value: number | string, label: string, color = 'text-slate-900') => (
    <div className="min-w-0">
      <div className={`font-mono text-base font-semibold tabular-nums ${color}`}>{value}</div>
      <div className="text-[11px] text-slate-500 truncate">{label}</div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <div className="absolute inset-0 bg-black/45 sm:bg-black/20" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('Era and season')}
        style={pos ? { top: pos.top, left: pos.left, width: Math.min(520, window.innerWidth - 32) } : undefined}
        className={
          pos
            ? 'absolute max-h-[calc(100vh-96px)] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-4'
            : 'absolute left-0 right-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-2xl bg-white shadow-2xl px-4 pt-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]'
        }
      >
        {!pos && <div className="mx-auto mb-3 w-10 h-1.5 rounded-full bg-slate-200" aria-hidden="true" />}
        <div className={`flex items-center justify-between mb-3 ${pos ? 'sr-only' : ''}`}>
          <h2 className="font-display text-lg font-extrabold text-slate-900">{t('Era and season')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close')}
            className="inline-flex items-center justify-center w-10 h-10 -mr-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current era. Changing era happens on the start screen. */}
        <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-100 pl-3 pr-1.5 py-1.5">
          <div className="min-w-0">
            <span className="block font-condensed text-base sm:text-lg font-bold leading-tight truncate">{t(ERA.name)}</span>
            <span className="block font-mono text-[11px] tabular-nums truncate text-slate-500">
              {ERA.range}
              {ERA.readySeasons !== 'all' && <span className="font-sans"> · {t('In progress')}</span>}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              openHome();
            }}
            className="shrink-0 inline-flex items-center gap-1.5 min-h-10 px-3 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:border-slate-400 cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-orange"
          >
            <LayoutGrid className="w-4 h-4 text-brand-orange" />
            {t('Change era')}
          </button>
        </div>

        {/* Season grid */}
        <nav aria-label={t('Seasons in this era')} className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
          {SEASONS.map((s) => {
            const active = s.id === state.activeSeason;
            const ready = isSeasonReady(ERA, s.id);
            const sp = seasonProgress(state, s.id, showAllMoves);
            const complete = ready && sp.total > 0 && sp.done === sp.total;
            return (
              <button
                key={s.id}
                type="button"
                aria-current={active ? 'true' : undefined}
                title={ready ? seasonLabel(s.id) : `${seasonLabel(s.id)} · ${t('Season data in preparation')}`}
                onClick={() => onSelectSeason(s.id)}
                className={`relative text-left h-[58px] px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-orange ${
                  active
                    ? 'bg-brand-navy border-brand-navy text-brand-cream dark:bg-brand-orange dark:border-brand-orange dark:text-brand-navy'
                    : ready
                      ? 'bg-white border-slate-200 text-slate-900 hover:border-slate-400'
                      : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                }`}
              >
                <span className="flex items-center gap-1 font-condensed text-lg font-bold leading-tight tabular-nums">
                  {complete && <Check className={`w-3.5 h-3.5 shrink-0 ${active ? '' : 'text-emerald-700'}`} strokeWidth={3} />}
                  {!ready && <Clock className="w-3.5 h-3.5 shrink-0" />}
                  {isCurrentSeason(s.id) ? t('Current') : seasonShort(s.id)}
                </span>
                <span className={`block font-mono text-[10px] tabular-nums truncate ${active ? 'opacity-75' : 'text-slate-500'}`}>
                  {ready ? (sp.total > 0 ? `${sp.done}/${sp.total}` : '—') : t('In preparation')}
                </span>
                {ready && sp.total > 0 && sp.done > 0 && !complete && (
                  <span className={`absolute left-2.5 right-2.5 bottom-1.5 h-[3px] rounded-full ${active ? 'bg-brand-cream/25' : 'bg-slate-100'}`} aria-hidden="true">
                    <span className="block h-full rounded-full bg-brand-orange" style={{ width: `${sp.pct}%` }} />
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Whole-league summary (moved here from the sidebar) */}
        <div className="mt-4 pt-3 border-t border-slate-200">
          <div className="text-[11px] font-semibold text-slate-500 tracking-wide mb-2">
            {t('Whole league decisions')}
            {ERA.range && (
              <>
                {' '}
                · <span className="font-mono font-normal">{ERA.range}</span>
              </>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-x-3 gap-y-2">
            {kpi(executed, t('Executed'), 'text-emerald-700')}
            {kpi(pending, t('Pending'), 'text-amber-700')}
            {kpi(skipped, t('Skipped'), 'text-slate-600')}
            {kpi(`${retired}/${allRets.length}`, t('Retirements'))}
            {allSignings.length > 0 && kpi(`${signed}/${allSignings.length}`, t('Signings'))}
            {state.customTrades.length > 0 && kpi(state.customTrades.length, t('Custom manual trades'))}
            {manualRetired > 0 && kpi(manualRetired, t('Manual retirements'))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Strip: thin bar under the header with arrows + season progress    */
/* ------------------------------------------------------------------ */

/** Era · season pill with thin, unboxed arrows to step to the previous / next season. */
export function SeasonNav({
  state,
  onSelectSeason,
  tone = 'dark',
  className = '',
}: SeasonNavProps & { tone?: 'dark' | 'light'; className?: string }) {
  const { t, seasonLabel } = usePrefs();
  const idx = SEASONS.findIndex((s) => s.id === state.activeSeason);
  const prev = idx > 0 ? SEASONS[idx - 1] : null;
  const next = idx < SEASONS.length - 1 ? SEASONS[idx + 1] : null;
  const arrow = `inline-flex items-center justify-center w-7 max-[379px]:w-5 h-10 shrink-0 cursor-pointer transition-colors disabled:opacity-25 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-brand-orange rounded ${
    tone === 'dark' ? 'text-brand-cream/70 hover:text-brand-cream' : 'text-slate-500 hover:text-slate-900'
  }`;
  return (
    <div className={`flex items-center min-w-0 ${className}`}>
      <button
        type="button"
        className={arrow}
        disabled={!prev}
        onClick={() => prev && onSelectSeason(prev.id)}
        aria-label={prev ? t('Previous season: {s}', { s: seasonLabel(prev.id) }) : t('Previous season')}
      >
        <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
      </button>
      <SeasonPill state={state} onSelectSeason={onSelectSeason} tone={tone} className="min-w-0" />
      <button
        type="button"
        className={arrow}
        disabled={!next}
        onClick={() => next && onSelectSeason(next.id)}
        aria-label={next ? t('Next season: {s}', { s: seasonLabel(next.id) }) : t('Next season')}
      >
        <ChevronRight className="w-5 h-5" strokeWidth={1.75} />
      </button>
    </div>
  );
}

/**
 * Desktop strip under the header with the season nav and the % vs the real NBA; it stays fixed. On phones and tablets the nav lives in the
 * header. Season progress bar hidden for now (Raúl, 13-dic); it still shows in the pill's sheet.
 */
export function SeasonStrip({
  state,
  onSelectSeason,
  children,
  side,
}: SeasonNavProps & { children?: ReactNode; side?: ReactNode }) {
  const { t } = usePrefs();
  return (
    <section aria-label={t('Simulation Season')} className="hidden lg:block sticky top-16 z-20 bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto h-[52px] flex items-stretch">
        <div className="flex-1 min-w-0 flex items-center gap-6 pl-6 pr-8">
          <SeasonNav state={state} onSelectSeason={onSelectSeason} tone="light" className="-ml-2 shrink-0" />
          {/* Fixed on every section: how close your league is to the real NBA */}
          {children}
        </div>
        {/* Lines up with the Agenda column below */}
        {side !== undefined && <div className="w-[var(--agenda-w,360px)] xl:w-[var(--agenda-w,420px)] shrink-0 border-l border-slate-200 px-5">{side}</div>}
      </div>
    </section>
  );
}
