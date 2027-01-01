import { useMemo } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import type { SeasonId } from '../types/nba';
import { postseasonEnd } from '../utils/agenda';
import type { RealGame } from '../utils/gameDay';
import type { Voice } from '../utils/gameNews';
import { MIN_GAMES, playoffPage } from '../utils/leagueStory';
import { useRealBracket } from '../utils/playoffs';
import { type LeagueTeam, tracks } from '../utils/progress';
import { realFrontPage, realReadings } from '../utils/realStory';
import type { WL } from '../utils/standings';
import { useDateFmt } from './GameDay';
import { Lead, Note, Progression, Races, StoryRow, Strongest } from './LeagueStories';
import { RosterBox, RosterHead } from './RosterArt';

/** Points of the chart of places: with one for every week, a whole season does not fit on a phone. */
const POINTS = 8;

/** The front page of the real league, up to the day your save is on. */
export function RealStories({ season, teams, schedule, day, agendaDay, myTeam, mine, onPower }: {
  season: SeasonId;
  teams: LeagueTeam[];
  schedule: Record<string, RealGame[]>;
  /** Last day with results that counts. */
  day: string;
  agendaDay: string | null;
  myTeam: string | null;
  /** Standings of your save. */
  mine?: Record<string, WL>;
  onPower: () => void;
}) {
  const { t, lang } = usePrefs();
  const { getLook } = useTeamLook();
  const fmt = useDateFmt();
  const bracket = useRealBracket(season);
  const voice: Voice = { t, lang, nameOf: (id) => getLook(id, season)?.name ?? id, date: (d) => fmt(d, { day: 'numeric', month: 'short' }) };
  const saved = useMemo(() => realReadings(schedule, teams, day), [schedule, teams, day]);
  const page = useMemo(
    () => realFrontPage({ ...voice, season, teams, schedule, day, myTeam, mine }, saved),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, getLook, season, teams, schedule, day, myTeam, mine, saved],
  );
  const moved = useMemo(() => {
    const before = saved.before ?? [];
    const step = Math.ceil(before.length / (POINTS - 1)) || 1;
    const some = { ...saved, before: before.filter((_, i) => (before.length - i) % step === 0) };
    const own = teams.find((x) => x.id === myTeam)?.conference;
    return tracks(some, teams, season).sort((a, b) => Number(b.conference === own) - Number(a.conference === own));
  }, [saved, teams, season, myTeam]);
  const over = useMemo(() => Object.values(schedule).every((l) => l.every((g) => g[0] <= day && g[3] !== undefined)), [schedule, day]);
  // The real title is told once your save is past the Finals, not to give it away before.
  const title = over && agendaDay && agendaDay > postseasonEnd(season) && bracket?.final.winner
    ? playoffPage({ ...voice, era: ERA.id, season, day: agendaDay, myTeam: '', games: [], standings: {}, ranked: () => false }, bracket, null, saved.rows)?.lead
    : undefined;

  const { lead, mine: own, more, power, races, since, young } = page;
  return (
    <div className="stories @container space-y-3">
      {title && <Lead story={title} season={season} label={t('The playoffs')} />}
      {lead && <Lead story={lead} season={season} label={t(over ? 'How the regular season ended' : 'The story of the week')} />}
      {!lead && !title && <Note>{t('The real season has no stories yet: they start with the first results.')}{''}</Note>}
      {own && <><RosterHead title={t('Your team in real life')} /><RosterBox><ul><StoryRow story={own} season={season} /></ul></RosterBox></>}
      {more.length > 0 && <><RosterHead title={t('More stories')} /><RosterBox><ul>{more.map((s) => <StoryRow key={s.team} story={s} season={season} />)}</ul></RosterBox></>}
      <Strongest rows={power} season={season} onPower={onPower} />
      <Races races={races} season={season} />
      {moved.length > 0 && <Progression tracks={moved} season={season} myTeam={myTeam} voice={voice} hint={t('Place in the conference as the season went on. Tap a team to follow it.')} />}
      <Note>
        {young && t('The stories of the whole league start once every team has played {n} games.', { n: MIN_GAMES })}
        {since && t('The arrows compare with those of {date}.', { date: voice.date(since) })}
      </Note>
    </div>
  );
}
