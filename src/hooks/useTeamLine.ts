import { useMemo } from 'react';
import { ERA, TEAMS } from '../data/era';
import { Conference, SeasonId } from '../types/nba';
import { addDays, postseasonStart, seasonMilestones } from '../utils/agenda';
import { ownCalendar, OWN_CALENDAR_MARGIN, record, seasonGames, totalRecord, useGameDaySaved } from '../utils/gameDay';
import { isTeamActiveInSeason, teamAlignment } from '../utils/rosterEngine';
import { conferenceOrder, gamesBehind, useStandings, WL } from '../utils/standings';

export interface TeamLine {
  conference?: Conference;
  /** Missing until there is a game to count. */
  record?: WL;
  /** Place in the conference: only when the standings of your save have all its teams. */
  place?: number;
  /** Games behind the first of the conference. */
  behind?: number;
}

/** How your team is doing, for the header: the W-L of your standings or, without them, of the results you noted. */
export function useTeamLine(teamId: string | null, season: SeasonId): TeamLine {
  const rows = useStandings(ERA.id, season)?.rows;
  const { saved } = useGameDaySaved(ERA.id, teamId ?? '');
  return useMemo(() => {
    const team = TEAMS.find((x) => x.id === teamId);
    if (!team) return {};
    const { conference } = teamAlignment(team, season);
    const start = seasonMilestones(season).find((m) => m.key === 'season')!.date;
    // The same days as in Game Day: the regular season only.
    const games = seasonGames(saved.games, ownCalendar(ERA.id, season) ? addDays(start, -OWN_CALENDAR_MARGIN) : start, addDays(postseasonStart(season), -1));
    const wl = rows?.[team.id] ?? totalRecord(saved.records[season], record(games));
    if (wl.w + wl.l === 0) return { conference };
    const table = rows ? conferenceOrder(rows, season)[conference] : [];
    const teams = TEAMS.filter((x) => isTeamActiveInSeason(x.id, season) && teamAlignment(x, season).conference === conference);
    const at = table.findIndex((x) => x.id === team.id);
    if (at < 0 || table.length < teams.length) return { conference, record: wl };
    return { conference, record: wl, place: at + 1, behind: Math.max(0, gamesBehind(table[0].wl, wl)) };
  }, [teamId, season, rows, saved]);
}
