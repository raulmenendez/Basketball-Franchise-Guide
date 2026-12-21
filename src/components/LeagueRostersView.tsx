import { ArrowLeftRight, BookOpen, Check, Cross, HeartPulse, LayoutGrid, List, Lock, MoreHorizontal, Plus, RotateCcw, Trash2, UserMinus, UserX, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ERA, FREE_AGENT_ID, TEAM_MAP, TEAMS } from '../data/era';
import { Division, LeagueLedgerState, Player, RetiredPlayerEntry, Team } from '../types/nba';
import { computeLeagueRosters, isTeamActiveInSeason, teamAlignment } from '../utils/rosterEngine';
import { TeamCrest } from './TeamCrest';
import { CrestEditor } from './CrestEditor';
import { PlayerNameWithHonor } from './HonorBadge';
import { PlayerActionSheet } from './PlayerActionSheet';
import { useTeamLook } from '../teamLook';
import { usePrefs } from '../i18n/PreferencesContext';
import { realSeasonFor } from '../utils/realRosters';
import { RealityMeter, RealMatchChip, RealRecord, RealTeamCardBody, RealTeamPanel } from './RealRosterPanels';
import { GapHandlers, RealityGapsSheet, TeamGapsNote } from './RealityGaps';
import { RealityGap } from '../utils/realityGaps';
import { useLeagueReality } from '../hooks/useLeagueReality';
import { lineupFor, useInjuries, useLineups } from '../utils/gameDay';

interface LeagueRostersViewProps {
  state: LeagueLedgerState;
  initialTeamId?: string;
  onInitiateTradeForPlayer: (teamId: string, playerId: string) => void;
  onJumpToTeamTrades: (teamId: string) => void;
  onJumpToTeamSignings: (teamId: string) => void;
  onBringToRealTeam: (playerId: string, fromTeamId: string | null, toTeamId: string) => void;
  onAddCustomPlayer: (player: Player) => void;
  onRemoveCustomPlayer: (playerId: string) => void;
  onManualRetirePlayer: (playerId: string, teamId: string) => void;
  onReleasePlayer: (playerId: string, teamId: string) => void;
  onRestoreRetiredPlayer: (entry: RetiredPlayerEntry) => void;
  /** Set when the % in the Agenda column asks for «See what’s missing»; cleared with onGapsRequestHandled. */
  openGapsRequest?: number;
  onGapsRequestHandled?: () => void;
}

const DIVISIONS_4: { division: Division; conference: 'East' | 'West' }[] = [
  { division: 'Atlantic', conference: 'East' },
  { division: 'Central', conference: 'East' },
  { division: 'Midwest', conference: 'West' },
  { division: 'Pacific', conference: 'West' },
];
// From the 2004-05 realignment on
const DIVISIONS_6: { division: Division; conference: 'East' | 'West' }[] = [
  { division: 'Atlantic', conference: 'East' },
  { division: 'Central', conference: 'East' },
  { division: 'Southeast', conference: 'East' },
  { division: 'Northwest', conference: 'West' },
  { division: 'Pacific', conference: 'West' },
  { division: 'Southwest', conference: 'West' },
];

