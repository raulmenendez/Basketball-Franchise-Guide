import { FilterBar } from './FilterBar';
import { useTeamLook } from '../teamLook';
import { useEffect, useMemo, useState } from 'react';
import { isSeasonReady } from '../data/eras';
import { ERA, HISTORICAL_TRADES } from '../data/era';
import { PLAYER_MAP } from '../data/era';
import { TEAM_MAP } from '../data/era';
import {
  HistoricalTrade,
  LeagueLedgerState,
  TradeDecisionStatus,
  TradeSignificance,
} from '../types/nba';
import { usePrefs } from '../i18n/PreferencesContext';
import { SeasonInPreparation } from './SeasonInPreparation';
import { TradeCard } from './TradeCard';
import { SwipeRow } from './SwipeRow';
import { UndoBar, useUndo } from './UndoBar';
import { KeyMovesToggle } from './KeyMovesToggle';
import { isMoveShown } from '../data/keyMoves';
import { RumorsView } from './RumorsView';
import { AdvisorView } from './AdvisorView';
import type { CustomTradeSeed } from './CustomTradeModal';
import { hasLiveRumors, readRumors, refreshRumors } from '../data/modern/rumors';
import { matchesTeamFilter } from '../utils/region';
import { sortByDate, useMoveFilters, useStickyState } from '../hooks/useStickyState';

const TIERS = ['all', 'Blockbuster', 'Major', 'Notable'] as const;
import { useNewRumors } from '../hooks/useNewRumors';

interface TradeQueueViewProps {
  state: LeagueLedgerState;
  selectedTeamFilter: string;
  onSelectTeamFilter: (teamId: string) => void;
  onSetDecision: (tradeId: string, status: TradeDecisionStatus) => void;
  onCustomizeTrade: (trade: HistoricalTrade) => void;
  /** Advisor: opens the trade composer with that offer, or signs a free agent for your team. */
  onPrepareTrade: (seed: CustomTradeSeed) => void;
  onSignFreeAgent: (playerId: string, teamId: string) => void;
  /** Opens on «Rumors», on «Advisor», or on «Happened» showing only the trades still pending (What's new notice). */
  initialView?: 'done' | 'rumors' | 'pending' | 'advisor';
}

