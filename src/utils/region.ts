import { SEASONS, TEAM_MAP, TEAMS } from '../data/era';
import { Conference, Division, SeasonId } from '../types/nba';
import { isTeamActiveInSeason, teamAlignment } from './rosterEngine';

/**
 * Conference and division filters. They share the value of the team filter of Trades, Signings
 * and Retirements: 'ALL', a team id, or one of these ('conf:East', 'div:Atlantic'), so picking
 * one replaces the other.
 */
export type RegionFilter = `conf:${Conference}` | `div:${Division}`;

const CONFERENCES: Conference[] = ['East', 'West'];
const DIVISIONS: Division[] = ['Atlantic', 'Central', 'Southeast', 'Midwest', 'Northwest', 'Pacific', 'Southwest'];

export const REGION_FILTERS: readonly RegionFilter[] = [
  ...CONFERENCES.map((c) => `conf:${c}` as const),
  ...DIVISIONS.map((d) => `div:${d}` as const),
];

export const isRegionFilter = (value: string): value is RegionFilter =>
  (REGION_FILTERS as readonly string[]).includes(value);

/** 'East', 'Atlantic'…: the text to translate for a region filter. */
export const regionName = (region: RegionFilter): string => region.slice(region.indexOf(':') + 1);

/** The conferences with the divisions they had that season, or in any season of the era if left out. */
export function regionsIn(season?: SeasonId): { conference: Conference; divisions: Division[] }[] {
  const found: Record<Conference, Set<Division>> = { East: new Set(), West: new Set() };
  for (const id of season ? [season] : SEASONS.map((s) => s.id)) {
    for (const team of TEAMS) {
      if (!isTeamActiveInSeason(team.id, id)) continue;
      const { conference, division } = teamAlignment(team, id);
      found[conference].add(division);
    }
  }
  return CONFERENCES.map((conference) => ({
    conference,
    divisions: DIVISIONS.filter((d) => found[conference].has(d)),
  }));
}

/** Whether any of these teams passes the filter, with the conferences and divisions of that season. */
export function matchesTeamFilter(filter: string, teamIds: (string | null | undefined)[], season: SeasonId): boolean {
  if (filter === 'ALL') return true;
  if (!isRegionFilter(filter)) return teamIds.includes(filter);
  const name = regionName(filter);
  return teamIds.some((id) => {
    const team = id ? TEAM_MAP[id] : undefined;
    if (!team) return false;
    const { conference, division } = teamAlignment(team, season);
    return (filter.startsWith('conf:') ? conference : division) === name;
  });
}
