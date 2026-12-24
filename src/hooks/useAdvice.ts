import { useMemo, useSyncExternalStore } from 'react';
import { ERA } from '../data/era';
import { useMyTeam } from '../myTeam';
import type { LeagueLedgerState } from '../types/nba';
import { Advice, advise, STRATEGIES, Strategy, useAdvisorData } from '../utils/advisor';
import { usePlayerNotes } from '../utils/gameDay';
import { computeFreeAgentPool, computeLeagueRosters } from '../utils/rosterEngine';
import { useStandings } from '../utils/standings';

/* The strategy is shared: on wide screens the Agenda card sits beside the advisor itself. */
const listeners = new Set<() => void>();
const strategyKey = () => `ui-advisor-${ERA.id}-strategy`;

function readStrategy(): Strategy {
  try {
    const v = localStorage.getItem(strategyKey()) as Strategy | null;
    if (v && STRATEGIES.includes(v)) return v;
  } catch {
    /* ignore */
  }
  return 'balanced';
}
function setStrategy(s: Strategy) {
  try {
    localStorage.setItem(strategyKey(), s);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The advice for the team you play with (null while loading, or with no team picked). */
export function useAdvice(state: LeagueLedgerState) {
  const { teamId } = useMyTeam();
  const season = state.activeSeason;
  const { data, failed } = useAdvisorData(ERA.id);
  const { ovr, contracts, savePlayer } = usePlayerNotes(ERA.id);
  const standings = useStandings(ERA.id, season);
  const strategy = useSyncExternalStore(subscribe, readStrategy);
  const advice = useMemo((): Advice | null => {
    if (!data || !teamId) return null;
    const rosters = computeLeagueRosters(state, 'live');
    if (!rosters[teamId]) return null;
    return advise({ data, season, ovr, contracts, state, teamId, rosters, freeAgents: computeFreeAgentPool(state), standings: standings?.rows ?? {}, strategy });
  }, [data, season, ovr, contracts, state, teamId, standings, strategy]);
  return { advice, failed, strategy, setStrategy, contracts, savePlayer };
}