export function TradeQueueView({
  state,
  selectedTeamFilter,
  onSelectTeamFilter,
  onSetDecision,
  onCustomizeTrade,
  onPrepareTrade,
  onSignFreeAgent,
  initialView = 'done',
}: TradeQueueViewProps) {
  const { fullName } = useTeamLook();
  const { t, eraNote, tradeTitle, showAllMoves } = usePrefs();
  const undo = useUndo();
  /** Decision taken by swiping a card, with an undo bar. */
  const swipeDecide = (id: string, status: TradeDecisionStatus, title: string) => {
    onSetDecision(id, status);
    undo.show({ title, status, undo: () => onSetDecision(id, 'pending') });
  };
  const [searchQuery, setSearchQuery] = useState('');
  // Modern Era, season being played: «Done» = real trades, «Rumors» = what the NBA talks about.
  // Earlier seasons (and the other eras) are history: no rumors there.
  const hasRumors = hasLiveRumors(ERA.id, state.activeSeason);
  const [view, setView] = useState<'done' | 'rumors' | 'advisor'>(initialView === 'advisor' ? 'advisor' : hasRumors && initialView === 'rumors' ? 'rumors' : 'done');
  const newRumors = useNewRumors();
  const [rumorCount, setRumorCount] = useState(() => (hasRumors ? readRumors()?.items.filter((r) => r.kind !== 'injury').length ?? 0 : 0));
  useEffect(() => {
    if (!hasRumors) return;
    let live = true;
    refreshRumors().then((r) => {
      if (live && r) setRumorCount(r.items.filter((x) => x.kind !== 'injury').length);
    });
    return () => {
      live = false;
    };
  }, [hasRumors, view]);
  const { scope, setScope, statusFilter, setStatusFilter, sort, setSort } = useMoveFilters(ERA.id, 'trades');
  const [tierFilter, setTierFilter] = useStickyState<'all' | TradeSignificance>(`ui-filter-${ERA.id}-trades-tier`, 'all', TIERS);
  // «What's new» notice: open on the trades still pending (the choice then stays, like any filter).
  useEffect(() => {
    if (initialView === 'pending') setStatusFilter('pending');
  }, [initialView, setStatusFilter]);

  const matchedTrades = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return HISTORICAL_TRADES.filter((trade) => {
      if (scope === 'season' && trade.season !== state.activeSeason) {
        return false;
      }

      if (!matchesTeamFilter(selectedTeamFilter, trade.teamsInvolved, trade.season)) {
        return false;
      }

      const tradeStatus: TradeDecisionStatus = state.decisions[trade.id] ?? 'pending';
      if (statusFilter !== 'all' && tradeStatus !== statusFilter) {
        return false;
      }

      if (tierFilter !== 'all' && trade.significance !== tierFilter) {
        return false;
      }

      if (q) {
        const matchesTitle =
          trade.title.toLowerCase().includes(q) ||
          tradeTitle(trade.title).toLowerCase().includes(q);
        const matchesImpact = trade.historicalImpact.toLowerCase().includes(q);
        const matchesTeam = trade.teamsInvolved.some((tid) => {
          const team = TEAM_MAP[tid];
          return (
            tid.toLowerCase().includes(q) ||
            team?.city.toLowerCase().includes(q) ||
            team?.name.toLowerCase().includes(q)
          );
        });
        const matchesPlayer = trade.legs.some((leg) =>
          leg.playersIn.some((pid) => {
            const p = PLAYER_MAP[pid];
            return p ? p.name.toLowerCase().includes(q) : pid.toLowerCase().includes(q);
          })
        );
        if (!matchesTitle && !matchesImpact && !matchesTeam && !matchesPlayer) {
          return false;
        }
      }

      return true;
    });
  }, [
    searchQuery,
    scope,
    state.activeSeason,
    state.decisions,
    selectedTeamFilter,
    statusFilter,
    tierFilter,
    tradeTitle,
  ]);
  const filteredTrades = sortByDate(matchedTrades.filter((tr) => isMoveShown(tr.id, showAllMoves)), sort);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
            {t('Trades')}
            {view !== 'advisor' && selectedTeamFilter !== 'ALL' && TEAM_MAP[selectedTeamFilter] && (
              <span className="text-slate-500 font-semibold">
                {' '}· {fullName(selectedTeamFilter)}
              </span>
            )}
          </h1>
          <p className="hidden sm:block mt-1 text-sm text-slate-600 max-w-2xl">
            {view === 'advisor'
              ? t('What to improve in your team, whom to go after and what to offer.')
              : scope === 'season'
              ? eraNote(state.activeSeason)
              : t('Review and manually decide every significant NBA trade from {start} through {end} while preserving your 2K starting rosters.', { start: ERA.startLabel, end: ERA.endLabel })}
          </p>
        </div>

      </div>

      <div className="flex p-1 bg-slate-100 rounded-lg" role="tablist" aria-label={t('Trades')}>
        {([
          { id: 'done', label: t('Happened'), n: HISTORICAL_TRADES.filter((tr) => tr.season === state.activeSeason).length },
          ...(hasRumors ? [{ id: 'rumors' as const, label: t('Rumors'), n: rumorCount, fresh: view === 'rumors' ? 0 : newRumors }] : []),
          { id: 'advisor', label: t('Advisor'), n: 0 },
        ] as const).map((tab) => (
          <button key={tab.id} type="button" role="tab" aria-selected={view === tab.id} onClick={() => setView(tab.id)}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 min-h-10 rounded-md text-sm font-semibold cursor-pointer transition-colors ${
              view === tab.id ? 'bg-white text-brand-navy shadow-xs dark:text-brand-cream' : 'text-slate-600 hover:text-slate-900'
            }`}>
            {tab.label}
            {'fresh' in tab && tab.fresh > 0 ? (
              <span className="px-1.5 rounded-full text-[11px] leading-[18px] font-bold text-white bg-red-600"
                aria-label={tab.fresh === 1 ? t('1 new') : t('{n} new', { n: tab.fresh })}>
                {tab.fresh === 1 ? t('1 new') : t('{n} new', { n: tab.fresh })}
              </span>
            ) : tab.n > 0 && (
              <span className={`px-1.5 rounded-full text-[11px] leading-[18px] text-white ${view === tab.id ? 'bg-brand-navy dark:bg-brand-ink' : 'bg-slate-400'}`}>
                {tab.n}
              </span>
            )}
          </button>
        ))}
      </div>

      {view === 'advisor' ? (
        <AdvisorView state={state} onPrepareTrade={onPrepareTrade} onSignFreeAgent={onSignFreeAgent} />
      ) : hasRumors && view === 'rumors' ? (
        <RumorsView
          season={state.activeSeason}
          onOpenTrade={(name) => {
            setSearchQuery(name);
            setScope('season');
            setStatusFilter('all');
            setView('done');
          }}
        />
      ) : (<>
      {/* Filter & Search */}
      <FilterBar
        teamFilter={{ value: selectedTeamFilter, onChange: onSelectTeamFilter, season: scope === 'season' ? state.activeSeason : undefined }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('Search player, team, or trade...')}
        sort={{ value: sort, onChange: setSort }}
        activeFilterCount={
          (scope !== 'season' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0) + (tierFilter !== 'all' ? 1 : 0)
        }
        chips={[
          ...(scope !== 'season' ? [{ label: t('All {range}', { range: ERA.range }), onRemove: () => setScope('season') }] : []),
          ...(statusFilter !== 'all' ? [{ label: t(statusFilter === 'executed' ? 'Executed' : statusFilter === 'pending' ? 'Pending' : 'Skipped'), onRemove: () => setStatusFilter('all') }] : []),
          ...(tierFilter !== 'all' ? [{ label: t(tierFilter === 'Blockbuster' ? 'Blockbuster Only' : tierFilter === 'Major' ? 'Major Trades' : 'Notable Trades'), onRemove: () => setTierFilter('all') }] : []),
        ]}
        resultCount={
          scope === 'season' && !isSeasonReady(ERA, state.activeSeason) ? undefined : (
            filteredTrades.length === 1
              ? t('Showing 1 trade')
              : t('Showing {n} trades', { n: filteredTrades.length })
          )
        }
      >
        {/* Scope */}
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-md w-full sm:w-auto">
          <button type="button" onClick={() => setScope('season')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 min-h-10 sm:min-h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer text-center ${scope === 'season' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
            {t('This Season')}
          </button>
          <button type="button" onClick={() => setScope('all')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 min-h-10 sm:min-h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer text-center ${scope === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
            {t('All {range}', { range: ERA.range })}
          </button>
        </div>
        {/* Status */}
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-md w-full sm:w-auto">
          {([
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'Pending' },
            { id: 'executed', label: 'Executed' },
            { id: 'skipped', label: 'Skipped' },
          ] as const).map((item) => (
            <button key={item.id} type="button" onClick={() => setStatusFilter(item.id)}
              className={`flex-1 sm:flex-initial px-2.5 py-1.5 min-h-10 sm:min-h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer text-center ${statusFilter === item.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              {t(item.label)}
            </button>
          ))}
        </div>
        {/* Tier */}
        <select aria-label={t('Filter by trade significance')} value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value as 'all' | TradeSignificance)}
          className="h-10 sm:h-9 w-full sm:w-auto px-3 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-slate-400">
          <option value="all">{t('All Tiers')}</option>
          <option value="Blockbuster">{t('Blockbuster Only')}</option>
          <option value="Major">{t('Major Trades')}</option>
          <option value="Notable">{t('Notable Trades')}</option>
        </select>
      </FilterBar>

      {(scope !== 'season' || isSeasonReady(ERA, state.activeSeason)) && (
        <KeyMovesToggle hiddenCount={matchedTrades.length - filteredTrades.length} />
      )}
      {scope === 'season' && !isSeasonReady(ERA, state.activeSeason) ? (
        <SeasonInPreparation season={state.activeSeason} />
      ) : null}
      {/* Trade Cards List */}
      {scope === 'season' && !isSeasonReady(ERA, state.activeSeason) ? null : filteredTrades.length > 0 ? (
        <div className="space-y-2">
          {filteredTrades.map((trade) => (
            <SwipeRow
              key={trade.id}
              as="div"
              className=""
              disabled={(state.decisions[trade.id] ?? 'pending') !== 'pending'}
              doneLabel={t('Done')}
              skipLabel={t('Skip')}
              onDone={() => swipeDecide(trade.id, 'executed', tradeTitle(trade.title))}
              onSkip={() => swipeDecide(trade.id, 'skipped', tradeTitle(trade.title))}
            >
              <TradeCard
                trade={trade}
                status={state.decisions[trade.id] ?? 'pending'}
                onSetDecision={onSetDecision}
                onCustomizeTrade={onCustomizeTrade}
              />
            </SwipeRow>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t('No matching trades')}
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            {t('Try clearing your search query, switching to All {range} seasons, or resetting the status filter.', { range: ERA.range })}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setTierFilter('all');
                setScope('all');
                onSelectTeamFilter('ALL');
              }}
              className="px-4 py-2 min-h-10 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              {t('Show All {range} Trades', { range: ERA.range })}
            </button>
          </div>
        </div>
      )}
      </>)}
      <UndoBar entry={undo.entry} onClose={undo.clear} />
    </div>
  );
}
