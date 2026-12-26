import { ArrowDown, ArrowUp, BellRing, ChevronLeft, ChevronRight, Play, PlayCircle, Star } from 'lucide-react';
import { ReactNode, useMemo, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import type { BestOfNight, Game, RealGame } from '../utils/gameDay';
import { Fixture, fixturesOn, gameDays, RealResult, RealTeamLine, realPower, realTable, resultsOn } from '../utils/realLeague';
import { surname } from '../utils/realGame';
import type { Spot } from '../utils/playoffs';
import { gamesBehind, sortStandings, WL } from '../utils/standings';
import { PowerFoldButton, usePowerFold } from './PowerFold';
import { DivisionTag, SpotPlace } from './SpotMark';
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

const th = 'py-1.5 px-1 text-right font-semibold';

function Place({ place }: { place: number }) {
  return <td className="py-1.5 text-center text-slate-500 font-medium">{place}</td>;
}

function TeamCell({ id, season, mine, full, move, spot }: { id: string; season: SeasonId; mine: boolean; full?: boolean; move?: number; spot?: Spot }) {
  return (
    <td className="py-1.5 pl-2">
      <span className="flex items-center gap-2 min-w-0">
        <TeamCrest teamId={id} size="sm" season={season} />
        <span className={`truncate ${mine ? 'text-slate-900' : 'text-slate-800'}`}>
          <TeamName id={id} season={season} full={full} />
        </span>
        <DivisionTag spot={spot} />
        {move ? <MoveTag move={move} /> : null}
      </span>
    </td>
  );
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
export function WeekStrip({
  days,
  day,
  onPick,
  isPlayed,
}: {
  /** Days with games, oldest first. */
  days: string[];
  day: string;
  onPick: (day: string) => void;
  isPlayed: (day: string) => boolean;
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
  const arrow = (step: 1 | -1) => {
    const Icon = step < 0 ? ChevronLeft : ChevronRight;
    const to = target(step);
    return (
      <button
        type="button"
        disabled={!to}
        onClick={() => to && onPick(to)}
        aria-label={t(step < 0 ? 'Previous week' : 'Next week')}
        className="w-11 h-10 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-30 disabled:cursor-default"
      >
        <Icon className="w-5 h-5" />
      </button>
    );
  };
  return (
    <div className="mb-3">
      <div className="flex items-center justify-center gap-1">
        {arrow(-1)}
        <span className="min-w-36 text-center text-[14px] font-semibold text-slate-900">
          {format(day, { month: 'long' })} {day.slice(0, 4)}
        </span>
        {arrow(1)}
      </div>
      <div className="grid grid-cols-7">
        {week.map((d) => {
          const on = d === day;
          const has = days.includes(d);
          return (
            <button
              key={d}
              type="button"
              disabled={!has}
              aria-pressed={on}
              aria-label={label(d, true)}
              onClick={() => onPick(d)}
              className="group min-w-0 flex flex-col items-center gap-0.5 pb-0.5 cursor-pointer disabled:cursor-default"
            >
              <span className="text-[11px] uppercase text-slate-500">{format(d, { weekday: 'narrow' })}</span>
              <span
                className={`w-9 h-9 rounded-full inline-flex items-center justify-center text-[15px] tabular-nums ${
                  on
                    ? 'bg-slate-900 text-white font-bold'
                    : !has
                      ? 'text-slate-300 dark:text-slate-400/50'
                      : isPlayed(d)
                        ? 'font-semibold text-slate-900 group-hover:bg-slate-100'
                        : 'text-slate-500 group-hover:bg-slate-100'
                }`}
              >
                {Number(d.slice(8))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * A game with both teams side by side and their W-L. Your save's own game adds the score around the
 * «@» (away and home) and a line below.
 */
export function FixtureCard({
  game,
  season,
  myTeam,
  records,
  score,
  winner,
  children,
}: {
  game: Fixture;
  season: SeasonId;
  myTeam: string | null;
  records?: Record<string, WL>;
  score?: [away: string | number, home: string | number];
  winner?: string;
  children?: ReactNode;
}) {
  const yours = game.away === myTeam || game.home === myTeam;
  const weight = (id: string) => (!winner ? '' : winner === id ? 'text-slate-900 font-bold' : 'text-slate-500 font-normal');
  // Phones under 360 px have no room for the score in the middle: it takes the place of the W-L.
  const side = (id: string, right: boolean) => (
    <span className={`flex items-center gap-1.5 min-w-0 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <TeamCrest teamId={id} size="sm" season={season} />
      <span className="min-w-0 leading-tight">
        <span className={`block truncate ${weight(id)}`}>
          <TeamName id={id} season={season} full={false} />
        </span>
        {score && <span className={`block min-[360px]:hidden text-[15px] tabular-nums ${weight(id)}`}>{score[right ? 1 : 0]}</span>}
        <span className={`${score ? 'hidden min-[360px]:block' : 'block'} text-[11px] font-normal text-slate-500 tabular-nums`}>{records?.[id] ? `${records[id].w}-${records[id].l}` : ''}</span>
      </span>
    </span>
  );
  const points = (id: string, pts: string | number) => <span className={`hidden min-[360px]:inline text-[15px] tabular-nums ${weight(id)}`}>{pts}</span>;
  return (
    <div
      className={`rounded-xl border px-2 py-1.5 text-[13px] ${
        yours ? 'border-amber-300 bg-amber-50/60 dark:bg-amber-500/10 font-semibold' : 'border-slate-200 bg-white text-slate-800'
      }`}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5">
        {side(game.away, false)}
        <span className="flex items-center gap-1">
          {score && points(game.away, score[0])}
          <span className="text-[12px] font-normal text-slate-400">@</span>
          {score && points(game.home, score[1])}
        </span>
        {side(game.home, true)}
      </div>
      {children}
    </div>
  );
}

const rowClass = (mine: boolean, line = 'border-t border-slate-100 dark:border-slate-200') =>
  `${line} ${mine ? 'bg-amber-50 dark:bg-amber-500/10 font-bold' : ''}`;

/** Real standings of a conference or division, with your league's W-L next to them. */
export function RealStandingsTable({
  lines,
  season,
  myTeam,
  mineRows,
  cuts,
  moves,
  spots,
}: {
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
  return (
    <table className="w-full text-[12px] min-[360px]:text-[13px] sm:text-sm tabular-nums">
      <thead>
        <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
          <th className="w-6 py-1.5 text-center font-semibold">#</th>
          <th className="py-1.5 pl-1 text-left font-semibold">{t('Team')}</th>
          <th className={th}>{t('W-L')}</th>
          <th className={`${th} hidden min-[400px]:table-cell`}>{t('GB')}</th>
          <th className={`${th} ${showMine ? 'max-[359px]:hidden' : ''}`} title={t('Last 10 games')}>
            {t('L10')}
          </th>
          <th className={`${th} hidden min-[400px]:table-cell`}>{t('Streak')}</th>
          {showMine && <th className={`${th} pr-0.5`}>{t('Your league')}</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const mine = r.id === myTeam;
          const gb = leader ? gamesBehind(leader, r.wl) : 0;
          const line =
            cuts && (i === cuts.direct || i === cuts.playIn)
              ? i === cuts.direct && cuts.playIn
                ? 'border-t-2 border-dashed border-t-amber-400'
                : 'border-t-2 border-t-slate-400'
              : undefined;
          const my = mineRows?.[r.id];
          return (
            <tr key={r.id} className={rowClass(mine, line)}>
              <SpotPlace place={i + 1} spot={spots[r.id]} />
              <TeamCell id={r.id} season={season} mine={mine} move={moves?.[r.id]} spot={spots[r.id]} />
              <td className="py-1.5 px-1 text-right text-slate-900 whitespace-nowrap">
                {r.wl.w}-{r.wl.l}
              </td>
              <td className="py-1.5 px-1 text-right text-slate-600 hidden min-[400px]:table-cell">{gb ? gb.toFixed(1) : '–'}</td>
              <td className={`py-1.5 px-1 text-right text-slate-600 whitespace-nowrap ${showMine ? 'max-[359px]:hidden' : ''}`}>
                {r.last10.w}-{r.last10.l}
              </td>
              <td className="py-1.5 px-1 text-right text-slate-600 hidden min-[400px]:table-cell">{streakLabel(r.streak, t)}</td>
              {showMine && (
                <td className="py-1.5 pl-1 pr-0.5 text-right text-slate-500 font-normal whitespace-nowrap">
                  {my ? `${my.w}-${my.l}` : '–'}
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** "W3" → "G3" in Spanish (ganados / perdidos). */
export function streakLabel(streak: string, t: (s: string) => string) {
  if (!streak) return '–';
  return `${t(streak[0] === 'W' ? 'W' : 'L')}${streak.slice(1)}`;
}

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
  const fold = usePowerFold(ranked.map((r) => r.id), myTeam);
  return (
    <>
      <table className="w-full text-[13px] sm:text-sm tabular-nums">
        <thead>
          <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
            <th className="w-6 py-1.5 text-center font-semibold">#</th>
            <th className="py-1.5 pl-1 text-left font-semibold">{t('Real')}</th>
            <th className={`${th} ${showMine ? 'max-[359px]:hidden' : ''}`}>{t('W-L')}</th>
            <th className={th} title={t('Points of difference per game')}>
              {t('Pt. diff.')}
            </th>
            <th className={`${th} hidden min-[440px]:table-cell`}>{t('L10')}</th>
            {showMine && (
              <>
                <th className={th}>{t('Your league')}</th>
                <th className={`${th} pr-0.5`}>±</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {ranked.map((r, i) => {
            if (!fold.shows(r.id, i)) return null;
            const mine = r.id === myTeam;
            const my = places[r.id];
            const d = my ? i + 1 - my : 0;
            return (
              <tr key={r.id} className={rowClass(mine)}>
                <Place place={i + 1} />
                <TeamCell id={r.id} season={season} mine={mine} />
                <td className={`py-1.5 px-1 text-right text-slate-600 whitespace-nowrap ${showMine ? 'max-[359px]:hidden' : ''}`}>
                  {r.wl.w}-{r.wl.l}
                </td>
                <td className="py-1.5 px-1 text-right text-slate-600 whitespace-nowrap">
                  {r.net > 0 ? '+' : r.net < 0 ? '−' : ''}
                  {Math.abs(r.net).toFixed(1)}
                </td>
                <td className="py-1.5 px-1 text-right text-slate-600 whitespace-nowrap hidden min-[440px]:table-cell">
                  {r.last10.w}-{r.last10.l}
                </td>
                {showMine && (
                  <>
                    <td className="py-1.5 px-1 text-right text-slate-900 whitespace-nowrap">{my ? `${my}.º` : '–'}</td>
                    <td
                      className={`py-1.5 pl-1 pr-0.5 text-right font-bold ${
                        !my ? '' : d > 0 ? 'text-emerald-700 dark:text-emerald-400' : d < 0 ? 'text-red-700 dark:text-red-400' : 'text-slate-400 font-normal'
                      }`}
                      title={t('Places better (+) or worse (−) in your league than in the real power ranking')}
                    >
                      {!my ? '' : d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '='}
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <PowerFoldButton {...fold} />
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
      <WeekStrip days={days} day={day} onPick={setDay} isPlayed={(d) => playedDays.has(d)} />
      <DayHeading
        title={label(day, true)}
        note={`${t(results.length + fixtures.length === 1 ? '1 game' : '{n} games', { n: results.length + fixtures.length })}${results.length ? '' : ` · ${t('to be played')}`}`}
        back={initialDay && day !== initialDay ? { label: t('Latest results'), go: () => setDay(initialDay) } : undefined}
      />
      <div className="grid gap-2 grid-cols-[minmax(0,1fr)] sm:grid-cols-2">
        {results.map((g) => (
          <ResultCard key={g.away + g.home} game={g} season={season} myTeam={myTeam} records={dayRecords} mine={myGames?.[g.day]} onOpen={() => onOpen(g)} />
        ))}
        {fixtures.map((g) => (
          <FixtureCard key={g.away + g.home} game={g} season={season} myTeam={myTeam} records={records} />
        ))}
      </div>
    </>
  );
}

/** The day shown, how many games it has and the way back to where you came in. */
export function DayHeading({ title, note, back }: { title: string; note: string; back?: { label: string; go: () => void } }) {
  return (
    <div className="flex items-end justify-between gap-2 mb-2 px-0.5">
      <div className="min-w-0">
        <div className="text-[14px] font-semibold text-slate-900 first-letter:uppercase">{title}</div>
        <div className="text-[12px] text-slate-500">{note}</div>
      </div>
      {back && (
        <button type="button" onClick={back.go} className="shrink-0 min-h-8 text-[12.5px] font-semibold text-slate-700 underline cursor-pointer">
          {back.label}
        </button>
      )}
    </div>
  );
}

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
  const { getLook } = useTeamLook();
  const teamName = (id: string) => getLook(id, season)?.name ?? id;
  const yours = isMine(game, myTeam);
  const awayWon = game.awayPts > game.homePts;
  const team = (id: string) => (
    <span className="min-w-0 flex flex-col items-center text-center leading-tight">
      <TeamCrest teamId={id} size="md" season={season} />
      <span className="mt-1 font-condensed text-[13.5px] min-[360px]:text-[15px] font-bold text-slate-900 whitespace-nowrap">
        <TeamName id={id} season={season} full={false} />
      </span>
      {records[id] && (
        <span className="text-[12px] text-slate-500 tabular-nums">
          {records[id].w}-{records[id].l}
        </span>
      )}
    </span>
  );
  const points = (pts: number, won: boolean) => (
    <span className={`font-condensed text-[28px] min-[360px]:text-[32px] leading-none font-bold tabular-nums ${won ? 'text-slate-900' : 'text-slate-500'}`}>{pts}</span>
  );
  // Your result of this same game, when you noted it for that day.
  const rival = yours ? (game.away === myTeam ? game.home : game.away) : null;
  const noted = yours && mine && mine.rival === rival && mine.result ? mine : null;
  const realWon = yours ? (game.away === myTeam ? game.awayPts > game.homePts : game.homePts > game.awayPts) : false;
  return (
    <div
      className={`relative rounded-xl border px-2 min-[360px]:px-3 pt-2.5 pb-1 text-[13.5px] hover:border-slate-400 ${
        yours ? 'border-amber-300 bg-amber-50/60 dark:bg-amber-500/10' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto_minmax(0,1fr)] items-center gap-1.5 min-[360px]:gap-2.5">
        {team(game.away)}
        {points(game.awayPts, awayWon)}
        {/* The arrow points at the winner. */}
        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-500">
          {awayWon && <Play className="w-2.5 h-2.5 rotate-180 fill-current text-slate-900" aria-hidden />}
          <span className="max-[359px]:sr-only">{t('Final')}</span>
          {!awayWon && <Play className="w-2.5 h-2.5 fill-current text-slate-900" aria-hidden />}
        </span>
        {points(game.homePts, !awayWon)}
        {team(game.home)}
      </div>
      {(game.awayBest || game.homeBest) && (
        <div className="mt-2 flex items-center justify-between gap-3" aria-label={t('Best players of the night')}>
          <BestPlayer best={game.awayBest} won={awayWon} />
          <BestPlayer best={game.homeBest} won={!awayWon} right />
        </div>
      )}
      <div className="mt-0.5 flex items-center justify-between gap-2">
        <a
          href={highlightsUrl(teamName(game.away), teamName(game.home), game.day)}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 inline-flex items-center gap-1 min-h-9 text-[12px] font-medium text-red-700 dark:text-red-400 hover:underline"
        >
          <PlayCircle className="w-3.5 h-3.5" aria-hidden />
          {t('Highlights')}
          <span className="sr-only"> ({t('opens a Google video search')})</span>
        </a>
        {/* The whole card opens the game; the video link stays on top. */}
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-0.5 min-h-9 text-[12.5px] font-semibold text-slate-700 cursor-pointer after:absolute after:inset-0 after:rounded-xl"
        >
          {t('See game')}
          <span className="sr-only">
            : {teamName(game.away)} - {teamName(game.home)}
          </span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden />
        </button>
      </div>
      {noted && (
        <div className={`mt-1 text-[12px] ${(noted.result === 'W') === realWon ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600'}`}>
          {t('In your league: {result}', {
            result: `${t(noted.result === 'W' ? 'Won' : 'Lost')}${noted.score ? ` ${noted.score[0]}-${noted.score[1]}` : ''}`,
          })}
          {(noted.result === 'W') === realWon ? ` · ${t('same as real life')}` : ` · ${t('different from real life')}`}
        </div>
      )}
    </div>
  );
}

/** A team's top scorer that night, under its side of the score: «★ Wembanyama 41». The winner's star is gold. */
function BestPlayer({ best, won, right }: { best?: BestOfNight; won: boolean; right?: boolean }) {
  const { t } = usePrefs();
  if (!best) return <span />;
  const [name, pts] = best;
  return (
    <span className={`min-w-0 flex items-center gap-1 text-[12.5px] text-slate-700 ${right ? 'flex-row-reverse' : ''}`}>
      <Star className={`w-3.5 h-3.5 shrink-0 ${won ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`} aria-hidden />
      <span className="truncate">{name.split(' / ').map(surname).join(' / ')}</span>
      <b className="shrink-0 font-semibold text-slate-900 tabular-nums" title={t('{pts} pts', { pts })}>
        {pts}
      </b>
    </span>
  );
}
