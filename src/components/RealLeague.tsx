import { ArrowDown, ArrowUp, BellRing } from 'lucide-react';
import { ReactNode, useMemo, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import type { Game, RealGame } from '../utils/gameDay';
import { Fixture, fixturesOn, gameDays, RealResult, RealTeamLine, realPower, realTable, resultsOn } from '../utils/realLeague';
import type { Spot } from '../utils/playoffs';
import { gamesBehind, sortStandings, WL } from '../utils/standings';
import { PowerFoldButton, usePowerFold } from './PowerFold';
import { useCutLine, useSpotRow } from './SpotMark';
import { ResultTile, ResultsDay, ResultsGrid, ResultsWeek } from './ResultsArt';
import TableArt, { TableDiff, type TableTeam } from './TableArt';
import { TeamCrest } from './TeamCrest';

/**
 * Clasificación → NBA real: the real standings, the app's power ranking and the real results of
 * each day, next to your league. Data: Wikipedia game logs (CC BY-SA 4.0).
 */

function TeamName({ id, season, full = true }: { id: string; season: SeasonId; full?: boolean }) {
  const { getLook } = useTeamLook();
  const look = getLook(id, season);
  if (!look) return <>{id}</>;
  return (
    <>
      <span className={full ? 'sm:hidden' : ''}>{look.name}</span>
      {full && (
        <span className="hidden sm:inline">
          {look.city} {look.name}
        </span>
      )}
    </>
  );
}

export function useDayLabel() {
  const { lang } = usePrefs();
  return (day: string, weekday = false) =>
    new Date(`${day}T12:00:00`).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
      ...(weekday ? { weekday: 'short' } : {}),
      day: 'numeric',
      month: 'short',
    });
}

/** How the tables paint a team that season. */
export function useTableTeam(season: SeasonId) {
  const { getLook } = useTeamLook();
  return (id: string): TableTeam => {
    const look = getLook(id, season);
    return { id, abbr: look?.abbr ?? id, name: look?.name ?? id, logo: look?.logo ?? undefined, color: look?.primary, color2: look?.secondary };
  };
}

/** «▲2» green / «▼1» red: places moved since your last look. */
export function MoveTag({ move }: { move: number }) {
  const { t } = usePrefs();
  const up = move > 0;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <span
      className={`shrink-0 inline-flex items-center text-[11px] font-bold tabular-nums ${
        up ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
      }`}
      title={t(up ? 'Up {n} since your last look' : 'Down {n} since your last look', { n: Math.abs(move) })}
    >
      <Icon className="w-3 h-3" strokeWidth={3} aria-hidden />
      {Math.abs(move)}
      <span className="sr-only"> {t(up ? 'Up {n} since your last look' : 'Down {n} since your last look', { n: Math.abs(move) })}</span>
    </span>
  );
}

/**
 * Teams that moved in their real conference since your last look at Clasificación, above the real
 * table. Shown on this visit only; the new results are counted on the «Real NBA» button and tab.
 */
