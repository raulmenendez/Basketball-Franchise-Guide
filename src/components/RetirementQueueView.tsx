import { FilterBar } from './FilterBar';
import { useTeamLook } from '../teamLook';
import { useMemo, useState } from 'react';
import { isSeasonReady } from '../data/eras';
import { ERA, HISTORICAL_RETIREMENTS } from '../data/era';
import { PLAYER_MAP, TEAM_MAP } from '../data/era';
import {
  LeagueLedgerState,
  RetirementTier,
  TradeDecisionStatus,
} from '../types/nba';
import { computeLeagueRosters, resolvePlayer } from '../utils/rosterEngine';
import { RetirementCard } from './RetirementCard';
import { SwipeRow } from './SwipeRow';
import { UndoBar, useUndo } from './UndoBar';
import { usePrefs } from '../i18n/PreferencesContext';
import { SeasonInPreparation } from './SeasonInPreparation';
import { KeyMovesToggle } from './KeyMovesToggle';
import { isMoveShown } from '../data/keyMoves';
import { sortByDate, useMoveFilters, useStickyState } from '../hooks/useStickyState';

const TIERS = ['all', 'Legend', 'All-Star', 'Veteran'] as const;

interface RetirementQueueViewProps {
  state: LeagueLedgerState;
  selectedTeamFilter: string;
  onSelectTeamFilter: (teamId: string) => void;
  onSetRetirementDecision: (retirementId: string, status: TradeDecisionStatus) => void;
}

