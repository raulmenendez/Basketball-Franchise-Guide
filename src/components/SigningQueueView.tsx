import { FilterBar } from './FilterBar';
import { teamFullName, useTeamLook } from '../teamLook';
import { useMemo, useState } from 'react';
import { ERA, HISTORICAL_SIGNINGS, PLAYER_MAP, TEAM_MAP } from '../data/era';
import { areSigningsReady } from '../data/eras';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, TradeDecisionStatus, TradeSignificance } from '../types/nba';
import { computePlayerLocations, resolvePlayer } from '../utils/rosterEngine';
import { SeasonInPreparation } from './SeasonInPreparation';
import { KeyMovesToggle } from './KeyMovesToggle';
import { isMoveShown } from '../data/keyMoves';
import { SigningCard } from './SigningCard';
import { SwipeRow } from './SwipeRow';
import { UndoBar, useUndo } from './UndoBar';
import { sortByDate, useMoveFilters, useStickyState } from '../hooks/useStickyState';

const TIERS = ['all', 'Blockbuster', 'Major', 'Notable'] as const;

interface SigningQueueViewProps {
  state: LeagueLedgerState;
  selectedTeamFilter: string;
  onSelectTeamFilter: (teamId: string) => void;
  onSetSigningDecision: (signingId: string, status: TradeDecisionStatus) => void;
  onSignElsewhere: (playerId: string, teamId: string, basedOnSigningId: string) => void;
}