export function RealNewsStrip({ moves, season, myTeam }: { moves: Record<string, number>; season: SeasonId; myTeam: string | null }) {
  const { t } = usePrefs();
  const moved = Object.entries(moves).sort(
    ([a, x], [b, y]) => Number(b === myTeam) - Number(a === myTeam) || Math.abs(y) - Math.abs(x) || y - x,
  );
  if (!moved.length) return null;
  const shown = moved.slice(0, 6);
  return (
    <section className="mb-3 rounded-2xl border border-sky-200 bg-white dark:border-sky-500/30 px-3 py-2.5">
      <div className="flex items-start gap-2">
        <BellRing className="w-4 h-4 mt-0.5 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold text-slate-900">{t('Real NBA since your last look')}</p>
          <p className="text-[12.5px] text-slate-600">
            {moved.length === 1 ? t('1 team changes place') : t('{n} teams change place', { n: moved.length })}
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {shown.map(([id, move]) => (
              <li
                key={id}
                className={`crest-fit inline-flex items-center gap-1 h-7 pl-1 pr-2 rounded-full border text-[12px] ${
                  id === myTeam ? 'border-amber-300 bg-amber-50 dark:bg-amber-500/10 font-bold' : 'border-slate-200 bg-white'
                }`}
              >
                <TeamCrest teamId={id} size="sm" season={season} />
                <span className="text-slate-800">
                  <TeamName id={id} season={season} full={false} />
                </span>
                <MoveTag move={move} />
              </li>
            ))}
            {moved.length > shown.length && (
              <li className="inline-flex items-center h-7 px-1 text-[12px] text-slate-500">+{moved.length - shown.length}</li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}

const DAY_MS = 86400000;
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
/** Monday of that day's week. */
const mondayOf = (day: string) => addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));

/**
 * The whole week of the day shown, Monday to Sunday, with arrows to the weeks before and after. Days
 * with no games cannot be picked and days still to play are lighter. Shared by your save and the real NBA.
 */
function WeekStrip({
  days,
  day,
  onPick,
  isPlayed,
  count,
}: {
  /** Days with games, oldest first. */
  days: string[];
  day: string;
  onPick: (day: string) => void;
  isPlayed: (day: string) => boolean;
  /** How many games a day has. */
  count: (day: string) => number;
}) {
  const { t, lang } = usePrefs();
  const label = useDayLabel();
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const format = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, opts);
  const monday = mondayOf(day);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  // The next week with games (it may skip one, as in the All-Star break), on the day nearest to the same weekday.
  const target = (step: 1 | -1) => {
    const near = step > 0 ? days.find((d) => d > week[6]) : [...days].reverse().find((d) => d < monday);
    if (!near) return undefined;
    const start = mondayOf(near);
    const weekday = week.indexOf(day);
    const distance = (d: string) => Math.abs((Date.parse(d) - Date.parse(start)) / DAY_MS - weekday);
    return days.filter((d) => mondayOf(d) === start).sort((x, y) => distance(x) - distance(y))[0];
  };
  return (
    <ResultsWeek
      month={`${format(day, { month: 'long' })} ${day.slice(0, 4)}`}
      day={day}
      onPick={onPick}
      prev={target(-1)}
      next={target(1)}
      labels={{ prev: t('Previous week'), next: t('Next week') }}
      days={week.map((d) => {
        const n = count(d);
        return { id: d, letter: format(d, { weekday: 'narrow' }), number: Number(d.slice(8)), label: label(d, true), note: n ? t(n === 1 ? '1 gm' : '{n} gms', { n }) : undefined, off: !days.includes(d), todo: !isPlayed(d) };
      })}
    />
  );
}

/** Real standings of a conference or division, with your league's W-L next to them. */
export function RealStandingsTable({
  title,
  lines,
  season,
  myTeam,
  mineRows,
  cuts,
  moves,
  spots,
}: {
  title?: string;
  lines: RealTeamLine[];
  season: SeasonId;
  myTeam: string | null;
  mineRows?: Record<string, WL>;
  cuts?: { direct: number; playIn?: number };
  /** Places up (+) or down (−) since your last look, by team. */
  moves?: Record<string, number>;
  /** Playoff spot of each team if the season ended now. */
  spots: Record<string, Spot>;
}) {
  const { t } = usePrefs();
  const rows = sortStandings(lines);
  const leader = rows[0]?.wl;
  const showMine = Boolean(mineRows && Object.keys(mineRows).length);
  const team = useTableTeam(season);
  const spotRow = useSpotRow(spots);
  const cutLine = useCutLine(cuts);
  return (
    <TableArt
      title={title}
      teamHead={t('Team')}
      me={myTeam}
      cols={[
        { head: t('GB'), wide: true },
        { head: t('L10'), title: t('Last 10 games'), roomy: showMine },
        { head: t('Streak'), wide: true },
        ...(showMine ? [{ head: t('Your league') }] : []),
        { head: t('W-L') },
      ]}
      rows={rows.map((r, i) => {
        const gb = gbText(leader, r.wl);
        const my = mineRows?.[r.id];
        const spot = spotRow(r.id);
        const move = moves?.[r.id];
        return {
          ...spot,
          team: team(r.id),
          place: i + 1,
          sub: `${t('GB')} ${gb}`,
          extra: (spot.extra || move) && (
            <>
              {spot.extra}
              {move ? <MoveTag move={move} /> : null}
            </>
          ),
          cut: cutLine(i, rows.length, r.wl),
          cells: [gb, `${r.last10.w}-${r.last10.l}`, streakLabel(r.streak, t), ...(showMine ? [my ? `${my.w}-${my.l}` : '–'] : []), `${r.wl.w}-${r.wl.l}`],
        };
      })}
    />
  );
}