export function RetirementQueueView({
  state,
  selectedTeamFilter,
  onSelectTeamFilter,
  onSetRetirementDecision,
}: RetirementQueueViewProps) {
  const { fullName } = useTeamLook();
  const [searchQuery, setSearchQuery] = useState('');
  const { t, showAllMoves } = usePrefs();
  const undo = useUndo();
  /** Decision taken by swiping a card, with an undo bar. */
  const swipeDecide = (id: string, status: TradeDecisionStatus, title: string) => {
    onSetRetirementDecision(id, status);
    undo.show({ title, status, undo: () => onSetRetirementDecision(id, 'pending') });
  };
  const nameOf = (playerId: string) => resolvePlayer(playerId, state.customPlayers)?.name ?? PLAYER_MAP[playerId]?.name ?? playerId;
  const { scope, setScope, statusFilter, setStatusFilter, sort, setSort } = useMoveFilters(ERA.id, 'retirements');
  const [tierFilter, setTierFilter] = useStickyState<'all' | RetirementTier>(`ui-filter-${ERA.id}-retirements-tier`, 'all', TIERS);

  const playerLiveTeamMap = useMemo(() => {
    const snapshots = computeLeagueRosters(state, 'live');
    const map: Record<string, string> = {};
    for (const [teamId, snap] of Object.entries(snapshots)) {
      for (const entry of snap.activePlayers) {
        map[entry.player.id] = teamId;
      }
    }
    return map;
  }, [state]);

  const matchedRetirements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return HISTORICAL_RETIREMENTS.filter((ret) => {
      if (scope === 'season' && ret.season !== state.activeSeason) {
        return false;
      }

      const liveTeamId = playerLiveTeamMap[ret.playerId];
      if (
        selectedTeamFilter !== 'ALL' &&
        ret.teamId !== selectedTeamFilter &&
        liveTeamId !== selectedTeamFilter
      ) {
        return false;
      }

      const retStatus: TradeDecisionStatus =
        state.retirementDecisions?.[ret.id] ?? 'pending';
      if (statusFilter !== 'all' && retStatus !== statusFilter) {
        return false;
      }

      if (tierFilter !== 'all' && ret.tier !== tierFilter) {
        return false;
      }

      if (q) {
        const player = resolvePlayer(ret.playerId, state.customPlayers);
        const histTeam = TEAM_MAP[ret.teamId];
        const liveTeam = liveTeamId ? TEAM_MAP[liveTeamId] : undefined;

        const matchesPlayer =
          player?.name.toLowerCase().includes(q) ||
          ret.playerId.toLowerCase().includes(q);
        const matchesSummary = ret.summary.toLowerCase().includes(q);
        const matchesTeam =
          ret.teamId.toLowerCase().includes(q) ||
          histTeam?.city.toLowerCase().includes(q) ||
          histTeam?.name.toLowerCase().includes(q) ||
          liveTeamId?.toLowerCase().includes(q) ||
          liveTeam?.city.toLowerCase().includes(q) ||
          liveTeam?.name.toLowerCase().includes(q);

        if (!matchesPlayer && !matchesSummary && !matchesTeam) {
          return false;
        }
      }

      return true;
    });
  }, [
    searchQuery,
    scope,
    state.activeSeason,
    state.retirementDecisions,
    state.customPlayers,
    selectedTeamFilter,
    statusFilter,
    tierFilter,
    playerLiveTeamMap,
  ]);
  const filteredRetirements = sortByDate(matchedRetirements.filter((r) => isMoveShown(r.id, showAllMoves)), sort);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
            {t('Retirements')}
            {selectedTeamFilter !== 'ALL' && TEAM_MAP[selectedTeamFilter] && (
              <span className="text-slate-500 font-semibold">
                {' '}· {fullName(selectedTeamFilter)}
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl line-clamp-3 sm:line-clamp-none">
            {scope === 'season'
              ? t('Real-life NBA retirements for this season. Mark players retired to match history or skip to keep them active in an alternate timeline. You can also retire any player manually from League Rosters.')
              : t('Every notable real-life NBA retirement from {start} through {end}, kept synchronized with your live rosters without modifying your {start} starting baseline.', { start: ERA.startLabel, end: ERA.endLabel })}
          </p>
        </div>

      </div>

      {/* Filter & Search */}
      <FilterBar
        teamFilter={{ value: selectedTeamFilter, onChange: onSelectTeamFilter, season: scope === 'season' ? state.activeSeason : undefined }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('Search player, team, or retirement note...')}
        sort={{ value: sort, onChange: setSort }}
        activeFilterCount={
          (scope !== 'season' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0) + (tierFilter !== 'all' ? 1 : 0)
        }
        chips={[
          ...(scope !== 'season' ? [{ label: t('All {range}', { range: ERA.range }), onRemove: () => setScope('season') }] : []),
          ...(statusFilter !== 'all' ? [{ label: t(statusFilter === 'executed' ? 'Retired' : statusFilter === 'pending' ? 'Pending' : 'Skipped'), onRemove: () => setStatusFilter('all') }] : []),
          ...(tierFilter !== 'all' ? [{ label: t(tierFilter), onRemove: () => setTierFilter('all') }] : []),
        ]}
        resultCount={
          scope === 'season' && !isSeasonReady(ERA, state.activeSeason) ? undefined : (
            filteredRetirements.length === 1
              ? t('Showing 1 retirement')
              : t('Showing {n} retirements', { n: filteredRetirements.length })
          )
        }
      >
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
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-md w-full sm:w-auto">
          {([
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'Pending' },
            { id: 'executed', label: 'Retired' },
            { id: 'skipped', label: 'Skipped' },
          ] as const).map((item) => (
            <button key={item.id} type="button" onClick={() => setStatusFilter(item.id)}
              className={`flex-1 sm:flex-initial px-2.5 py-1.5 min-h-10 sm:min-h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer text-center ${statusFilter === item.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              {t(item.label)}
            </button>
          ))}
        </div>
        <select aria-label={t('Filter by player tier')} value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value as 'all' | RetirementTier)}
          className="h-10 sm:h-9 w-full sm:w-auto px-3 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-slate-400">
          <option value="all">{t('All Tiers')}</option>
          <option value="Legend">{t('Legends Only')}</option>
          <option value="All-Star">{t('All-Stars')}</option>
          <option value="Veteran">{t('Notable Veterans')}</option>
        </select>
      </FilterBar>

      {(scope !== 'season' || isSeasonReady(ERA, state.activeSeason)) && (
        <KeyMovesToggle hiddenCount={matchedRetirements.length - filteredRetirements.length} />
      )}
      {scope === 'season' && !isSeasonReady(ERA, state.activeSeason) ? (
        <SeasonInPreparation season={state.activeSeason} />
      ) : null}
      {/* Retirement Cards List */}
      {scope === 'season' && !isSeasonReady(ERA, state.activeSeason) ? null : filteredRetirements.length > 0 ? (
        <div className="space-y-2">
          {filteredRetirements.map((ret) => (
            <SwipeRow
              key={ret.id}
              as="div"
              className=""
              disabled={(state.retirementDecisions?.[ret.id] ?? 'pending') !== 'pending'}
              doneLabel={t('Done')}
              skipLabel={t('Skip')}
              onDone={() => swipeDecide(ret.id, 'executed', t('{name} retires', { name: nameOf(ret.playerId) }))}
              onSkip={() => swipeDecide(ret.id, 'skipped', t('{name} retires', { name: nameOf(ret.playerId) }))}
            >
            <RetirementCard
              retirement={ret}
              status={state.retirementDecisions?.[ret.id] ?? 'pending'}
              liveTeamId={playerLiveTeamMap[ret.playerId]}
              customPlayers={state.customPlayers}
              onSetDecision={onSetRetirementDecision}
            />
            </SwipeRow>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t('No matching retirements')}
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            {scope === 'season'
              ? t('No notable retirements match your current filters in this season. Switch to All {range} to browse every era retirement.', { range: ERA.range })
              : t('Try clearing your search query or resetting the status filter.')}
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
              className="px-4 py-2 min-h-11 sm:min-h-10 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              {t('Show All {range} Retirements', { range: ERA.range })}
            </button>
          </div>
        </div>
      )}
      <UndoBar entry={undo.entry} onClose={undo.clear} />
    </div>
  );
}
