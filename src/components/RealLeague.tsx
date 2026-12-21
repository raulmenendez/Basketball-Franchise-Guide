import { ArrowDown, ArrowUp, BellRing, ChevronLeft, ChevronRight, PlayCircle, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import type { BestOfNight, Game, RealGame } from '../utils/gameDay';
import { myLeaguePlaces, RealResult, RealTeamLine, realPower, resultDays, resultsOn } from '../utils/realLeague';
import { gamesBehind, sortStandings, WL } from '../utils/standings';
import { addDays, upcomingWeek } from '../utils/realNews';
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

function TeamCell({ id, season, mine, full, move }: { id: string; season: SeasonId; mine: boolean; full?: boolean; move?: number }) {
  return (
    <td className="py-1.5 pl-1">
      <span className="flex items-center gap-2 min-w-0">
        <TeamCrest teamId={id} size="sm" season={season} />
        <span className={`truncate ${mine ? 'text-slate-900' : 'text-slate-800'}`}>
          <TeamName id={id} season={season} full={full} />
        </span>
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
 * What changed in the real NBA since your last look at Clasificación: new results and the teams
 * that moved in their conference. Shown on this visit only (the cup's counter clears on opening).
 */
export function RealNewsStrip({
  newGames,
  moves,
  season,
  myTeam,
  onOpenResults,
  onOpenStandings,
}: {
  newGames: number;
  moves: Record<string, number>;
  season: SeasonId;
  myTeam: string | null;
  onOpenResults: () => void;
  onOpenStandings: () => void;
}) {
  const { t } = usePrefs();
  const moved = Object.entries(moves).sort(
    ([a, x], [b, y]) => Number(b === myTeam) - Number(a === myTeam) || Math.abs(y) - Math.abs(x) || y - x,
  );
  if (!newGames && !moved.length) return null;
  const shown = moved.slice(0, 6);
  return (
    <section className="mb-3 rounded-2xl border border-sky-200 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-500/10 px-3 py-2.5">
      <div className="flex items-start gap-2">
        <BellRing className="w-4 h-4 mt-0.5 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold text-slate-900">{t('Real NBA since your last look')}</p>
          <p className="text-[12.5px] text-slate-600">
            {[
              newGames ? (newGames === 1 ? t('1 new result') : t('{n} new results', { n: newGames })) : null,
              moved.length ? (moved.length === 1 ? t('1 team changes place') : t('{n} teams change place', { n: moved.length })) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {shown.length > 0 && (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {shown.map(([id, move]) => (
                <li
                  key={id}
                  className={`inline-flex items-center gap-1 h-7 pl-1 pr-2 rounded-full border text-[12px] ${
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
          )}
          <div className="mt-1.5 flex gap-3 text-[12.5px] font-semibold">
            {newGames > 0 && (
              <button type="button" onClick={onOpenResults} className="text-sky-800 dark:text-sky-300 hover:underline cursor-pointer">
                {t('See results')}
              </button>
            )}
            {moved.length > 0 && (
              <button type="button" onClick={onOpenStandings} className="text-sky-800 dark:text-sky-300 hover:underline cursor-pointer">
                {t('See standings')}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Real games of the next 7 days, by day, your team's first; each team with its real W-L. */
export function RealWeekPanel({
  schedule,
  season,
  myTeam,
  from,
  table,
}: {
  schedule: Record<string, RealGame[]>;
  season: SeasonId;
  myTeam: string | null;
  from: string;
  table: RealTeamLine[] | null;
}) {
  const { t } = usePrefs();
  const label = useDayLabel();
  const games = useMemo(() => upcomingWeek(schedule, from), [schedule, from]);
  const wl = useMemo(() => Object.fromEntries((table ?? []).map((l) => [l.id, l.wl])), [table]);
  const days = [...new Set(games.map((g) => g.day))];
  const mine = myTeam ? games.filter((g) => g.away === myTeam || g.home === myTeam) : [];
  const record = (id: string) => (wl[id] ? `${wl[id].w}-${wl[id].l}` : '');
  const side = (id: string, right: boolean) => (
    <span className={`flex items-center gap-1.5 min-w-0 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <TeamCrest teamId={id} size="sm" season={season} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate">
          <TeamName id={id} season={season} full={false} />
        </span>
        <span className="block text-[11px] font-normal text-slate-400 tabular-nums">{record(id)}</span>
      </span>
    </span>
  );
  return (
    <>
      <div className="mb-2 px-0.5">
        <div className="text-[14px] font-semibold text-slate-900">
          {t('Next 7 days')} · <span className="first-letter:uppercase">{label(from)}</span> – {label(addDays(from, 6))}
        </div>
        <div className="text-[11.5px] text-slate-500">
          {t('{n} games', { n: games.length })}
          {myTeam && ` · ${mine.length === 1 ? t('1 of your team') : t('{n} of your team', { n: mine.length })}`}
        </div>
      </div>
      {!games.length && <p className="text-[13px] text-slate-500 px-1 py-2">{t('No real games in the next 7 days.')}</p>}
      <div className="space-y-3">
        {days.map((day) => {
          const list = games
            .filter((g) => g.day === day)
            .sort((a, b) => Number(b.away === myTeam || b.home === myTeam) - Number(a.away === myTeam || a.home === myTeam));
          return (
            <div key={day}>
              <h3 className="mb-1 px-0.5 text-[12px] font-semibold uppercase tracking-wider text-slate-500 first-letter:uppercase">
                {label(day, true)} · {t('{n} games', { n: list.length })}
              </h3>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {list.map((g) => {
                  const yours = g.away === myTeam || g.home === myTeam;
                  return (
                    <div
                      key={g.away + g.home}
                      className={`grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[13px] ${
                        yours ? 'border-amber-300 bg-amber-50/60 dark:bg-amber-500/10 font-semibold' : 'border-slate-200 bg-white text-slate-800'
                      }`}
                    >
                      {side(g.away, false)}
                      <span className="text-[12px] font-normal text-slate-400">@</span>
                      {side(g.home, true)}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </>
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
}: {
  lines: RealTeamLine[];
  season: SeasonId;
  myTeam: string | null;
  mineRows?: Record<string, WL>;
  cuts?: { direct: number; playIn?: number };
  /** Places up (+) or down (−) since your last look, by team. */
  moves?: Record<string, number>;
}) {
  const { t } = usePrefs();
  const rows = sortStandings(lines);
  const leader = rows[0]?.wl;
  const showMine = Boolean(mineRows && Object.keys(mineRows).length);
  return (
    <table className="w-full text-[13px] sm:text-sm tabular-nums">
      <thead>
        <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
          <th className="w-6 py-1.5 text-center font-semibold">#</th>
          <th className="py-1.5 pl-1 text-left font-semibold">{t('Team')}</th>
          <th className={th}>{t('W-L')}</th>
          <th className={`${th} hidden min-[400px]:table-cell`}>{t('GB')}</th>
          <th className={th} title={t('Last 10 games')}>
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
              <Place place={i + 1} />
              <TeamCell id={r.id} season={season} mine={mine} move={moves?.[r.id]} />
              <td className="py-1.5 px-1 text-right text-slate-900 whitespace-nowrap">
                {r.wl.w}-{r.wl.l}
              </td>
              <td className="py-1.5 px-1 text-right text-slate-600 hidden min-[400px]:table-cell">{gb ? gb.toFixed(1) : '–'}</td>
              <td className="py-1.5 px-1 text-right text-slate-600 whitespace-nowrap">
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
function streakLabel(streak: string, t: (s: string) => string) {
  if (!streak) return '–';
  return `${t(streak[0] === 'W' ? 'W' : 'L')}${streak.slice(1)}`;
}

/** Power ranking of the real league, with each team's place in your league. */
export function RealPowerPanel({
  table,
  season,
  myTeam,
  mineRows,
}: {
  table: RealTeamLine[];
  season: SeasonId;
  myTeam: string | null;
  mineRows?: Record<string, WL>;
}) {
  const { t } = usePrefs();
  const ranked = useMemo(() => realPower(table), [table]);
  const places = useMemo(() => (mineRows ? myLeaguePlaces(mineRows) : {}), [mineRows]);
  const showMine = Object.keys(places).length > 0;
  return (
    <>
      <table className="w-full text-[13px] sm:text-sm tabular-nums">
        <thead>
          <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
            <th className="w-6 py-1.5 text-center font-semibold">#</th>
            <th className="py-1.5 pl-1 text-left font-semibold">{t('Real')}</th>
            <th className={th}>{t('W-L')}</th>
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
            const mine = r.id === myTeam;
            const my = places[r.id];
            const d = my ? i + 1 - my : 0;
            return (
              <tr key={r.id} className={rowClass(mine)}>
                <Place place={i + 1} />
                <TeamCell id={r.id} season={season} mine={mine} />
                <td className="py-1.5 px-1 text-right text-slate-600 whitespace-nowrap">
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
      <p className="mt-2 px-0.5 text-[12px] leading-snug text-slate-500">
        {t('The app’s own ranking: points of difference per game plus the form of the last 10 games.')}{' '}
        {showMine
          ? t('«Your league»: place by win percentage in your standings (the photo has no points).')
          : t('Read a photo of your standings to see your league’s place next to each team.')}
      </p>
    </>
  );
}

/** Real games of a day, with arrows to move between days with games. */
export function RealResultsPanel({
  schedule,
  season,
  myTeam,
  initialDay,
  myGames,
}: {
  schedule: Record<string, RealGame[]>;
  season: SeasonId;
  myTeam: string | null;
  /** Day shown first: the last one with games on or before your Agenda day. */
  initialDay: string | null;
  /** Your noted games (Game Day), to show your result of the same game. */
  myGames?: Record<string, Game>;
}) {
  const { t } = usePrefs();
  const label = useDayLabel();
  const days = useMemo(() => resultDays(schedule), [schedule]);
  const [day, setDay] = useState<string | null>(initialDay);
  useEffect(() => setDay(initialDay), [initialDay]);
  const shown = day ?? days[days.length - 1] ?? null;
  const at = shown ? days.indexOf(shown) : -1;
  const games = shown ? resultsOn(schedule, shown) : [];
  // Your team's game first.
  const ordered = [...games].sort((a, b) => Number(isMine(b, myTeam)) - Number(isMine(a, myTeam)));
  if (!shown) return <p className="text-[13px] text-slate-500 px-1 py-2">{t('No real games played yet.')}</p>;
  return (
    <>
      <div className="flex items-center justify-between gap-2 mb-2">
        <button
          type="button"
          disabled={at <= 0}
          onClick={() => setDay(days[at - 1])}
          aria-label={t('Previous day')}
          className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 cursor-pointer disabled:opacity-30 disabled:cursor-default"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <div className="text-[14px] font-semibold text-slate-900 first-letter:uppercase">{label(shown, true)}</div>
          <div className="text-[11.5px] text-slate-500">{t('{n} games', { n: games.length })}</div>
        </div>
        <button
          type="button"
          disabled={at < 0 || at >= days.length - 1}
          onClick={() => setDay(days[at + 1])}
          aria-label={t('Next day')}
          className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 cursor-pointer disabled:opacity-30 disabled:cursor-default"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {ordered.map((g) => (
          <ResultCard key={g.away + g.home} game={g} season={season} myTeam={myTeam} mine={myGames?.[g.day]} />
        ))}
      </div>
    </>
  );
}

const isMine = (g: RealResult, team: string | null) => Boolean(team && (g.away === team || g.home === team));

/**
 * A YouTube search for the game's highlights, worded like the league channel's titles
 * («Magic at Hawks full game highlights December 19, 2026»). Only a link: nothing is embedded.
 */
function highlightsUrl(away: string, home: string, day: string) {
  const date = new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const q = `${away} at ${home} full game highlights ${date}`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

function ResultCard({ game, season, myTeam, mine }: { game: RealResult; season: SeasonId; myTeam: string | null; mine?: Game }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const teamName = (id: string) => getLook(id, season)?.name ?? id;
  const yours = isMine(game, myTeam);
  const side = (id: string, pts: number, won: boolean, home: boolean) => (
    <div className={`flex items-center gap-2 ${won ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
      <TeamCrest teamId={id} size="sm" season={season} />
      <span className="truncate">
        {home && <span className="text-slate-400 font-normal mr-0.5">@</span>}
        <TeamName id={id} season={season} full={false} />
      </span>
      <span className="ml-auto tabular-nums">{pts}</span>
    </div>
  );
  // Your result of this same game, when you noted it for that day.
  const rival = yours ? (game.away === myTeam ? game.home : game.away) : null;
  const noted = yours && mine && mine.rival === rival && mine.result ? mine : null;
  const realWon = yours ? (game.away === myTeam ? game.awayPts > game.homePts : game.homePts > game.awayPts) : false;
  return (
    <div
      className={`rounded-xl border px-3 py-2 text-[13.5px] ${
        yours ? 'border-amber-300 bg-amber-50/60 dark:bg-amber-500/10' : 'border-slate-200 bg-white'
      }`}
    >
      {side(game.away, game.awayPts, game.awayPts > game.homePts, false)}
      {side(game.home, game.homePts, game.homePts > game.awayPts, true)}
      {(game.awayBest || game.homeBest) && (
        <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-700/60 space-y-0.5" aria-label={t('Best players of the night')}>
          {game.awayBest && <BestLine best={game.awayBest} won={game.awayPts > game.homePts} />}
          {game.homeBest && <BestLine best={game.homeBest} won={game.homePts > game.awayPts} />}
        </div>
      )}
      <a
        href={highlightsUrl(teamName(game.away), teamName(game.home), game.day)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-red-700 dark:text-red-400 hover:underline"
      >
        <PlayCircle className="w-3.5 h-3.5" aria-hidden />
        {t('Highlights')}
        <span className="sr-only"> ({t('opens YouTube')})</span>
      </a>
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


/**
 * One team's top scorer that night, in the same order as the teams above: «★ Jayson Tatum  36 pts ·
 * 9 reb · 7 ast». The winner's star is gold.
 */
function BestLine({ best, won }: { best: BestOfNight; won: boolean }) {
  const { t } = usePrefs();
  const [name, pts, reb, ast] = best;
  const stats = [t('{pts} pts', { pts }), reb ? t('{n} reb', { n: reb }) : null, ast ? t('{n} ast', { n: ast }) : null].filter(Boolean);
  return (
    <div className="flex items-center gap-1.5 text-[12px] text-slate-600 min-w-0">
      <Star className={`w-3.5 h-3.5 shrink-0 ${won ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`} aria-hidden />
      <span className="truncate font-medium text-slate-800">{name}</span>
      <span className="ml-auto shrink-0 tabular-nums text-slate-500">{stats.join(' · ')}</span>
    </div>
  );
}
