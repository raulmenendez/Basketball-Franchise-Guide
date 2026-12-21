import { ArrowLeftRight, ArrowRight, Check, Clock, History, UserMinus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { isMoveShown } from '../data/keyMoves';
import { ERA, HISTORICAL_RETIREMENTS, HISTORICAL_SIGNINGS, HISTORICAL_TRADES, PLAYER_MAP, SEASONS } from '../data/era';
import { isSeasonReady } from '../data/eras';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, SeasonId } from '../types/nba';

interface HistoryTimelineProps {
  state: LeagueLedgerState;
  /** Tapping a season card makes it the active season and opens its trades. */
  onOpenSeason: (season: SeasonId) => void;
}

/**
 * Historical reference timeline for the whole era: one card per season with
 * what happened in real life (era note, marquee trades, key retirements) and
 * how far the user's save has got. Opens scrolled to the active season.
 */
export function HistoryTimeline({ state, onOpenSeason }: HistoryTimelineProps) {
  const { t, seasonLabel, eraNote, tradeTitle, showAllMoves } = usePrefs();
  const activeIdx = SEASONS.findIndex((s) => s.id === state.activeSeason);
  const activeRef = useRef<HTMLLIElement>(null);

  // App scrolls to the top on every tab change; jump to "now" right after.
  useEffect(() => {
    if (activeIdx <= 0) return;
    const id = window.setTimeout(() => activeRef.current?.scrollIntoView({ block: 'start' }), 80);
    return () => window.clearTimeout(id);
    // Only on open: changing season from here leaves this view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-3xl">
      <header className="mb-5">
        <div className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1.5">
          <History className="w-3.5 h-3.5" />
          {t(ERA.name)}
          {ERA.range && (
            <>
              {' '}
              · <span className="tabular-nums">{ERA.range}</span>
            </>
          )}
        </div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          {t('Historical Timeline')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t('What really happened each season: marquee trades, key retirements and your progress. Tap a season to go to it.')}
        </p>
      </header>

      <ol className="relative">
        <span className="absolute left-[11px] top-2 bottom-2 w-[2px] bg-slate-200" aria-hidden="true" />
        {SEASONS.map((season, i) => {
          const ready = isSeasonReady(ERA, season.id);
          const trades = HISTORICAL_TRADES.filter((tr) => tr.season === season.id && isMoveShown(tr.id, showAllMoves));
          const rets = HISTORICAL_RETIREMENTS.filter((r) => r.season === season.id && isMoveShown(r.id, showAllMoves));
          const signings = HISTORICAL_SIGNINGS.filter((sg) => sg.season === season.id && isMoveShown(sg.id, showAllMoves));
          const executed = trades.filter((tr) => state.decisions[tr.id] === 'executed').length;
          const retired = rets.filter((r) => state.retirementDecisions?.[r.id] === 'executed').length;
          const total = trades.length + rets.length + signings.length;
          const done =
            trades.filter((tr) => state.decisions[tr.id]).length +
            rets.filter((r) => state.retirementDecisions?.[r.id]).length +
            signings.filter((sg) => state.signingDecisions?.[sg.id]).length;
          const pct = total ? Math.round((done / total) * 100) : 0;
          const blockbusters = trades.filter((tr) => tr.significance === 'Blockbuster');
          const keyRetirements = rets.filter((r) => r.tier === 'Legend' || r.tier === 'All-Star');
          const isActive = i === activeIdx;
          const isComplete = ready && total > 0 && done === total;

          return (
            <li
              key={season.id}
              ref={isActive ? activeRef : undefined}
              className="relative pl-9 pb-4 last:pb-0 scroll-mt-32 lg:scroll-mt-48"
            >
              <span
                className={`absolute left-0 top-3 w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  isActive
                    ? 'bg-brand-orange border-brand-orange ring-4 ring-brand-orange/20'
                    : isComplete
                      ? 'bg-brand-navy border-brand-navy text-brand-cream dark:bg-brand-cream dark:border-brand-cream dark:text-brand-navy'
                      : 'bg-white border-slate-300'
                }`}
                aria-hidden="true"
              >
                {isComplete && !isActive && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
              </span>

              <button
                type="button"
                onClick={() => onOpenSeason(season.id)}
                aria-current={isActive ? 'true' : undefined}
                className={`w-full text-left rounded-xl border p-3 sm:p-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-orange ${
                  isActive ? 'bg-red-50 border-brand-orange/60' : 'bg-white border-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-condensed text-lg font-bold text-slate-900 tabular-nums">{seasonLabel(season.id)}</span>
                  {isActive && (
                    <span className="px-1.5 py-0.5 rounded bg-brand-orange text-brand-navy text-[10px] font-bold uppercase tracking-wider">
                      {t('Now')}
                    </span>
                  )}
                  <span className="ml-auto font-mono text-[11px] text-slate-500 tabular-nums">
                    {ready ? (total ? `${pct}%` : '—') : ''}
                  </span>
                </div>

                {ready && total > 0 && (
                  <div className="mt-1.5 h-1 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
                    <div className="h-full bg-brand-orange" style={{ width: `${pct}%` }} />
                  </div>
                )}

                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{eraNote(season.id)}</p>

                {!ready && (
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Clock className="w-3.5 h-3.5" />
                    {t('Season data in preparation')}
                  </div>
                )}

                {blockbusters.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1" aria-label={t('Marquee deals:')}>
                    {blockbusters.map((b) => (
                      <li key={b.id} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-[11px] text-slate-700">
                        <ArrowLeftRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {tradeTitle(b.title)}
                      </li>
                    ))}
                  </ul>
                )}
                {keyRetirements.length > 0 && (
                  <ul className="mt-1 flex flex-wrap gap-1" aria-label={t('Key retirements:')}>
                    {keyRetirements.map((r) => (
                      <li key={r.id} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 ring-1 ring-inset ring-red-700/15 text-[11px] text-red-800">
                        <UserMinus className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {PLAYER_MAP[r.playerId]?.name ?? r.playerId}
                      </li>
                    ))}
                  </ul>
                )}

                {ready && (
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500 font-mono tabular-nums">
                    <span className="min-w-0 truncate">
                      {t('{a}/{b} trades', { a: executed, b: trades.length })}
                      {rets.length > 0 && <> · {t('{a}/{b} retirements', { a: retired, b: rets.length })}</>}
                    </span>
                    <span className="inline-flex items-center gap-1 font-sans font-medium text-slate-700 shrink-0">
                      {isActive ? t('See trades') : t('Go')}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