export function LeagueRostersView({
  state,
  initialTeamId,
  onInitiateTradeForPlayer,
  onJumpToTeamTrades,
  onJumpToTeamSignings,
  onBringToRealTeam,
  onAddCustomPlayer,
  onRemoveCustomPlayer,
  onManualRetirePlayer,
  onReleasePlayer,
  onRestoreRetiredPlayer,
  openGapsRequest = 0,
  onGapsRequestHandled,
}: LeagueRostersViewProps) {
  const { t, seasonLabel, seasonShort, pick, lang } = usePrefs();
  const { getLook, fullName } = useTeamLook();
  const confLabel = (c: 'East' | 'West') =>
    lang === 'es' ? (c === 'East' ? 'Conferencia Este' : 'Conferencia Oeste') : `${c}ern Conference`;
  const divLabel = (d: Division) =>
    lang === 'es'
      ? `División ${({ Atlantic: 'Atlántico', Central: 'Central', Midwest: 'Medio Oeste', Pacific: 'Pacífico', Southeast: 'Sureste', Northwest: 'Noroeste', Southwest: 'Suroeste' } as const)[d]}`
      : `${d} Division`;
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    initialTeamId && initialTeamId !== 'ALL' ? initialTeamId : 'CHI'
  );
  const [rosterViewMode, setRosterViewMode] = useState<'baseline-2k27' | 'live' | 'real'>(
    // Always open on your live league, which shows the % vs the real NBA (2K Start and Real are reference)
    'live'
  );
  // Real view names teams as the real NBA did (e.g. Oklahoma City from 2008-09)
  const isReal = rosterViewMode === 'real';
  // Divisions as they were that season (2K Start keeps the opening-season layout)
  const alignSeason = rosterViewMode === 'baseline-2k27' ? ERA.startSeason : state.activeSeason;
  const divisionOf = (tm: Team) => teamAlignment(tm, alignSeason).division;
  const SIX = new Set<Division>(['Southeast', 'Northwest', 'Southwest']);
  const DIVISIONS = TEAMS.some((tm) => SIX.has(teamAlignment(tm, alignSeason).division))
    ? DIVISIONS_6
    : DIVISIONS_4;
  // Moving through the season switcher goes back to your live league
  const lastSeason = useRef(state.activeSeason);
  useEffect(() => {
    if (lastSeason.current === state.activeSeason) return;
    lastSeason.current = state.activeSeason;
    setRosterViewMode('live');
  }, [state.activeSeason]);
  const [layoutMode, setLayoutMode] = useState<'all-teams' | 'single-team'>(
    'all-teams'
  );

  // Add Custom Player modal state
  const [addPlayerOpen, setAddPlayerOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPos, setNewPos] = useState<Player['pos']>('SG');
  const [newJersey, setNewJersey] = useState('0');
  const [newRoleNote, setNewRoleNote] = useState('');
  const [newIsStarter, setNewIsStarter] = useState(false);
  // Phone-only action sheet that replaces the row's three action buttons
  const [actionSheetPlayer, setActionSheetPlayer] = useState<Player | null>(null);
  const [formError, setFormError] = useState('');
  // Injuries you note (live league): who is out and who starts in their place (Game Day uses it).
  const { injured, setInjury } = useInjuries(ERA.id);
  // Starting fives read from a photo of your save (Game Day): they decide who starts in the live league.
  const { lineups, clearLineup } = useLineups(ERA.id);
  const lineupOf = (teamId: string) => (rosterViewMode === 'live' ? lineupFor(lineups, teamId, state.activeSeason) : undefined);
  const starts = (player: Player, teamId: string) => {
    const lineup = lineupOf(teamId);
    return lineup ? lineup.ids.includes(player.id) : Boolean(player.isStarter);
  };
  /** With a starting five from your save: its players first, PG → C, then the rest as they were. */
  const bySave = <E extends { player: Player }>(list: E[], teamId: string): E[] => {
    const lineup = lineupOf(teamId);
    if (!lineup) return list;
    const at = (e: E) => {
      const i = lineup.ids.indexOf(e.player.id);
      return i < 0 ? 5 : i;
    };
    return [...list].sort((a, b) => at(a) - at(b));
  };
  const [subPick, setSubPick] = useState<{ player: Player; teamId: string } | null>(null);
  const subOf = (playerId: string, teamId: string) =>
    Object.entries(injured).find(([, inj]) => inj.team === teamId && inj.sub === playerId)?.[0];
  const isOut = (playerId: string, teamId: string) => injured[playerId]?.team === teamId;
  const toggleInjury = (player: Player, teamId: string) => {
    if (isOut(player.id, teamId)) setInjury(player.id, null);
    // A starter: ask who moves into the starting five.
    else if (starts(player, teamId)) setSubPick({ player, teamId });
    else setInjury(player.id, { team: teamId });
  };
  const nameOf = (id: string) =>
    Object.values(liveRosters).flatMap((r) => r.activePlayers).find((e) => e.player.id === id)?.player.name ?? id;

  const liveRosters = useMemo(
    () => computeLeagueRosters(state, 'live'),
    [state]
  );
  const baselineRosters = useMemo(
    () => computeLeagueRosters(state, 'baseline-2k27'),
    [state]
  );

  const activeRosters =
    rosterViewMode === 'baseline-2k27' ? baselineRosters : liveRosters;

  // Real-life NBA rosters for the active season (loaded on demand) and the comparison with your league
  const realSeason = realSeasonFor(state.activeSeason);
  // Current Season: no «2026–27» beside it.
  const realSeasonText = ERA.id === 'modern' ? '' : seasonShort(realSeason);
  const { realTeams, realComparisons, realityGaps, leagueReality } = useLeagueReality(state, liveRosters);
  const gapsByTeam = useMemo(() => {
    const out: Record<string, RealityGap[]> = {};
    for (const g of realityGaps) (out[g.teamId] ??= []).push(g);
    return out;
  }, [realityGaps]);
  const leftMidSeason = useMemo(
    () =>
      Object.entries(realComparisons).flatMap(([teamId, c]) =>
        c.rows.filter((r) => r.leftMidSeason).map((row) => ({ teamId, row }))
      ),
    [realComparisons]
  );
  const [gapsOpen, setGapsOpen] = useState(false);
  useEffect(() => {
    if (!openGapsRequest) return;
    setRosterViewMode('live');
    setGapsOpen(true);
    onGapsRequestHandled?.();
  }, [openGapsRequest, onGapsRequestHandled]);
  const gapHandlers: GapHandlers = { onJumpToTeamTrades, onJumpToTeamSignings, onBringToRealTeam };

  const selectedSnapshot = activeRosters[selectedTeamId] ?? activeRosters['CHI'];

  const visibleTeams = useMemo(
    () =>
      TEAMS.filter((tm) =>
        rosterViewMode === 'baseline-2k27'
          ? !tm.expansionSeason
          : isTeamActiveInSeason(tm.id, state.activeSeason)
      ),
    [rosterViewMode, state.activeSeason]
  );

  const customPlayerIds = useMemo(
    () => new Set((state.customPlayers ?? []).map((p) => p.id)),
    [state.customPlayers]
  );

  const handleCreatePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setFormError(t('Enter a player name.'));
      return;
    }

    const player: Player = {
      id: `custom-player-${Date.now()}`,
      name: trimmed,
      pos: newPos,
      jersey: newJersey.trim() || '0',
      originTeamId: selectedTeamId,
      entrySeason: rosterViewMode === 'baseline-2k27' ? ERA.startSeason : state.activeSeason,
      isStarter: newIsStarter,
      roleNote: newRoleNote.trim() || t('Custom Roster Addition'),
    };

    onAddCustomPlayer(player);
    setNewName('');
    setNewJersey('0');
    setNewRoleNote('');
    setNewIsStarter(false);
    setFormError('');
    setAddPlayerOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div>
          <div className="text-xs font-medium text-slate-500 mb-1">
            {rosterViewMode === 'baseline-2k27'
              ? t(ERA.rosters.kicker)
              : rosterViewMode === 'real'
                ? t('{season} · Real NBA reference', { season: seasonLabel(state.activeSeason) })
                : t('{season} · Live Simulated League', { season: seasonLabel(state.activeSeason) })}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
            {rosterViewMode === 'baseline-2k27'
              ? t(ERA.rosters.title)
              : rosterViewMode === 'real'
                ? t('Real NBA Rosters {season}', { season: realSeasonText })
                : t('Live Simulated League Rosters')}
          </h1>
          <p className="hidden sm:block mt-1.5 text-sm text-slate-600 max-w-2xl">
            {rosterViewMode === 'baseline-2k27'
              ? t(ERA.rosters.blurb)
              : rosterViewMode === 'real'
                ? t('What each team really looked like that season: the most frequent starting five and the rotation by minutes. Read-only reference.')
                : t('Your current league rosters reflecting every trade and retirement executed in the ledger.')}
          </p>
        </div>

        {/* Mode + Layout Controls — one compact row on every screen size */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
            <button type="button" onClick={() => setRosterViewMode('baseline-2k27')}
              aria-pressed={rosterViewMode === 'baseline-2k27'}
              title={t('2K Start ({start})', { start: ERA.id === 'modern' ? '' : ERA.startLabel })}
              className={`inline-flex items-center justify-center gap-1 px-2 max-[359px]:px-1.5 sm:px-2.5 h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${rosterViewMode === 'baseline-2k27' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              <Lock className="w-3 h-3 max-[359px]:hidden" />
              <span className="sm:hidden">{t('2K Start')}</span>
              <span className="hidden sm:inline">{t('2K Start ({start})', { start: ERA.id === 'modern' ? '' : ERA.startLabel })}</span>
            </button>
            <button type="button" onClick={() => setRosterViewMode('live')}
              aria-pressed={rosterViewMode === 'live'}
              className={`px-2 max-[359px]:px-1.5 sm:px-2.5 h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${rosterViewMode === 'live' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              {t('Live Simulated')}
            </button>
            <button type="button" onClick={() => setRosterViewMode('real')}
              aria-pressed={rosterViewMode === 'real'}
              title={t('Real {season}', { season: realSeasonText })}
              className={`inline-flex items-center justify-center gap-1 px-2 max-[359px]:px-1.5 sm:px-2.5 h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${rosterViewMode === 'real' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              <BookOpen className="w-3 h-3 max-[359px]:hidden" />
              <span className="sm:hidden">{t('Real')}</span>
              <span className="hidden sm:inline">{t('Real {season}', { season: realSeasonText })}</span>
            </button>
          </div>
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md ml-auto">
            {([
              { mode: 'all-teams', Icon: LayoutGrid, label: t('All Teams') },
              { mode: 'single-team', Icon: List, label: t('Team Detail') },
            ] as const).map(({ mode, Icon, label }) => (
              <button key={mode} type="button"
                onClick={() => setLayoutMode(mode)}
                aria-pressed={layoutMode === mode}
                aria-label={label}
                title={label}
                className={`inline-flex items-center justify-center gap-1 w-9 sm:w-auto sm:px-2.5 h-8 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${layoutMode === mode ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* From 1024px the % sits fixed on top of the Agenda column instead */}
        {rosterViewMode !== 'baseline-2k27' && leagueReality && (
          <div className="lg:hidden">
            <RealityMeter {...leagueReality} seasonText={realSeasonText} onOpenGaps={() => setGapsOpen(true)} />
          </div>
        )}
      </div>

      {/* ALL 27 TEAMS OVERVIEW GRID */}
      {layoutMode === 'all-teams' ? (
        <div className="space-y-8">
          {DIVISIONS.map(({ division, conference }) => {
            const divTeams = visibleTeams.filter((tm) => divisionOf(tm) === division);
            return (
              <section key={division} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    {confLabel(conference)} · {divLabel(division)}
                  </h2>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {t('{n} teams', { n: divTeams.length })}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {divTeams.map((team) => {
                    const snap = activeRosters[team.id];
                    const players = bySave(snap?.activePlayers ?? [], team.id);
                    const fromSave = Boolean(lineupOf(team.id));
                    const starters =
                      rosterViewMode === 'baseline-2k27' || fromSave
                        ? players.filter((p) => starts(p.player, team.id))
                        : players.slice(0, 5);
                    const bench =
                      rosterViewMode === 'baseline-2k27' || fromSave
                        ? players.filter((p) => !starts(p.player, team.id))
                        : players.slice(5);
                    const cmp = rosterViewMode === 'live' ? realComparisons[team.id] : undefined;
                    const teamGaps = cmp ? gapsByTeam[team.id] ?? [] : [];

                    return (
                      <article
                        key={team.id}
                        className={`bg-white border rounded-xl p-4 sm:p-5 flex flex-col justify-between ${teamGaps.length ? 'border-amber-700/70 ring-1 ring-amber-700/70' : 'border-slate-200'}`}
                        style={{ borderTop: `4px solid ${getLook(team.id, undefined, isReal)?.primary ?? team.primaryColor}` }}
                      >
                        <div>
                          {/* Team Header */}
                          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <TeamCrest teamId={team.id} size="md" real={isReal} />
                              <div className="min-w-0">
                                <h3 className="font-display text-sm font-bold text-slate-900 truncate">
                                  {fullName(team.id, isReal)}
                                </h3>
                                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                  {rosterViewMode === 'real' ? (
                                    <RealRecord real={realTeams?.[team.id]} />
                                  ) : (
                                    <>
                                      {t('{n} players', { n: players.length })}
                                      {rosterViewMode === 'live' && (snap?.retiredPlayers.length ?? 0) > 0
                                        ? ` · ${t('{n} retired', { n: snap?.retiredPlayers.length ?? 0 })}`
                                        : ''}
                                      {teamGaps.length > 0 && (
                                        <span className="font-semibold text-amber-700">
                                          {' · '}
                                          {teamGaps.length === 1 ? t('1 pending') : t('{n} pending', { n: teamGaps.length })}
                                        </span>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTeamId(team.id);
                                setLayoutMode('single-team');
                              }}
                              className="min-h-11 sm:min-h-8 px-2 -mr-2 text-xs font-semibold text-red-700 hover:text-red-800 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {t('Inspect')}
                            </button>
                          </div>

                          {rosterViewMode === 'real' ? (
                            <RealTeamCardBody real={realTeams?.[team.id]} />
                          ) : (
                          <>
                          {/* Starting 5 */}
                          <div className="mt-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 tracking-wide">
                              <span>
                                {rosterViewMode === 'baseline-2k27'
                                  ? t('Starting 5')
                                  : fromSave
                                    ? `📷 ${t('Starting five from your save')}`
                                    : t('Top 5 / Core')}
                              </span>
                              {rosterViewMode === 'live' && cmp && <RealMatchChip comparison={cmp} />}
                            </div>
                            <ul className="space-y-1 text-xs">
                              {starters.map((entry) => (
                                <li
                                  key={entry.player.id}
                                  className="flex items-baseline justify-between gap-2"
                                >
                                  <span className="font-medium text-slate-900 truncate">
                                    {entry.player.name}
                                    {rosterViewMode === 'live' && isOut(entry.player.id, team.id) && (
                                      <Cross className="inline w-3 h-3 ml-1 -mt-0.5 text-red-700" aria-label={t('Injured')} />
                                    )}
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                                    {rosterViewMode === 'live' && cmp?.liveMatches.get(entry.player.id) === 'starter' && (
                                      <Check className="inline w-3 h-3 mr-1 -mt-0.5 text-emerald-700" aria-label={t('Real starter')} />
                                    )}
                                    {entry.player.pos}{entry.player.jersey ? ` · #${entry.player.jersey}` : ''}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Bench */}
                          {bench.length > 0 && (
                            <div className="mt-3 pt-2.5 border-t border-slate-100">
                              <div className="text-[11px] font-semibold text-slate-500 tracking-wide mb-1">
                                {t('Bench Rotation')}
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 sm:line-clamp-none">
                                {bench
                                  .map(
                                    (b) =>
                                      `${b.player.name} (${b.player.pos})${rosterViewMode === 'live' && isOut(b.player.id, team.id) ? ` ✚ ${t('injured')}` : ''}`
                                  )
                                  .join(', ')}
                              </p>
                            </div>
                          )}
                          <TeamGapsNote gaps={teamGaps} handlers={gapHandlers} />
                          </>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <>
          {/* Phone: compact team picker */}
          <div className="sm:hidden">
            <label htmlFor="team-detail-select" className="block text-xs font-semibold text-slate-500 mb-1.5">
              {t('Team')}
            </label>
            <select
              id="team-detail-select"
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full h-11 px-3 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-900"
            >
              {DIVISIONS.map(({ division, conference }) => (
                <optgroup key={division} label={`${confLabel(conference)} · ${divLabel(division)}`}>
                  {visibleTeams
                    .filter((tm) => divisionOf(tm) === division)
                    .map((tm) => (
                      <option key={tm.id} value={tm.id}>
                        {fullName(tm.id, isReal)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Single-Team Selector Matrix (tablet & desktop) */}
          <div className="hidden sm:block bg-white border border-slate-200 rounded-lg p-5">
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${DIVISIONS.length > 4 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-6`}>
              {DIVISIONS.map(({ division, conference }) => {
                const divTeams = visibleTeams.filter(
                  (tm) => divisionOf(tm) === division
                );
                return (
                  <div key={division}>
                    <div className="text-xs font-semibold text-slate-500 mb-2.5 pb-1.5 border-b border-slate-100 flex items-center justify-between">
                      <span>
                        {confLabel(conference)} · {divLabel(division)}
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {divTeams.length}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {divTeams.map((team) => {
                        const isSelected = team.id === selectedTeamId;
                        const snap = activeRosters[team.id];
                        const acquiredCount =
                          rosterViewMode === 'live'
                            ? snap?.activePlayers.filter(
                                (p) => p.status === 'acquired-via-trade'
                              ).length ?? 0
                            : 0;

                        return (
                          <button
                            key={team.id}
                            type="button"
                            onClick={() => setSelectedTeamId(team.id)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-left text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-slate-900 text-white font-medium'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <TeamCrest teamId={team.id} size="sm" real={isReal} />
                              <span className="truncate">
                                {fullName(team.id, isReal)}
                              </span>
                            </span>
                            {acquiredCount > 0 && (
                              <span
                                className={`font-mono text-[11px] tabular-nums ml-2 shrink-0 ${
                                  isSelected
                                    ? 'text-emerald-300 dark:text-emerald-50'
                                    : 'text-emerald-700'
                                }`}
                              >
                                +{acquiredCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Real mode: the real roster replaces the franchise table */}
          {rosterViewMode === 'real' && selectedSnapshot && (
            <RealTeamPanel
              teamId={selectedSnapshot.team.id}
              real={realTeams?.[selectedSnapshot.team.id]}
              realSeasonText={realSeasonText}
            />
          )}

          {/* Selected Franchise Roster Table */}
          {rosterViewMode !== 'real' && selectedSnapshot && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <TeamCrest teamId={selectedSnapshot.team.id} size="lg" real={isReal} />
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {getLook(selectedSnapshot.team.id, undefined, isReal)?.city ?? selectedSnapshot.team.city}{' '}
                      {getLook(selectedSnapshot.team.id, undefined, isReal)?.name ?? selectedSnapshot.team.name}
                    </h2>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 mt-0.5">
                      <span>{confLabel(teamAlignment(selectedSnapshot.team, alignSeason).conference)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{divLabel(divisionOf(selectedSnapshot.team))}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {t('{n} tracked players', { n: selectedSnapshot.activePlayers.length })}
                      </span>
                    </div>
                    <CrestEditor teamId={selectedSnapshot.team.id} />
                    {lineupOf(selectedSnapshot.team.id) && (
                      <div className="mt-1.5 text-[11.5px] text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 px-2 py-0.5 font-semibold">
                          📷 {t('Starting five from your save')}
                        </span>
                        <button
                          type="button"
                          onClick={() => clearLineup(selectedSnapshot.team.id)}
                          className="underline underline-offset-2 hover:text-slate-900 cursor-pointer"
                        >
                          {t('Back to the automatic one')}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setAddPlayerOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('Add Custom Player')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToTeamTrades(selectedSnapshot.team.id)}
                    className="px-3.5 py-2 min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    {t('View Franchise Trades')}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 tracking-wide">
                      <th className="py-2.5 pl-4 sm:pl-5 pr-2 sm:pr-3 w-14">{t('No.')}</th>
                      <th className="py-2.5 px-2 sm:px-3">{t('Player')}</th>
                      <th className="py-2.5 px-3 w-16">{t('Pos')}</th>
                      <th className="py-2.5 px-3 w-24 hidden sm:table-cell">{t('Unit')}</th>
                      <th className="py-2.5 px-3 hidden md:table-cell">{t('Origin')}</th>
                      <th className="py-2.5 px-3 hidden md:table-cell">{t('Role / Acquisition')}</th>
                      <th className="py-2.5 pl-1 sm:pl-3 pr-2 sm:pr-5 text-right sm:w-40">{t('Action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {bySave(selectedSnapshot.activePlayers, selectedSnapshot.team.id).map((entry) => {
                      const originTeam = TEAM_MAP[entry.player.originTeamId];
                      const isCustomAdded = customPlayerIds.has(entry.player.id);
                      const teamId = selectedSnapshot.team.id;
                      const out = rosterViewMode === 'live' && isOut(entry.player.id, teamId);
                      const covering = rosterViewMode === 'live' ? subOf(entry.player.id, teamId) : undefined;
                      return (
                        <tr
                          key={entry.player.id}
                          className="hover:bg-slate-50/80 transition-colors h-11"
                        >
                          <td className="py-2 pl-4 sm:pl-5 pr-2 sm:pr-3 font-mono text-xs text-slate-500 tabular-nums">
                            {entry.player.jersey ? `#${entry.player.jersey}` : '–'}
                          </td>
                          <td className="py-2 px-2 sm:px-3 font-medium text-slate-900 whitespace-nowrap sm:whitespace-normal">
                            <PlayerNameWithHonor player={entry.player} />
                            {out && (
                              <span className="sm:hidden ml-1.5 inline-flex items-center gap-0.5 rounded bg-red-50 px-1 py-0.5 text-[10px] font-bold text-red-700 align-middle">
                                <Cross className="w-2.5 h-2.5" aria-hidden="true" />
                                {t('Injured')}
                              </span>
                            )}
                            {(out && injured[entry.player.id]?.sub) || covering ? (
                              <div className="text-[11px] font-normal text-slate-500 sm:hidden">
                                {out
                                  ? t('{player} starts', { player: nameOf(injured[entry.player.id]!.sub!) })
                                  : t('Starts for {player}', { player: nameOf(covering!) })}
                              </div>
                            ) : null}
                          </td>
                          <td className="py-2 px-3 font-mono text-xs text-slate-600">
                            {entry.player.pos}
                          </td>
                          <td className="py-2 px-3 text-xs hidden sm:table-cell">
                            {out ? (
                              <span className="font-semibold text-red-700">
                                {t('Injured')}
                                {injured[entry.player.id]?.sub && (
                                  <span className="block font-normal text-slate-500">
                                    {t('{player} starts', { player: nameOf(injured[entry.player.id]!.sub!) })}
                                  </span>
                                )}
                              </span>
                            ) : covering ? (
                              <span className="font-semibold text-slate-900">
                                {t('Starter')}
                                <span className="block font-normal text-slate-500">
                                  {t('for {player}', { player: nameOf(covering) })}
                                </span>
                              </span>
                            ) : starts(entry.player, teamId) ? (
                              <span className="font-semibold text-slate-900">
                                {t('Starter')}
                              </span>
                            ) : (
                              <span className="text-slate-500">{t('Bench')}</span>
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono text-xs text-slate-500 hidden md:table-cell">
                            {entry.player.originTeamId === FREE_AGENT_ID
                              ? t('Free agent')
                              : originTeam
                                ? originTeam.id
                                : entry.player.originTeamId}
                            {entry.player.originTeamId !== FREE_AGENT_ID &&
                              entry.player.entrySeason !== ERA.startSeason &&
                              ` (${t('{year} Draft', { year: entry.player.entrySeason.slice(0, 4) })})`}
                          </td>
                          <td className="py-2 px-3 text-xs hidden md:table-cell">
                            {entry.status === 'signed-free-agent' ? (
                              <span className="text-emerald-700 font-medium">
                                {entry.acquiredFromTeamId && entry.acquiredFromTeamId !== FREE_AGENT_ID
                                  ? t('Signed as free agent from {team}', { team: entry.acquiredFromTeamId })
                                  : t('Signed as free agent')}{' '}
                                · {entry.acquiredDate}
                              </span>
                            ) : entry.status === 'acquired-via-trade' ? (
                              <span className="text-emerald-700 font-medium">
                                {t('Acquired from {team}', { team: entry.acquiredFromTeamId ?? '' })} ·{' '}
                                {entry.acquiredDate}
                              </span>
                            ) : entry.status === 'drafted-later' ? (
                              <span className="text-slate-600">
                                {entry.player.roleNote ??
                                  t('Entered {season}', { season: entry.player.entrySeason })}
                              </span>
                            ) : (
                              <span className="text-slate-500">
                                {entry.player.roleNote ??
                                  t(ERA.rosters.defaultRole)}
                              </span>
                            )}
                          </td>
                          <td className="py-2 pl-1 sm:pl-3 pr-2 sm:pr-5 text-right">
                            {(rosterViewMode === 'live' || isCustomAdded) ? (
                              <button
                                type="button"
                                onClick={() => setActionSheetPlayer(entry.player)}
                                aria-label={t('Actions for {player}', { player: entry.player.name })}
                                className="sm:hidden inline-flex items-center justify-center min-w-11 min-h-11 -mr-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                              >
                                <MoreHorizontal className="w-5 h-5" />
                              </button>
                            ) : (
                              <span className="sm:hidden inline-flex items-center justify-center min-w-11 text-slate-400" title={t('Locked')}>
                                <Lock className="w-3.5 h-3.5" aria-label={t('Locked')} />
                              </span>
                            )}
                            <div className="hidden sm:inline-flex items-center justify-end gap-3">
                              {isCustomAdded && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRemoveCustomPlayer(entry.player.id)
                                  }
                                  title={t('Remove custom player')}
                                  aria-label={t('Remove {player}', { player: entry.player.name })}
                                  className="inline-flex items-center justify-center min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 text-slate-400 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {rosterViewMode === 'live' ? (
                                <>
                                  <button
                                    type="button"
                                    aria-label={t('Trade')}
                                    title={t('Trade')}
                                    onClick={() =>
                                      onInitiateTradeForPlayer(
                                        selectedSnapshot.team.id,
                                        entry.player.id
                                      )
                                    }
                                    className="inline-flex items-center gap-1 min-h-11 min-w-11 sm:min-w-0 justify-center sm:min-h-8 px-1.5 text-xs font-medium text-red-700 hover:text-red-800 whitespace-nowrap cursor-pointer"
                                  >
                                    <ArrowLeftRight className="w-4 h-4 sm:w-3 sm:h-3" />
                                    <span className="hidden sm:inline">{t('Trade')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={t('Retire')}
                                    title={t('Retire')}
                                    onClick={() =>
                                      onManualRetirePlayer(
                                        entry.player.id,
                                        selectedSnapshot.team.id
                                      )
                                    }
                                    className="inline-flex items-center gap-1 min-h-11 min-w-11 sm:min-w-0 justify-center sm:min-h-8 px-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
                                  >
                                    <UserMinus className="w-4 h-4 sm:w-3 sm:h-3" />
                                    <span className="hidden sm:inline">{t('Retire')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={t('Release')}
                                    title={t('Release')}
                                    onClick={() => onReleasePlayer(entry.player.id, selectedSnapshot.team.id)}
                                    className="inline-flex items-center gap-1 min-h-11 min-w-11 sm:min-w-0 justify-center sm:min-h-8 px-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
                                  >
                                    <UserX className="w-4 h-4 sm:w-3 sm:h-3" />
                                    <span className="hidden sm:inline">{t('Release')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={out ? t('Healthy') : t('Injured')}
                                    title={out ? t('Mark as healthy again') : t('Mark as injured')}
                                    onClick={() => toggleInjury(entry.player, teamId)}
                                    className={`inline-flex items-center gap-1 min-h-11 min-w-11 sm:min-w-0 justify-center sm:min-h-8 px-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${out ? 'text-emerald-700 hover:text-emerald-800' : 'text-slate-600 hover:text-red-700'}`}
                                  >
                                    {out ? <HeartPulse className="w-4 h-4 sm:w-3 sm:h-3" /> : <Cross className="w-4 h-4 sm:w-3 sm:h-3" />}
                                    <span className="hidden sm:inline">{out ? t('Healthy') : t('Injured')}</span>
                                  </button>
                                </>
                              ) : (
                                <span className="text-xs text-slate-400 font-mono">
                                  {t('Locked')}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {selectedSnapshot.activePlayers.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-8 text-center text-sm text-slate-500"
                        >
                          {t('No players active on this expansion roster until their inaugural season or expansion draft.')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {rosterViewMode === 'live' &&
                (selectedSnapshot.departedPlayers.length > 0 ||
                  selectedSnapshot.retiredPlayers.length > 0 ||
                  selectedSnapshot.draftPicksAcquired.length > 0) && (
                  <div className="p-5 sm:p-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50/40">
                    <div>
                      <h3 className="font-display text-xs font-semibold text-slate-500 tracking-wide mb-2.5">
                        {t('Left {team}', { team: selectedSnapshot.team.id })}
                      </h3>
                      {selectedSnapshot.departedPlayers.length > 0 ? (
                        <ul className="space-y-1.5 text-xs">
                          {selectedSnapshot.departedPlayers.map((dep) => (
                            <li
                              key={`${dep.player.id}-${dep.tradeDate}`}
                              className="flex items-baseline justify-between gap-2 text-slate-600"
                            >
                              <span className="font-medium text-slate-800">
                                {dep.player.name}
                              </span>
                              <span className="font-mono text-slate-500 tabular-nums shrink-0">
                                {dep.via === 'release'
                                  ? t('released')
                                  : dep.via === 'signing'
                                    ? t('signed with {team}', { team: dep.tradedToTeamId })
                                    : t('to {team}', { team: dep.tradedToTeamId })}{' '}
                                · {dep.tradeDate}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-400">
                          {t('No players have left.')}
                        </p>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-xs font-semibold text-slate-500 tracking-wide mb-2.5">
                        {t('Retired From {team}', { team: selectedSnapshot.team.id })}
                      </h3>
                      {selectedSnapshot.retiredPlayers.length > 0 ? (
                        <ul className="space-y-2 text-xs">
                          {selectedSnapshot.retiredPlayers.map((ret) => (
                            <li
                              key={`${ret.player.id}-${ret.source}`}
                              className="flex items-center justify-between gap-2 text-slate-600"
                            >
                              <div className="min-w-0">
                                <span className="font-medium text-slate-800">
                                  {ret.player.name}
                                </span>
                                <span className="ml-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                                  {ret.displayDate} · {ret.source === 'manual' ? t('Manual') : t('Real')}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRestoreRetiredPlayer(ret)}
                                className="inline-flex items-center gap-1 min-h-9 sm:min-h-7 px-2 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>{t('Restore')}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-400">
                          {t('No retired players on this team.')}
                        </p>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-xs font-semibold text-slate-500 tracking-wide mb-2.5">
                        {t('Draft Picks & Rights Acquired')}
                      </h3>
                      {selectedSnapshot.draftPicksAcquired.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {selectedSnapshot.draftPicksAcquired.map((pk, idx) => (
                            <li key={idx}>{pick(pk)}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-400">
                          {t('No picks acquired via executed trades.')}
                        </p>
                      )}
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* Live mode: side-by-side comparison with the real roster of the same season */}
          {rosterViewMode === 'live' && selectedSnapshot && realTeams?.[selectedSnapshot.team.id] && (
            <RealTeamPanel
              teamId={selectedSnapshot.team.id}
              real={realTeams[selectedSnapshot.team.id]}
              realSeasonText={realSeasonText}
              comparison={realComparisons[selectedSnapshot.team.id]}
              liveEntries={selectedSnapshot.activePlayers}
              onJumpToTeamTrades={onJumpToTeamTrades}
            />
          )}
        </>
      )}

      {/* Add Custom Player Modal */}
      {addPlayerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-player-title"
        >
          <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2
                id="add-player-title"
                className="font-display text-base font-bold text-slate-900"
              >
                {t('Add Player to {team}', { team: selectedTeamId })}
              </h2>
              <button
                type="button"
                onClick={() => setAddPlayerOpen(false)}
                aria-label={t('Close')}
                className="w-11 h-11 -mr-2 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePlayer} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {t('Player Name')}
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setFormError('');
                  }}
                  placeholder={t('e.g., Anthony Bonner')}
                  className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {t('Position')}
                  </label>
                  <select
                    value={newPos}
                    onChange={(e) => setNewPos(e.target.value as Player['pos'])}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                  >
                    <option value="PG">PG</option>
                    <option value="SG">SG</option>
                    <option value="SF">SF</option>
                    <option value="PF">PF</option>
                    <option value="C">C</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {t('Jersey #')}
                  </label>
                  <input
                    type="text"
                    value={newJersey}
                    onChange={(e) => setNewJersey(e.target.value)}
                    placeholder="34"
                    className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm text-slate-900 font-mono focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {t('Role / Roster Note (Optional)')}
                </label>
                <input
                  type="text"
                  value={newRoleNote}
                  onChange={(e) => setNewRoleNote(e.target.value)}
                  placeholder={t('e.g., Custom 2K Bench Wing')}
                  className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newIsStarter}
                  onChange={(e) => setNewIsStarter(e.target.checked)}
                  className="rounded border-slate-300 text-red-700 focus:ring-red-700"
                />
                <span>{t('Include in Starting 5')}</span>
              </label>

              {formError && (
                <div className="text-xs font-medium text-red-700">{formError}</div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddPlayerOpen(false)}
                  className="px-4 py-2 min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 min-h-9 rounded-md bg-red-700 hover:bg-red-800 text-white text-xs font-medium cursor-pointer"
                >
                  {t('Add to {team}', { team: selectedTeamId })}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {actionSheetPlayer && (
        <PlayerActionSheet
          player={actionSheetPlayer}
          canTrade={rosterViewMode === 'live'}
          canRemoveCustom={customPlayerIds.has(actionSheetPlayer.id)}
          onClose={() => setActionSheetPlayer(null)}
          onTrade={() => onInitiateTradeForPlayer(selectedSnapshot.team.id, actionSheetPlayer.id)}
          onRetire={() => onManualRetirePlayer(actionSheetPlayer.id, selectedSnapshot.team.id)}
          onRelease={() => onReleasePlayer(actionSheetPlayer.id, selectedSnapshot.team.id)}
          onRemoveCustom={() => onRemoveCustomPlayer(actionSheetPlayer.id)}
          injured={isOut(actionSheetPlayer.id, selectedSnapshot.team.id)}
          onToggleInjury={() => toggleInjury(actionSheetPlayer, selectedSnapshot.team.id)}
        />
      )}

      {/* Injured starter: who moves into the starting five (no OVR change, just who starts) */}
      {subPick && (() => {
        const roster = liveRosters[subPick.teamId]?.activePlayers ?? [];
        const options = roster
          .filter((e) => e.player.id !== subPick.player.id && !starts(e.player, subPick.teamId) && !isOut(e.player.id, subPick.teamId) && !subOf(e.player.id, subPick.teamId))
          .sort((a, b) => Number(b.player.pos === subPick.player.pos) - Number(a.player.pos === subPick.player.pos));
        const choose = (sub?: string) => {
          setInjury(subPick.player.id, sub ? { team: subPick.teamId, sub } : { team: subPick.teamId });
          setSubPick(null);
        };
        return (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sub-pick-title"
            onClick={() => setSubPick(null)}
          >
            <div
              className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl max-w-md w-full max-h-[85vh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 pt-4 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700">
                  <Cross className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('{player} injured', { player: subPick.player.name })}
                </div>
                <h2 id="sub-pick-title" className="font-display text-base font-bold text-slate-900 mt-0.5">
                  {t('Who starts in his place?')}
                </h2>
              </div>
              <ul className="overflow-y-auto py-1">
                {options.map((e) => (
                  <li key={e.player.id}>
                    <button
                      type="button"
                      onClick={() => choose(e.player.id)}
                      className="w-full flex items-center justify-between gap-3 px-5 min-h-12 text-sm text-left cursor-pointer hover:bg-slate-50"
                    >
                      <span className="font-medium text-slate-900 truncate">{e.player.name}</span>
                      <span className={`font-mono text-xs tabular-nums shrink-0 ${e.player.pos === subPick.player.pos ? 'font-bold text-slate-900' : 'text-slate-500'}`}>
                        {e.player.pos}{e.player.jersey ? ` · #${e.player.jersey}` : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="px-4 pt-2 pb-4 border-t border-slate-100 flex gap-2">
                <button
                  type="button"
                  onClick={() => setSubPick(null)}
                  className="flex-1 min-h-11 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 cursor-pointer"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => choose()}
                  className="flex-1 min-h-11 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 cursor-pointer"
                >
                  {t('Decide later')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {gapsOpen && rosterViewMode === 'live' && (
        <RealityGapsSheet
          seasonText={realSeasonText}
          gaps={realityGaps}
          leftMidSeason={leftMidSeason}
          handlers={gapHandlers}
          onClose={() => setGapsOpen(false)}
        />
      )}
    </div>
  );
}