/** Games behind the leader. */
export const gbText = (leader: WL, wl: WL) => gamesBehind(leader, wl).toFixed(1).replace(/^0\.0$/, '–');

/** "W3" → "G3" in Spanish (ganados / perdidos). */
export function streakLabel(streak: string, t: (s: string) => string) {
  if (!streak) return '–';
  return `${t(streak[0] === 'W' ? 'W' : 'L')}${streak.slice(1)}`;
}

export const OTHER_PLACE = 'Places better (+) or worse (−) in your league than in the real power ranking';

/** Power ranking of the real league, with each team's place in your league. */
export function RealPowerPanel({
  table,
  season,
  myTeam,
  places,
}: {
  table: RealTeamLine[];
  season: SeasonId;
  myTeam: string | null;
  /** Each team's place in your save's power ranking. */
  places: Record<string, number>;
}) {
  const { t } = usePrefs();
  const ranked = useMemo(() => realPower(table), [table]);
  const showMine = Object.keys(places).length > 0;
  const team = useTableTeam(season);
  const fold = usePowerFold(ranked.map((r) => r.id), myTeam);
  return (
    <>
      <TableArt
        teamHead={t('Team')}
        me={myTeam}
        foot={<PowerFoldButton {...fold} />}
        cols={[
          { head: t('W-L'), wide: true },
          { head: t('L10'), wide: true },
          ...(showMine ? [{ head: t('Your league') }, { head: '±', title: t(OTHER_PLACE) }] : []),
          { head: t('Pt. diff.'), title: t('Points of difference per game') },
        ]}
        rows={ranked.flatMap((r, i) => {
          if (!fold.shows(r.id, i)) return [];
          const my = places[r.id];
          const wl = `${r.wl.w}-${r.wl.l}`;
          return {
            team: team(r.id),
            place: i + 1,
            sub: wl,
            cells: [
              wl,
              `${r.last10.w}-${r.last10.l}`,
              ...(showMine ? [my ? `${my}.º` : '–', my ? <TableDiff d={i + 1 - my} /> : ''] : []),
              `${r.net > 0 ? '+' : r.net < 0 ? '−' : ''}${Math.abs(r.net).toFixed(1)}`,
            ],
          };
        })}
      />
      <p className="mt-2 px-0.5 text-[12px] leading-snug text-slate-500">
        {t('The app’s own ranking: points of difference per game plus the form of the last 10 games.')}{' '}
        {showMine
          ? t('«Your league»: place in the power ranking of your save.')
          : t('Read a photo of your standings to see your league’s place next to each team.')}
      </p>
    </>
  );
}

