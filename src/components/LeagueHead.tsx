import { useMemo } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useLeagueLogo } from '../leagueLogo';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import type { LeagueLedgerState } from '../types/nba';
import { useRealSchedule } from '../utils/gameDay';
import { lastPlayedDay, realTable } from '../utils/realLeague';
import { sortStandings, useStandings } from '../utils/standings';
import LeagueHero, { type LeagueFact } from './LeagueHero';
import { useDayLabel } from './RealLeague';
import { seasonTeams } from './StandingsView';

/** Cover of your league or of the real NBA, with who leads each conference and your team; nothing without the logo of the league. */
export function LeagueHead({ state, world }: { state: LeagueLedgerState; world: 'mine' | 'real' }) {
  const { t } = usePrefs();
  const logo = useLeagueLogo();
  const season = state.activeSeason;
  const { teamId } = useMyTeam();
  const { getLook } = useTeamLook();
  const saved = useStandings(ERA.id, season);
  const schedule = useRealSchedule(ERA.id, season);
  const dayLabel = useDayLabel();
  const teams = useMemo(() => seasonTeams(season), [season]);
  const day = state.agendaDates?.[season] ?? null;
  const real = world === 'real';
  // The same day as the standings below: yours, or the last one with results when you are ahead of real life.
  const realDay = useMemo(() => (real && schedule ? ((day ? lastPlayedDay(schedule, day) : null) ?? lastPlayedDay(schedule)) : null), [real, schedule, day]);
  const rows = useMemo(
    () =>
      real
        ? schedule && realDay
          ? realTable(schedule, realDay).map((l) => ({ id: l.id, wl: l.wl }))
          : []
        : Object.entries(saved?.rows ?? {}).map(([id, wl]) => ({ id, wl })),
    [real, schedule, realDay, saved],
  );
  if (!logo) return null;

  const facts = (['East', 'West'] as const)
    .flatMap((conference) => {
      const table = sortStandings(rows.filter((r) => teams.some((x) => x.id === r.id && x.conference === conference)));
      if (!table.some((r) => r.wl.w + r.wl.l > 0)) return [];
      return table.flatMap((r, i): (LeagueFact & { mine: boolean })[] => {
        const mine = r.id === teamId;
        const look = getLook(r.id, season, real);
        if (!look || (i > 0 && !mine)) return [];
        const label = t(conference === 'East' ? '#{n} East' : '#{n} West', { n: i + 1 });
        return [{ id: r.id, label, value: `${r.wl.w}-${r.wl.l}`, logo: look.logo, abbr: look.abbr, color: look.primary, mine: mine && i > 0 }];
      });
    })
    // Yours goes last, unless it leads.
    .sort((a, b) => Number(a.mine) - Number(b.mine));

  return (
    <LeagueHero
      logo={logo}
      real={real}
      eyebrow={real ? t('{season} season', { season }) : `${t('Your save')} · ${season}`}
      title={t(real ? 'Real NBA' : 'Your league')}
      text={real ? (realDay ? t('Up to {date}', { date: dayLabel(realDay) }) : '') : day ? dayLabel(day) : ''}
      facts={facts}
    />
  );
}
