import { useMemo } from 'react';
import { ERA, HISTORICAL_TRADES } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import type { LeagueLedgerState, SeasonId, TeamRosterSnapshot } from '../types/nba';
import { type AdvisorData, ageIn, useAdvisorData } from '../utils/advisor';
import { postseasonStart } from '../utils/agenda';
import { YOUNG } from '../utils/board';
import { lineupFor, profileOf, startingFive, useInjuries, useLineups } from '../utils/gameDay';
import type { Voice } from '../utils/gameNews';
import { useGoals } from '../utils/goals';
import { resolvePlayer } from '../utils/rosterEngine';
import { teamsOf } from '../utils/seasonHistory';
import { type MyTrade, type SeasonView, seasonView } from '../utils/seasonView';
import { savedStandings, useStandings } from '../utils/standings';
import { useTeamLook } from '../teamLook';
import { useDateFmt, type useMatchup } from '../components/GameDay';

type Matchup = ReturnType<typeof useMatchup>;

/** Average OVR of the starting five of every team of your save. */
export function useTeamOvrs(m: Pick<Matchup, 'data' | 'rosters' | 'ovr' | 'season'>): Record<string, number> {
  const { injured } = useInjuries(ERA.id);
  const { lineups } = useLineups(ERA.id);
  const { data, rosters, ovr, season } = m;
  return useMemo(() => {
    const out: Record<string, number> = {};
    if (data)
      for (const { id } of teamsOf(season)) {
        const five = startingFive(rosters[id], data, ovr, injured, lineupFor(lineups, id, season));
        if (five.length) out[id] = five.reduce((n, p) => n + p.ovr, 0) / five.length;
      }
    return out;
  }, [data, rosters, ovr, season, injured, lineups]);
}

/** Place of your starting five in the league, when every team's is known. */
export function rosterPlace(ovrs: Record<string, number>, season: SeasonId, team: string): { roster: number; of: number } | undefined {
  const all = teamsOf(season);
  if (!all.every((x) => ovrs[x.id])) return undefined;
  return { roster: all.filter((x) => ovrs[x.id] > ovrs[team]).length + 1, of: all.length };
}

/** Young players of a roster; undefined until the ages are known. */
export const youngOn = (roster: TeamRosterSnapshot | undefined, data: AdvisorData | null, season: SeasonId): number | undefined =>
  roster && data ? roster.activePlayers.filter(({ player }) => { const age = ageIn(data, player.id, season); return age > 0 && age <= YOUNG; }).length : undefined;

/** The words the news of your team need. */
export function useVoice(season: SeasonId): Voice {
  const { t, lang } = usePrefs();
  const { getLook } = useTeamLook();
  const fmt = useDateFmt();
  return { t, lang, nameOf: (id) => getLook(id, season)?.name ?? id, date: (d) => fmt(d, { day: 'numeric', month: 'short' }) };
}

/** Your season, for the board and the stories that go on. */
export function useSeasonView(m: Matchup, state: LeagueLedgerState): SeasonView | null {
  const { season, myTeam, games, day, rosters, data, ovr } = m;
  const voice = useVoice(season);
  const now = useStandings(ERA.id, season);
  const goal = useGoals(ERA.id)[season];
  const { data: ages } = useAdvisorData(ERA.id);
  const trades = useMemo(() => (myTeam && data ? tradesOf(state, season, myTeam, rosters, (id) => {
    const player = resolvePlayer(id, state.customPlayers);
    return player ? profileOf(player, data, ovr).ovr : 0;
  }) : []), [state, season, myTeam, rosters, data, ovr]);
  return useMemo(
    () => (myTeam ? seasonView({
      voice, era: ERA.id, season, me: myTeam, teams: teamsOf(season), day, read: savedStandings(ERA.id, season), now, goal, trades,
      games: games.filter(([d]) => d < postseasonStart(season)),
      young: youngOn(rosters[myTeam], ages, season),
    }) : null),
    // The words only change with the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [voice.lang, season, myTeam, games, day, now, goal, trades, rosters, ages],
  );
}

const MONTHS = ['jan|ene', 'feb', 'mar', 'apr|abr', 'may', 'jun', 'jul', 'aug|ago', 'sep', 'oct', 'nov', 'dec|dic'].map((x) => new RegExp(`\\b(?:${x})`, 'i'));
/** Day of a trade of your own, written by hand or by the app («Feb 20, 1992», «20 feb 1992»). */
export function writtenDay(text: string): string | undefined {
  const month = MONTHS.findIndex((x) => x.test(text)) + 1;
  const year = /\b(?:19|20)\d\d\b/.exec(text)?.[0];
  const day = /\b\d{1,2}\b/.exec(text)?.[0];
  return month && year && day ? `${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}` : undefined;
}

/** The trades your team made that season, real or your own, with a day to place them. */
function tradesOf(state: LeagueLedgerState, season: SeasonId, me: string, rosters: Record<string, TeamRosterSnapshot>, ovrOf: (id: string) => number): MyTrade[] {
  const all = [
    ...HISTORICAL_TRADES.filter((x) => x.season === season && state.decisions[x.id] === 'executed').map((x) => ({ ...x, day: x.date.slice(0, 10) as string | undefined })),
    ...state.customTrades.filter((x) => x.season === season).map((x) => ({ ...x, day: writtenDay(x.displayDate) })),
  ];
  return all.flatMap((x): MyTrade[] => {
    if (!x.day || !x.teamsInvolved.includes(me)) return [];
    const to = (id: string) => x.legs.find((l) => l.playersIn.includes(id))!.receivingTeamId;
    const inIds = x.legs.filter((l) => l.receivingTeamId === me).flatMap((l) => l.playersIn);
    // With three teams or more, only the ones your roster says that left in this trade.
    const outIds = x.teamsInvolved.length === 2
      ? x.legs.filter((l) => l.receivingTeamId !== me).flatMap((l) => l.playersIn)
      : (rosters[me]?.departedPlayers ?? []).filter((d) => d.tradeTitle === x.title).map((d) => d.player.id).filter((id) => x.legs.some((l) => l.playersIn.includes(id)));
    const player = (id: string) => ({ name: resolvePlayer(id, state.customPlayers)?.name ?? id, ovr: ovrOf(id), there: (rosters[to(id)]?.activePlayers ?? []).some((e) => e.player.id === id) });
    const top = [...outIds].sort((a, b) => ovrOf(b) - ovrOf(a))[0];
    const from = (rosters[me]?.activePlayers ?? []).find((e) => inIds.includes(e.player.id) && e.acquiredFromTeamId && e.acquiredFromTeamId !== me)?.acquiredFromTeamId;
    const partner = top ? to(top) : (from ?? x.teamsInvolved.find((id) => id !== me));
    return partner ? [{ id: x.id, day: x.day, partner, gone: outIds.map(player), came: inIds.map(player) }] : [];
  });
}