/** Real games of a day: the results, or the games still to play further on. */
export function RealResultsPanel({
  schedule,
  season,
  myTeam,
  initialDay,
  myGames,
  records,
  startDay,
  onOpen,
}: {
  schedule: Record<string, RealGame[]>;
  season: SeasonId;
  myTeam: string | null;
  /** Day shown first: the last one with results on or before your Agenda day. */
  initialDay: string | null;
  /** Your noted games (Game Day), to show your result of the same game. */
  myGames?: Record<string, Game>;
  /** Real W-L of each team, for the games still to play. */
  records?: Record<string, WL>;
  /** Day to come back to after looking at one of its games. */
  startDay?: string;
  onOpen: (game: RealResult) => void;
}) {
  const { t } = usePrefs();
  const label = useDayLabel();
  const team = useTableTeam(season);
  const days = useMemo(() => gameDays(schedule), [schedule]);
  const playedDays = useMemo(() => new Set(Object.values(schedule).flatMap((l) => l.filter((g) => g[3] !== undefined).map((g) => g[0]))), [schedule]);
  const [picked, setDay] = useState<string | null>(startDay ?? initialDay);
  const [base, setBase] = useState(initialDay);
  if (base !== initialDay) {
    setBase(initialDay);
    setDay(initialDay);
  }
  const day = picked ?? days[0];
  // W-L of each team after that day's games.
  const dayRecords = useMemo(() => (day ? Object.fromEntries(realTable(schedule, day).map((l) => [l.id, l.wl])) : {}), [schedule, day]);
  if (!day) return <p className="text-[13px] text-slate-500 px-1 py-2">{t('No real games played yet.')}</p>;
  const mineFirst = <T extends Fixture>(list: T[]) => [...list].sort((a, b) => Number(isMine(b, myTeam)) - Number(isMine(a, myTeam)));
  const results = mineFirst(resultsOn(schedule, day));
  const fixtures = mineFirst(fixturesOn(schedule, day));
  return (
    <>
      <WeekStrip days={days} day={day} onPick={setDay} isPlayed={(d) => playedDays.has(d)} count={(d) => resultsOn(schedule, d).length + fixturesOn(schedule, d).length} />
      <ResultsDay
        title={label(day, true)}
        note={`${t(results.length + fixtures.length === 1 ? '1 game' : '{n} games', { n: results.length + fixtures.length })}${results.length ? '' : ` · ${t('to be played')}`}`}
        back={initialDay && day !== initialDay ? { label: t('Latest results'), go: () => setDay(initialDay) } : undefined}
      />
      <ResultsGrid>
        {results.map((g) => (
          <ResultCard key={g.away + g.home} game={g} season={season} myTeam={myTeam} records={dayRecords} mine={myGames?.[g.day]} onOpen={() => onOpen(g)} />
        ))}
        {fixtures.map((g) => (
          <ResultTile key={g.away + g.home} me={myTeam} away={{ team: team(g.away), record: wlText(records?.[g.away]) }} home={{ team: team(g.home), record: wlText(records?.[g.home]) }} />
        ))}
      </ResultsGrid>
    </>
  );
}

export const wlText = (wl?: WL) => (wl ? `${wl.w}-${wl.l}` : undefined);
const isMine = (g: Fixture, team: string | null) => Boolean(team && (g.away === team || g.home === team));

/**
 * Google's Videos tab (udm=7) searching for the game's highlights, worded like the league channel's titles
 * («Magic at Hawks full game highlights December 19, 2026»). Only a link: nothing is embedded.
 */
export function highlightsUrl(away: string, home: string, day: string) {
  const date = new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const q = `${away} at ${home} full game highlights ${date}`;
  return `https://www.google.com/search?udm=7&q=${encodeURIComponent(q)}`;
}

/** A web search for the full box score, which Wikipedia does not have. Only a link: nothing is embedded. */
export function boxScoreUrl(away: string, home: string, day: string) {
  const date = new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return `https://www.google.com/search?q=${encodeURIComponent(`${away} at ${home} box score ${date}`)}`;
}

function ResultCard({ game, season, myTeam, records, mine, onOpen }: { game: RealResult; season: SeasonId; myTeam: string | null; records: Record<string, WL>; mine?: Game; onOpen: () => void }) {
  const { t } = usePrefs();
  const yours = isMine(game, myTeam);
  const team = useTableTeam(season);
  // Your result of this same game, when you noted it for that day.
  const rival = yours ? (game.away === myTeam ? game.home : game.away) : null;
  const noted = yours && mine && mine.rival === rival && mine.result ? mine : null;
  const realWon = yours ? (game.away === myTeam ? game.awayPts > game.homePts : game.homePts > game.awayPts) : false;
  const same = !!noted && (noted.result === 'W') === realWon;
  const result = noted && `${t(noted.result === 'W' ? 'Won' : 'Lost')}${noted.score ? ` ${noted.score[0]}-${noted.score[1]}` : ''}`;
  return (
    <ResultTile
      me={myTeam}
      status={t('Final')}
      away={{ team: team(game.away), record: wlText(records[game.away]), score: game.awayPts }}
      home={{ team: team(game.home), record: wlText(records[game.home]), score: game.homePts }}
      note={result ? { same, text: `${t('In your league: {result}', { result })} · ${t(same ? 'same as real life' : 'different from real life')}` } : undefined}
      video={{ href: highlightsUrl(team(game.away).name, team(game.home).name, game.day), label: t('Highlights'), hint: t('opens a Google video search') }}
      open={{ go: onOpen, label: t('See game') }}
    />
  );
}