export function SigningQueueView({
  state,
  selectedTeamFilter,
  onSelectTeamFilter,
  onSetSigningDecision,
  onSignElsewhere,
}: SigningQueueViewProps) {
  const { fullName } = useTeamLook();
  const { t, showAllMoves } = usePrefs();
  const undo = useUndo();
  /** Decision taken by swiping a card, with an undo bar. */
  const swipeDecide = (id: string, status: TradeDecisionStatus, title: string) => {
    onSetSigningDecision(id, status);
    undo.show({ title, status, undo: () => onSetSigningDecision(id, 'pending') });
  };
  const nameOf = (playerId: string) => resolvePlayer(playerId, state.customPlayers)?.name ?? PLAYER_MAP[playerId]?.name ?? playerId;
  const [searchQuery, setSearchQuery] = useState('');
  const { scope, setScope, statusFilter, setStatusFilter, sort, setSort } = useMoveFilters(ERA.id, 'signings');
  const [tierFilter, setTierFilter] = useStickyState<'all' | TradeSignificance>(`ui-filter-${ERA.id}-signings-tier`, 'all', TIERS);

  const locations = useMemo(() => computePlayerLocations(state), [state]);
  const seasonReady = areSigningsReady(ERA, state.activeSeason);
  const eraHasSignings = HISTORICAL_SIGNINGS.length > 0;

  const matched = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HISTORICAL_SIGNINGS.filter((sg) => {
      if (scope === 'season' && sg.season !== state.activeSeason) return false;
      if (
        selectedTeamFilter !== 'ALL' &&
        sg.toTeamId !== selectedTeamFilter &&
        sg.fromTeamId !== selectedTeamFilter
      )
        return false;
      const st: TradeDecisionStatus = state.signingDecisions?.[sg.id] ?? 'pending';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (tierFilter !== 'all' && sg.significance !== tierFilter) return false;
      if (q) {
        const player = resolvePlayer(sg.playerId, state.customPlayers);
        const teams = [sg.toTeamId, sg.fromTeamId ?? ''].flatMap((id) => {
          const tm = TEAM_MAP[id];
          return tm ? [id, tm.city, tm.name] : [id];
        });
        const hay = [player?.name ?? sg.playerId, sg.summary, ...teams].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, scope, state, selectedTeamFilter, statusFilter, tierFilter]);
  const filtered = sortByDate(matched.filter((sg) => isMoveShown(sg.id, showAllMoves)), sort);

  const showPreparation = !eraHasSignings || (scope === 'season' && !seasonReady);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
            {t('Free-Agent Signings')}
            {selectedTeamFilter !== 'ALL' && TEAM_MAP[selectedTeamFilter] && (
              <span className="text-slate-500 font-semibold">
                {' '}· {fullName(selectedTeamFilter)}
              </span>
            )}
          </h1>
          <p className="hidden sm:block mt-1 text-sm text-slate-600 max-w-2xl">
            {t('Real-life players who changed teams without a trade: free agency, waiver pickups and comebacks. Mark them signed to move them in your live rosters, or sign anyone yourself from the free-agent pool in League Rosters.')}
          </p>
        </div>
      </div>

      <FilterBar
        teamFilter={{ value: selectedTeamFilter, onChange: onSelectTeamFilter, season: scope === 'season' ? state.activeSeason : undefined }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('Search player or team...')}
        sort={{ value: sort, onChange: setSort }}
        activeFilterCount={
          (scope !== 'season' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0) + (tierFilter !== 'all' ? 1 : 0)
        }
        chips={[
          ...(scope !== 'season' ? [{ label: t('All {range}', { range: ERA.range }), onRemove: () => setScope('season') }] : []),
          ...(statusFilter !== 'all' ? [{ label: t(statusFilter === 'executed' ? 'Signed' : statusFilter === 'pending' ? 'Pending' : 'Skipped'), onRemove: () => setStatusFilter('all') }] : []),
          ...(tierFilter !== 'all' ? [{ label: t(tierFilter === 'Blockbuster' ? 'Blockbuster Only' : tierFilter === 'Major' ? 'Major Signings' : 'Notable Signings'), onRemove: () => setTierFilter('all') }] : []),
        ]}
        resultCount={
          showPreparation ? undefined : (
            filtered.length === 1 ? t('Showing 1 signing') : t('Showing {n} signings', { n: filtered.length })
          )
        }
      >
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-md w-full sm:w-auto">
          {(['season', 'all'] as const).map((sc) => (
            <button key={sc} type="button" onClick={() => setScope(sc)}
              className={`flex-1 sm:flex-initial px-3 py-1.5 min-h-10 sm:min-h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer text-center ${scope === sc ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              {sc === 'season' ? t('This Season') : t('All {range}', { range: ERA.range })}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-md w-full sm:w-auto">
          {([
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'Pending' },
            { id: 'executed', label: 'Signed' },
            { id: 'skipped', label: 'Skipped' },
          ] as const).map((item) => (
            <button key={item.id} type="button" onClick={() => setStatusFilter(item.id)}
              className={`flex-1 sm:flex-initial px-2.5 py-1.5 min-h-10 sm:min-h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer text-center ${statusFilter === item.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              {t(item.label)}
            </button>
          ))}
        </div>
        <select aria-label={t('Filter by trade significance')} value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value as 'all' | TradeSignificance)}
          className="h-10 sm:h-9 w-full sm:w-auto px-3 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-slate-400">
          <option value="all">{t('All Tiers')}</option>
          <option value="Blockbuster">{t('Blockbuster Only')}</option>
          <option value="Major">{t('Major Signings')}</option>
          <option value="Notable">{t('Notable Signings')}</option>
        </select>
      </FilterBar>

      {!showPreparation && <KeyMovesToggle hiddenCount={matched.length - filtered.length} />}
      {showPreparation ? (
        <SeasonInPreparation
          season={state.activeSeason}
          message={t('Free-agent signings for the {era} are being added in phases. Meanwhile you can release and sign players yourself from League Rosters.', {
            era: t(ERA.name),
          })}
        />
      ) : (
        <>

          {filtered.length > 0 ? (
            <div className="space-y-2">
              {filtered.map((sg) => (
                <SwipeRow
                  key={sg.id}
                  as="div"
                  className=""
                  disabled={(state.signingDecisions?.[sg.id] ?? 'pending') !== 'pending'}
                  doneLabel={t('Done')}
                  skipLabel={t('Skip')}
                  onDone={() => swipeDecide(sg.id, 'executed', t('{name} signs with {team}', { name: nameOf(sg.playerId), team: teamFullName(sg.toTeamId, sg.season) }))}
                  onSkip={() => swipeDecide(sg.id, 'skipped', t('{name} signs with {team}', { name: nameOf(sg.playerId), team: teamFullName(sg.toTeamId, sg.season) }))}
                >
                <SigningCard
                  signing={sg}
                  status={state.signingDecisions?.[sg.id] ?? 'pending'}
                  state={state}
                  liveTeamId={locations[sg.playerId]}
                  customPlayers={state.customPlayers}
                  onSetDecision={onSetSigningDecision}
                  onSignElsewhere={onSignElsewhere}
                />
                </SwipeRow>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <h3 className="font-display text-base font-semibold text-slate-900">{t('No matching signings')}</h3>
              <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
                {t('Try clearing your search query or resetting the status filter.')}
              </p>
            </div>
          )}
        </>
      )}
      <UndoBar entry={undo.entry} onClose={undo.clear} />
    </div>
  );
}
