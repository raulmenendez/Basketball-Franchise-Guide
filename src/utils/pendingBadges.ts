import { ERA, HISTORICAL_RETIREMENTS, HISTORICAL_SIGNINGS, HISTORICAL_TRADES } from '../data/era';
import { areSigningsReady } from '../data/eras';
import { isMoveShown } from '../data/keyMoves';
import { LeagueLedgerState } from '../types/nba';
import type { ActiveTab } from '../components/TopBar';
import { agendaDateOf, isDue } from './agenda';

/** A nav badge: a count of moves still to decide, or just a dot. */
export type NavBadge = { count: number; label?: string } | { dot: true; label?: string };
export type NavBadges = Partial<Record<ActiveTab, NavBadge>>;

const undecided = (status: string | undefined) => !status || status === 'pending';

/**
 * What is still to do in the active season, per section: historical moves you have neither
 * executed nor skipped, and a dot on Rosters while the league is not 100% real.
 * Free Agents is a pool, not a to-do list, so it never gets a badge.
 * Once the user sets the day their save is on (Agenda), only moves already due by then count.
 */
export function computeNavBadges(state: LeagueLedgerState, realityPct: number | null, showAllMoves = false): NavBadges {
  const season = state.activeSeason;
  const day = agendaDateOf(state, season);
  const due = (m: { date: string }) => !day || isDue(m, day);
  const trades = HISTORICAL_TRADES.filter((tr) => tr.season === season && isMoveShown(tr.id, showAllMoves) && due(tr) && undecided(state.decisions[tr.id])).length;
  const signings = areSigningsReady(ERA, season)
    ? HISTORICAL_SIGNINGS.filter((sg) => sg.season === season && isMoveShown(sg.id, showAllMoves) && due(sg) && undecided(state.signingDecisions?.[sg.id])).length
    : 0;
  const retirements = HISTORICAL_RETIREMENTS.filter(
    (r) => r.season === season && isMoveShown(r.id, showAllMoves) && due(r) && undecided(state.retirementDecisions?.[r.id])
  ).length;

  const out: NavBadges = {};
  if (trades) out.queue = { count: trades };
  if (signings) out.signings = { count: signings };
  if (retirements) out.retirements = { count: retirements };
  if (realityPct !== null && realityPct < 100) out.rosters = { dot: true };
  // Agenda (calendar button): what is due by the save's day; without a day, a dot asking to set it.
  const total = trades + signings + retirements;
  if (total) out.history = day ? { count: total } : { dot: true };
  return out;
}

/** Spoken text for screen readers, e.g. "6 pending". */
export function badgeLabel(badge: NavBadge | undefined, t: (s: string, v?: Record<string, string | number>) => string) {
  if (!badge) return '';
  if ('dot' in badge) return t(badge.label ?? 'Not 100% real yet');
  if (badge.label) return t(badge.label, { n: badge.count });
  return badge.count === 1 ? t('1 pending') : t('{n} pending', { n: badge.count });
}
