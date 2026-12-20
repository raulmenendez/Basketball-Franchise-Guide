import {
  ERA,
  FREE_AGENT_ID,
  HISTORICAL_RETIREMENTS,
  HISTORICAL_SIGNINGS,
  HISTORICAL_TRADES,
  PLAYER_MAP,
  PLAYERS_DATABASE,
  SEASONS,
  TEAMS,
} from '../data/era';
import {
  DepartedPlayerEntry,
  FreeAgentEntry,
  LeagueLedgerState,
  Player,
  RetiredPlayerEntry,
  RosterPlayerEntry,
  SeasonId,
  TeamRosterSnapshot,
  Team,
} from '../types/nba';

// Season order for the active era (recomputed per call: the era can change at runtime).
function seasonIndex(season: SeasonId): number {
  const idx = SEASONS.findIndex((s) => s.id === season);
  return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
}

export function isSeasonIncluded(entrySeason: SeasonId, activeSeason: SeasonId): boolean {
  return seasonIndex(entrySeason) <= seasonIndex(activeSeason);
}

export function isTeamActiveInSeason(teamId: string, activeSeason: SeasonId): boolean {
  const team = TEAMS.find((t) => t.id === teamId);
  if (!team) return false;
  if (!team.expansionSeason) return true;
  return isSeasonIncluded(team.expansionSeason, activeSeason);
}

/** Conference and division a team played in that season (after a realignment, if any). */
export function teamAlignment(team: Team, season: SeasonId): { conference: Team['conference']; division: Team['division'] } {
  if (team.realignment && isSeasonIncluded(team.realignment.from, season)) return team.realignment;
  const moved = team.realignments?.filter((r) => isSeasonIncluded(r.from, season)).pop();
  return moved ?? { conference: team.conference, division: team.division };
}

export function resolvePlayer(playerId: string, customPlayers?: Player[]): Player | undefined {
  if (PLAYER_MAP[playerId]) return PLAYER_MAP[playerId];
  return customPlayers?.find((p) => p.id === playerId);
}

type MoveVia = 'trade' | 'signing' | 'release';

/**
 * Eras with starters per season (Modern Era): the player as he opens that season, with isStarter
 * set from startsIn. Cached so each player/season keeps one object.
 */
const seasonStarterCache = new Map<string, Player>();
export function asOfSeason(player: Player, season: SeasonId): Player {
  if (!player.startsIn) return player;
  const isStarter = player.startsIn.includes(season);
  if (Boolean(player.isStarter) === isStarter) return player;
  const key = `${player.id}|${season}`;
  let p = seasonStarterCache.get(key);
  if (!p || p.name !== player.name) {
    p = { ...player, isStarter };
    seasonStarterCache.set(key, p);
  }
  return p;
}

interface Location {
  teamId: string; // FREE_AGENT_ID for the free-agent pool
  status: RosterPlayerEntry['status'];
  acquiredFromTeamId?: string;
  acquiredTradeTitle?: string;
  acquiredDate?: string;
}

interface LeagueComputation {
  snapshots: Record<string, TeamRosterSnapshot>;
  freeAgents: FreeAgentEntry[];
}

/**
 * Computes the live league without ever mutating the active era's immutable 2K baseline.
 * Starts from Opening Night rosters (plus custom players), adds draftees and free agents up
 * through `activeSeason`, applies every executed trade, signing and manual roster move in date
 * order, then removes retired players (unless a later signing brought them back).
 */
