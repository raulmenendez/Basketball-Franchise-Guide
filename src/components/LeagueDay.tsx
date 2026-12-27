import { type ReactNode, useMemo } from 'react';
import '../teamHero.css';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import type { LeagueLedgerState } from '../types/nba';
import { agendaDateOf, postseasonStart } from '../utils/agenda';
import { ownCalendar, useGameDaySaved, useRealSchedule } from '../utils/gameDay';
import { fixturesOn } from '../utils/realLeague';
import { useStandings } from '../utils/standings';
import { TeamCrest } from './TeamCrest';

/**
 * The games of the other teams on a day of your save, with their W-L. Only while your save follows the real
 * schedule: your game that day, or the last one before it, is also a real one.
 */
export function LeagueDay({ state, day, whenEmpty = null, note = false }: {
  state: LeagueLedgerState;
  day: string;
  /** Shown when nobody else plays, or it is not known. */
  whenEmpty?: ReactNode;
  /** Says why these games have no score. */
  note?: boolean;
}) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const { teamId: myTeam } = useMyTeam();
  const season = state.activeSeason;
  const schedule = useRealSchedule(ERA.id, season);
  const { games } = useGameDaySaved(ERA.id, myTeam ?? '').saved;
  const records = useStandings(ERA.id, season)?.rows;
  const fixtures = useMemo(() => {
    if (!schedule || ownCalendar(ERA.id, season) || day >= postseasonStart(season)) return [];
    const all = fixturesOn(schedule, day, true);
    if (!myTeam) return all;
    const real = schedule[myTeam] ?? [];
    const isReal = (d: string) => real.some((g) => g[0] === d && g[1] === games[d]?.rival);
    const last = games[day] ? day : Object.keys(games).filter((d) => d < day && d >= (real[0]?.[0] ?? '')).sort().pop();
    if (last && !isReal(last)) return [];
    // A real game of yours that day that your save does not have: it goes its own way.
    if (!games[day] && real.some((g) => g[0] === day)) return [];
    return all.filter((g) => g.away !== myTeam && g.home !== myTeam);
  }, [schedule, day, season, myTeam, games]);
  if (!fixtures.length) return whenEmpty;
  return (
    <section className="ld" aria-label={t('The league that day')}>
      <div className="ld-head">
        <h2>{t(day === agendaDateOf(state, season) ? 'The league today' : 'The league that day')}</h2>
        <small>{t(fixtures.length === 1 ? '1 game' : '{n} games', { n: fixtures.length })}</small>
      </div>
      <ul>
        {fixtures.map((g) => (
          <li key={g.away + g.home}>
            {[g.away, g.home].map((id) => (
              <span key={id}>
                <TeamCrest teamId={id} size="sm" season={season} />
                <b>{getLook(id, season)?.name ?? id}</b>
                {records?.[id] && <small>{records[id].w}-{records[id].l}</small>}
              </span>
            ))}
          </li>
        ))}
      </ul>
      {note && <p className="ld-note">{t('Of the other teams your save only gives the W-L, so their games have no score.')}</p>}
    </section>
  );
}
