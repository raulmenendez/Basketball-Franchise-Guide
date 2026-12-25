import { useMemo } from 'react';
import { ERA, TEAMS } from '../data/era';
import { useMyTeam } from '../myTeam';
import { SeasonId } from '../types/nba';
import { useGameDaySaved } from './gameDay';
import { inPostseason, myBracket, mySeeds, PlayIn, playoffRun, Series, usePlayoffs, withSeriesScore } from './playoffs';
import { isTeamActiveInSeason, teamAlignment } from './rosterEngine';
import { useStandings } from './standings';

/**
 * Your team's playoffs on the day your save is on (`run` is null outside them, or without a team or
 * a day), with the bracket and how to note a series or a play-in game.
 */
export function usePlayoffRun(season: SeasonId, day: string | null) {
  const { teamId: myTeam } = useMyTeam();
  const { games } = useGameDaySaved(ERA.id, myTeam ?? '').saved;
  const rows = useStandings(ERA.id, season)?.rows;
  const { saved, save } = usePlayoffs(ERA.id, season);
  const teams = useMemo(() => TEAMS.filter((t) => isTeamActiveInSeason(t.id, season)).map((t) => ({ id: t.id, ...teamAlignment(t, season) })), [season]);
  const input = useMemo(() => ({ season, teams, rows, saved, games, myTeam }), [season, teams, rows, saved, games, myTeam]);
  const run = useMemo(
    () => (myTeam && day && inPostseason(games, season, day) ? playoffRun({ ...input, myTeam, day }) : null),
    [input, myTeam, day, games, season],
  );
  const bracket = useMemo(() => (run ? myBracket(input) : null), [run, input]);
  return {
    run,
    bracket,
    rows,
    /** The score of this series was typed, not worked out from your games. */
    typed: (s: Series) => Boolean(saved.series?.[s.key]),
    /** The seeds were set by hand: they do not follow the standings. */
    seedsByHand: Boolean(saved.seeds && !saved.auto),
    saveSeries: (s: Series, x: number, y: number) => save(withSeriesScore(saved, mySeeds(input), s, x, y)),
    savePlayIn: (key: keyof PlayIn, winner: string) => {
      if (!run) return;
      const playIn = { ...saved.playIn, [run.conf]: { ...saved.playIn?.[run.conf], [key]: winner } };
      save({ seeds: mySeeds(input), auto: saved.seeds ? saved.auto : true, playIn });
    },
  };
}