function computeLeague(state: LeagueLedgerState, mode: 'live' | 'baseline-2k27'): LeagueComputation {
  const customPlayers = state.customPlayers ?? [];
  const allPlayers: Player[] = [...PLAYERS_DATABASE, ...customPlayers];
  const combinedPlayerMap: Record<string, Player> = {
    ...PLAYER_MAP,
    ...Object.fromEntries(customPlayers.map((p) => [p.id, p])),
  };

  const snapshots: Record<string, TeamRosterSnapshot> = {};
  for (const team of TEAMS) {
    snapshots[team.id] = { team, activePlayers: [], departedPlayers: [], retiredPlayers: [], draftPicksAcquired: [] };
  }

  const executedSignings = HISTORICAL_SIGNINGS.filter((s) => state.signingDecisions?.[s.id] === 'executed');
  const rosterMoves = state.rosterMoves ?? [];

  const currentLocation: Record<string, Location> = {};
  const poolInfo: Record<string, { previousTeamId?: string; since?: string; reason: FreeAgentEntry['reason'] }> = {};

  for (const player of allPlayers) {
    if (mode === 'baseline-2k27') {
      if (player.entrySeason === ERA.startSeason && player.originTeamId !== FREE_AGENT_ID) {
        currentLocation[player.id] = { teamId: player.originTeamId, status: 'original-2k27' };
      }
      continue;
    }

    const inSeason = seasonIndex(player.entrySeason) <= seasonIndex(state.activeSeason);
    const moved =
      HISTORICAL_TRADES.some(
        (t) => state.decisions[t.id] === 'executed' && t.legs.some((leg) => leg.playersIn.includes(player.id))
      ) ||
      state.customTrades.some((ct) => ct.legs.some((leg) => leg.playersIn.includes(player.id))) ||
      executedSignings.some((s) => s.playerId === player.id) ||
      rosterMoves.some((m) => m.playerId === player.id);

    if (inSeason || moved) {
      currentLocation[player.id] = {
        teamId: player.originTeamId,
        status: player.entrySeason === ERA.startSeason ? 'original-2k27' : 'drafted-later',
      };
      if (player.originTeamId === FREE_AGENT_ID) poolInfo[player.id] = { reason: 'unsigned' };
    }
  }

  // Latest date at which each player was signed (to undo an earlier retirement = comeback).
  const lastSigningDate: Record<string, string> = {};

  if (mode === 'live') {
    type Tx = {
      sortDate: string;
      displayDate: string;
      title: string;
      via: MoveVia;
      legs: { receivingTeamId: string; playersIn: string[]; picksIn: string[] }[];
    };
    const transactions: Tx[] = [];

    for (const trade of HISTORICAL_TRADES) {
      if (state.decisions[trade.id] === 'executed') {
        transactions.push({ sortDate: trade.date, displayDate: trade.displayDate, title: trade.title, via: 'trade', legs: trade.legs });
      }
    }
    for (const ct of state.customTrades) {
      transactions.push({ sortDate: ct.createdAt, displayDate: ct.displayDate, title: ct.title, via: 'trade', legs: ct.legs });
    }
    for (const s of executedSignings) {
      transactions.push({
        sortDate: s.date,
        displayDate: s.displayDate,
        title: s.id,
        via: 'signing',
        legs: [{ receivingTeamId: s.toTeamId, playersIn: [s.playerId], picksIn: [] }],
      });
    }
    for (const m of rosterMoves) {
      transactions.push({
        sortDate: m.createdAt,
        displayDate: m.displayDate,
        title: m.id,
        via: m.kind === 'release' ? 'release' : 'signing',
        legs: [{ receivingTeamId: m.kind === 'release' ? FREE_AGENT_ID : m.teamId, playersIn: [m.playerId], picksIn: [] }],
      });
    }

    transactions.sort((a, b) => a.sortDate.localeCompare(b.sortDate));

    for (const tx of transactions) {
      for (const leg of tx.legs) {
        const toPool = leg.receivingTeamId === FREE_AGENT_ID;
        const destSnap = snapshots[leg.receivingTeamId];
        if (!destSnap && !toPool) continue;

        if (destSnap) {
          for (const pick of leg.picksIn) destSnap.draftPicksAcquired.push(`${pick} (${tx.displayDate})`);
        }

        for (const playerId of leg.playersIn) {
          const player = combinedPlayerMap[playerId];
          if (!player) continue;

          const prev = currentLocation[playerId];
          const fromTeamId = prev ? prev.teamId : player.originTeamId;

          if (fromTeamId && fromTeamId !== leg.receivingTeamId && snapshots[fromTeamId]) {
            const deps = snapshots[fromTeamId].departedPlayers;
            const depEntry: DepartedPlayerEntry = {
              player,
              tradedToTeamId: leg.receivingTeamId,
              via: tx.via,
              tradeTitle: tx.title,
              tradeDate: tx.displayDate,
            };
            const i = deps.findIndex((d) => d.player.id === playerId);
            if (i >= 0) deps[i] = depEntry;
            else deps.push(depEntry);
          }

          if (tx.via === 'signing') lastSigningDate[playerId] = tx.sortDate;

          if (toPool) {
            currentLocation[playerId] = { teamId: FREE_AGENT_ID, status: 'signed-free-agent' };
            poolInfo[playerId] = { previousTeamId: fromTeamId, since: tx.displayDate, reason: 'released' };
            continue;
          }

          delete poolInfo[playerId];
          const isHome = player.entrySeason === ERA.startSeason && leg.receivingTeamId === player.originTeamId;
          currentLocation[playerId] = {
            teamId: leg.receivingTeamId,
            status: isHome ? 'original-2k27' : tx.via === 'signing' ? 'signed-free-agent' : 'acquired-via-trade',
            acquiredFromTeamId: fromTeamId,
            acquiredTradeTitle: tx.title,
            acquiredDate: tx.displayDate,
          };
        }
      }
    }

    // Retirements (historical + manual). A signing dated after a historical retirement is a comeback.
    const retiredByPlayerId: Record<string, RetiredPlayerEntry> = {};

    for (const ret of HISTORICAL_RETIREMENTS) {
      if (state.retirementDecisions?.[ret.id] !== 'executed') continue;
      const player = combinedPlayerMap[ret.playerId];
      if (!player) continue;
      if (lastSigningDate[ret.playerId] && lastSigningDate[ret.playerId] > ret.date) continue;
      const liveLoc = currentLocation[ret.playerId];
      const retiredFromTeamId = liveLoc && liveLoc.teamId !== FREE_AGENT_ID ? liveLoc.teamId : ret.teamId;
      retiredByPlayerId[ret.playerId] = {
        player,
        retiredFromTeamId,
        displayDate: ret.displayDate,
        season: ret.season,
        source: 'historical',
        historicalRetirementId: ret.id,
      };
    }

    for (const manual of Object.values(state.manualRetirements ?? {})) {
      const player = combinedPlayerMap[manual.playerId];
      if (!player) continue;
      const liveLoc = currentLocation[manual.playerId];
      const retiredFromTeamId = liveLoc && liveLoc.teamId !== FREE_AGENT_ID ? liveLoc.teamId : manual.retiredFromTeamId;
      retiredByPlayerId[manual.playerId] = {
        player,
        retiredFromTeamId,
        displayDate: manual.displayDate,
        season: manual.season,
        source: 'manual',
      };
    }

    for (const [playerId, retEntry] of Object.entries(retiredByPlayerId)) {
      delete currentLocation[playerId];
      delete poolInfo[playerId];
      snapshots[retEntry.retiredFromTeamId]?.retiredPlayers.push(retEntry);
    }
  }

  const freeAgents: FreeAgentEntry[] = [];
  const posRank: Record<string, number> = { PG: 1, SG: 2, SF: 3, PF: 4, C: 5 };

  for (const [playerId, loc] of Object.entries(currentLocation)) {
    const player = combinedPlayerMap[playerId];
    if (!player) continue;
    if (loc.teamId === FREE_AGENT_ID) {
      const info = poolInfo[playerId] ?? { reason: 'unsigned' as const };
      freeAgents.push({ player, ...info });
      continue;
    }
    const snap = snapshots[loc.teamId];
    if (!snap) continue;
    snap.activePlayers.push({
      player: asOfSeason(player, mode === 'baseline-2k27' ? ERA.startSeason : state.activeSeason),
      status: loc.status,
      acquiredFromTeamId: loc.acquiredFromTeamId,
      acquiredTradeTitle: loc.acquiredTradeTitle,
      acquiredDate: loc.acquiredDate,
    });
  }

  for (const snap of Object.values(snapshots)) {
    snap.activePlayers.sort((a, b) => {
      const aStarter = a.player.isStarter ? 0 : 1;
      const bStarter = b.player.isStarter ? 0 : 1;
      if (aStarter !== bStarter) return aStarter - bStarter;
      const aRole = a.player.roleNote ? 0 : 1;
      const bRole = b.player.roleNote ? 0 : 1;
      if (aRole !== bRole) return aRole - bRole;
      return (posRank[a.player.pos] ?? 9) - (posRank[b.player.pos] ?? 9);
    });
  }

  freeAgents.sort(
    (a, b) => (posRank[a.player.pos] ?? 9) - (posRank[b.player.pos] ?? 9) || a.player.name.localeCompare(b.player.name)
  );

  return { snapshots, freeAgents };
}

export function computeLeagueRosters(
  state: LeagueLedgerState,
  mode: 'live' | 'baseline-2k27' = 'live'
): Record<string, TeamRosterSnapshot> {
  return computeLeague(state, mode).snapshots;
}

export function computeFreeAgentPool(state: LeagueLedgerState): FreeAgentEntry[] {
  return computeLeague(state, 'live').freeAgents;
}

/** Live team of every active player (free agents map to FREE_AGENT_ID). */
export function computePlayerLocations(state: LeagueLedgerState): Record<string, string> {
  const { snapshots, freeAgents } = computeLeague(state, 'live');
  const map: Record<string, string> = {};
  for (const [teamId, snap] of Object.entries(snapshots)) {
    for (const entry of snap.activePlayers) map[entry.player.id] = teamId;
  }
  for (const fa of freeAgents) map[fa.player.id] = FREE_AGENT_ID;
  return map;
}
