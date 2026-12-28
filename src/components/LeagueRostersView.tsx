import { ArrowLeftRight, BookOpen, Check, Cross, HeartPulse, LayoutGrid, List, Lock, MoreHorizontal, Plus, RotateCcw, Trash2, UserMinus, UserX, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ERA, isCurrentSeason, FREE_AGENT_ID, TEAM_MAP, TEAMS } from '../data/era';
import { Division, LeagueLedgerState, Player, RetiredPlayerEntry, RosterPlayerEntry, Team } from '../types/nba';
import { computeLeagueRosters, isTeamActiveInSeason, teamAlignment } from '../utils/rosterEngine';
import { TeamCrest } from './TeamCrest';
import { CrestEditor } from './CrestEditor';
import { PlayerNameWithHonor } from './HonorBadge';
import { PlayerActionSheet } from './PlayerActionSheet';
import { useTeamLook } from '../teamLook';
import { usePrefs } from '../i18n/PreferencesContext';
import { realSeasonFor } from '../utils/realRosters';
import { RealityMeter, realRecord, RealMatchChip, RealTeamPanel } from './RealRosterPanels';
import { GapHandlers, RealityGapsSheet, TeamGapsNote } from './RealityGaps';
import { RealityGap } from '../utils/realityGaps';
import { useLeagueReality } from '../hooks/useLeagueReality';
import { lineupFor, profileOf, startingFive, teamOvr, useGameDayData, useGameDaySaved, useInjuries, useLineups } from '../utils/gameDay';
import { useMyTeam } from '../myTeam';
import { useStandings } from '../utils/standings';
import { RosterBox, RosterHead, RosterList, RosterMore, RosterPlayer, RosterRow, RosterSection, RosterSheet, type RosterLine } from './RosterArt';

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
  const divShort = (d: Division) =>
    lang === 'es'
      ? ({ Atlantic: 'Atlántico', Central: 'Central', Midwest: 'Medio Oeste', Pacific: 'Pacífico', Southeast: 'Sureste', Northwest: 'Noroeste', Southwest: 'Suroeste' } as const)[d]
      : d;
  const divLabel = (d: Division) => (lang === 'es' ? `División ${divShort(d)}` : `${d} Division`);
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
  // Teams unfolded in the list: yours to begin with
  const { teamId: myTeam } = useMyTeam();
  const [openTeams, setOpenTeams] = useState<string[]>(myTeam ? [myTeam] : []);
  const toggleTeam = (id: string) => setOpenTeams((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  // A team opens from its top, and going back leaves the list where you were
  const listScroll = useRef(0);
  const showLayout = (mode: 'all-teams' | 'single-team', teamId?: string) => {
    if (teamId) setSelectedTeamId(teamId);
    if (mode === layoutMode) return;
    if (mode === 'single-team') listScroll.current = window.scrollY;
    setLayoutMode(mode);
  };
  const lastLayout = useRef(layoutMode);
  useEffect(() => {
    if (lastLayout.current === layoutMode) return;
    lastLayout.current = layoutMode;
    window.scrollTo(0, layoutMode === 'single-team' ? 0 : listScroll.current);
  }, [layoutMode]);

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
  const realSeasonText = isCurrentSeason(realSeason) ? '' : seasonShort(realSeason);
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

  // OVR of each player and average of the five, the same ones as in the preview of a game
  const gameData = useGameDayData(ERA.id, alignSeason);
  const { saved } = useGameDaySaved(ERA.id, '');
  const standings = useStandings(ERA.id, state.activeSeason)?.rows;
  const ovrOf = (player: Player) => (gameData ? profileOf(player, gameData, saved.ovr).ovr : undefined);
  const isLive = rosterViewMode === 'live';
  const teamArt = (id: string) => {
    const look = getLook(id, undefined, isReal);
    return { id, abbr: look?.abbr ?? id, name: look?.name ?? id, logo: look?.logo ?? undefined, color: look?.primary, color2: look?.secondary };
  };
  /** «T. J. McConnell» → «McConnell», «Nick Van Exel» → «Van Exel» */
  const lastName = (name: string) => name.replace(/^\S+ (?:[A-Z]\. )*/, '');

  /** Who starts and who does not in your league (or at the 2K start), with the average of the five. */
  const squad = (teamId: string) => {
    const snap = activeRosters[teamId];
    const all = bySave(snap?.activePlayers ?? [], teamId);
    const five = gameData ? startingFive(snap, gameData, saved.ovr, isLive ? injured : {}, lineupOf(teamId)) : [];
    const marked = all.filter((e) => starts(e.player, teamId));
    const starters = gameData
      ? five.flatMap((p) => all.find((e) => e.player.id === p.player.id) ?? [])
      : marked.length ? marked : all.slice(0, 5);
    const ids = new Set(starters.map((e) => e.player.id));
    const bench = all.filter((e) => !ids.has(e.player.id));
    if (gameData) bench.sort((a, b) => (ovrOf(b.player) ?? 0) - (ovrOf(a.player) ?? 0));
    const wl = isLive ? standings?.[teamId] : undefined;
    return {
      starters,
      bench,
      out: isLive ? all.filter((e) => isOut(e.player.id, teamId)) : [],
      average: five.length ? teamOvr(five) : undefined,
      line: [
        wl && `${wl.w}-${wl.l}`,
        t('{n} players', { n: all.length }),
        isLive && snap?.retiredPlayers.length ? t('{n} retired', { n: snap.retiredPlayers.length }) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  };

  const realRow = (team: Team) => {
    const real = realTeams?.[team.id];
    const five = real?.players.slice(0, 5) ?? [];
    // Season in progress: no starts nor minutes published yet, so these are the expected ones.
    const expected = !real || real.players.every((p) => p[4] === 0);
    return (
      <RosterRow
        key={team.id}
        team={teamArt(team.id)}
        line={five.slice(0, 3).map(([name]) => lastName(name)).join(', ')}
        openLine={[fullName(team.id, true), real && realRecord(real, t).split(' · ')[1]].filter(Boolean).join(' · ')}
        value={real?.w != null ? `${real.w}-${real.l}` : undefined}
        open={openTeams.includes(team.id)}
        onToggle={() => toggleTeam(team.id)}
      >
        {real ? (
          <>
            <div className="rt-cap">
              <span>{expected ? t('Expected starting 5') : t('Most frequent starting 5')}</span>
              {!expected && <span>{t('GS · MIN')}</span>}
            </div>
            <RosterList
              players={five.map(([name, pos, , gs, mpg]) => ({ id: name, name, pos, extra: mpg > 0 ? `${gs} · ${mpg.toFixed(1)}` : undefined }))}
            />
            <RosterMore label={t('Bench ({n}) and details', { n: Math.max(0, real.players.length - 5) })} onClick={() => showLayout('single-team', team.id)} />
          </>
        ) : (
          <p className="text-xs">{t('No real-life data for this team and season.')}</p>
        )}
      </RosterRow>
    );
  };

  const teamRow = (team: Team) => {
    const { starters, bench, out, average, line } = squad(team.id);
    const cmp = isLive ? realComparisons[team.id] : undefined;
    const teamGaps = cmp ? gapsByTeam[team.id] ?? [] : [];
    const best = gameData ? [...starters].sort((a, b) => (ovrOf(b.player) ?? 0) - (ovrOf(a.player) ?? 0)) : starters;
    const players: RosterLine[] = starters.map(({ player }) => {
      const covering = isLive ? subOf(player.id, team.id) : undefined;
      return {
        id: player.id,
        pos: player.pos,
        name: player.name,
        note: covering ? t('for {player}', { player: nameOf(covering) }) : undefined,
        mark: cmp?.liveMatches.get(player.id) === 'starter' && (
          <Check className="w-3.5 h-3.5 shrink-0 text-emerald-700" aria-label={t('Real starter')} />
        ),
        extra: player.jersey ? `#${player.jersey}` : undefined,
        value: ovrOf(player),
      };
    });
    return (
      <RosterRow
        key={team.id}
        team={teamArt(team.id)}
        line={best.slice(0, 3).map((e) => lastName(e.player.name)).join(', ') || line}
        openLine={line}
        badge={teamGaps.length === 0 ? undefined : teamGaps.length === 1 ? t('1 missing') : t('{n} missing', { n: teamGaps.length })}
        injured={{ n: out.length, label: t('Injured') }}
        value={average}
        valueTitle={t('Average OVR of the starting five')}
        open={openTeams.includes(team.id)}
        onToggle={() => toggleTeam(team.id)}
      >
        <div className="rt-cap">
          <span>{lineupOf(team.id) ? `📷 ${t('Starting five from your save')}` : t('Starting 5')}</span>
          {cmp && <RealMatchChip comparison={cmp} />}
        </div>
        <RosterList players={players} />
        {out.length > 0 && (
          <p className="rt-out">
            <Cross className="inline w-3 h-3 mr-1 -mt-0.5" aria-hidden="true" />
            <b>{t('Injured')}:</b> {out.map((e) => e.player.name).join(', ')}
          </p>
        )}
        <TeamGapsNote gaps={teamGaps} handlers={gapHandlers} />
        <RosterMore label={t('Bench ({n}) and actions', { n: bench.length })} onClick={() => showLayout('single-team', team.id)} />
      </RosterRow>
    );
  };

  /** Where he comes from and how he got here */
  const originOf = ({ player }: RosterPlayerEntry) =>
    player.originTeamId === FREE_AGENT_ID
      ? t('Free agent')
      : `${TEAM_MAP[player.originTeamId]?.id ?? player.originTeamId}${player.entrySeason !== ERA.startSeason ? ` (${t('{year} Draft', { year: player.entrySeason.slice(0, 4) })})` : ''}`;
  const arrivalOf = (entry: RosterPlayerEntry) =>
    entry.status === 'signed-free-agent'
      ? `${entry.acquiredFromTeamId && entry.acquiredFromTeamId !== FREE_AGENT_ID ? t('Signed as free agent from {team}', { team: entry.acquiredFromTeamId }) : t('Signed as free agent')} · ${entry.acquiredDate}`
      : entry.status === 'acquired-via-trade'
        ? `${t('Acquired from {team}', { team: entry.acquiredFromTeamId ?? '' })} · ${entry.acquiredDate}`
        : '';

  const playerRow = (entry: RosterPlayerEntry, teamId: string) => {
    const { player } = entry;
    const isCustomAdded = customPlayerIds.has(player.id);
    const out = isLive && isOut(player.id, teamId);
    const covering = isLive ? subOf(player.id, teamId) : undefined;
    const sub = injured[player.id]?.sub;
    const arrival = arrivalOf(entry);
    const role =
      player.roleNote ?? (entry.status === 'drafted-later' ? t('Entered {season}', { season: player.entrySeason }) : t(ERA.rosters.defaultRole));
    return (
      <RosterPlayer
        key={player.id}
        num={player.jersey || '–'}
        name={<PlayerNameWithHonor player={player} />}
        value={ovrOf(player)}
        sub={
          <>
            {player.pos}
            {out && (
              <>
                {' · '}
                <span className="hurt">{t('Injured')}</span>
                {sub && ` · ${t('{player} starts', { player: nameOf(sub) })}`}
              </>
            )}
            {covering && ` · ${t('Starts for {player}', { player: nameOf(covering) })}`}
            <span className="hidden md:inline"> · {originOf(entry)}</span>
            {arrival ? (
              <span className="text-emerald-700 font-medium"> · {arrival}</span>
            ) : (
              <span className="hidden md:inline"> · {role}</span>
            )}
          </>
        }
      >
        {isLive || isCustomAdded ? (
          <button
            type="button"
            onClick={() => setActionSheetPlayer(player)}
            aria-label={t('Actions for {player}', { player: player.name })}
            className="rt-dots sm:hidden!"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
        ) : (
          <Lock className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-label={t('Locked')} />
        )}
        {(isLive || isCustomAdded) && (
          <div className="rt-acts hidden! sm:flex!">
            {isCustomAdded && (
              <button type="button" onClick={() => onRemoveCustomPlayer(player.id)} title={t('Remove custom player')} aria-label={t('Remove {player}', { player: player.name })}>
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            {isLive && (
              <>
                <button type="button" onClick={() => onInitiateTradeForPlayer(teamId, player.id)} title={t('Trade')} aria-label={t('Trade')}>
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{t('Trade')}</span>
                </button>
                <button type="button" onClick={() => onManualRetirePlayer(player.id, teamId)} title={t('Retire')} aria-label={t('Retire')}>
                  <UserMinus className="w-3.5 h-3.5" />
                  <span>{t('Retire')}</span>
                </button>
                <button type="button" onClick={() => onReleasePlayer(player.id, teamId)} title={t('Release')} aria-label={t('Release')}>
                  <UserX className="w-3.5 h-3.5" />
                  <span>{t('Release')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleInjury(player, teamId)}
                  title={out ? t('Mark as healthy again') : t('Mark as injured')}
                  aria-label={out ? t('Healthy') : t('Injured')}
                >
                  {out ? <HeartPulse className="w-3.5 h-3.5" /> : <Cross className="w-3.5 h-3.5" />}
                  <span>{out ? t('Healthy') : t('Injured')}</span>
                </button>
              </>
            )}
          </div>
        )}
      </RosterPlayer>
    );
  };

  const selectedId = selectedSnapshot?.team.id ?? selectedTeamId;
  const selectedSquad = squad(selectedId);
  const selectedReal = realTeams?.[selectedId];
  const placeLine = selectedSnapshot
    ? `${t(teamAlignment(selectedSnapshot.team, alignSeason).conference)} · ${divShort(divisionOf(selectedSnapshot.team))}`
    : '';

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
                : t('Live Simulated Rosters')}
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
                onClick={() => showLayout(mode)}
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
        <div className="space-y-6">
          {DIVISIONS.map(({ division, conference }) => {
            const divTeams = visibleTeams.filter((tm) => divisionOf(tm) === division);
            return (
              <section key={division}>
                <RosterHead title={divShort(division)} note={confLabel(conference)} />
                <RosterBox>{divTeams.map(isReal ? realRow : teamRow)}</RosterBox>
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
                                ? 'crest-on-dark bg-slate-900 text-white font-medium'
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
          {isReal && selectedSnapshot && (
            <>
              <RosterSheet
                team={teamArt(selectedId)}
                city={getLook(selectedId, undefined, true)?.city ?? selectedSnapshot.team.city}
                line={[placeLine, selectedReal && realRecord(selectedReal, t)].filter(Boolean).join(' · ')}
              />
              <RealTeamPanel teamId={selectedId} real={selectedReal} realSeasonText={realSeasonText} />
            </>
          )}

          {/* Selected Franchise Roster Table */}
          {rosterViewMode !== 'real' && selectedSnapshot && (
            <RosterSheet
              team={teamArt(selectedId)}
              city={getLook(selectedId)?.city ?? selectedSnapshot.team.city}
              line={[placeLine, selectedSquad.line, selectedSquad.average && t('Average OVR {n}', { n: selectedSquad.average })].filter(Boolean).join(' · ')}
            >
              <div className="rt-tools">
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setAddPlayerOpen(true);
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('Add Custom Player')}
                </button>
                <button type="button" onClick={() => onJumpToTeamTrades(selectedId)}>
                  {t('View Franchise Trades')}
                </button>
              </div>
              <div className="rt-notes">
                {lineupOf(selectedId) && (
                  <div className="text-[11.5px] text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 px-2 py-0.5 font-semibold">
                      📷 {t('Starting five from your save')}
                    </span>
                    <button type="button" onClick={() => clearLineup(selectedId)} className="min-h-8 underline underline-offset-2 hover:text-slate-900">
                      {t('Back to the automatic one')}
                    </button>
                  </div>
                )}
                <CrestEditor teamId={selectedId} />
              </div>

              {selectedSnapshot.activePlayers.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-slate-500">
                  {t('No players active on this expansion roster until their inaugural season or expansion draft.')}
                </p>
              ) : (
                <>
                  <RosterSection>{t('Starters')}</RosterSection>
                  <ul>{selectedSquad.starters.map((entry) => playerRow(entry, selectedId))}</ul>
                  {selectedSquad.bench.length > 0 && (
                    <>
                      <RosterSection>
                        {t('Bench')} · {selectedSquad.bench.length}
                      </RosterSection>
                      <ul>{selectedSquad.bench.map((entry) => playerRow(entry, selectedId))}</ul>
                    </>
                  )}
                </>
              )}

              {rosterViewMode === 'live' &&
                (selectedSnapshot.departedPlayers.length > 0 ||
                  selectedSnapshot.retiredPlayers.length > 0 ||
                  selectedSnapshot.draftPicksAcquired.length > 0) && (
                  <div className="p-4 sm:p-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-6">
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
            </RosterSheet>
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
