import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Cross, Pencil, Star, X } from 'lucide-react';
import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ERA, isCurrentSeason, TEAMS } from '../data/era';
import { jerseyFor } from '../data/jerseys';
import { useFold } from '../hooks/useFold';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { GameNews } from './GameNews';
import { GameStatsCard } from './GameStats';
import NextGame from './NextGame';
import { useBigLogo, useTeamLook, type TeamLook } from '../teamLook';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { openBracket, openStandings, useStandings, useTeamStandings } from '../utils/standings';
import { addDays, playoffsStart, postseasonEnd, postseasonStart, seasonMilestones } from '../utils/agenda';
import {
  DNA_SKILLS,
  Game,
  GameKey,
  PlayerProfile,
  SKILL_CHIP,
  SKILL_LABEL,
  Skill,
  gameDayAvailable,
  ownCalendar,
  OWN_CALENDAR_MARGIN,
  gameKeys,
  parseSchedule,
  starDuel,
  starOf,
  pairDuel,
  StarDuel,
  DANGER_TIP,
  EDGE_TIP,
  headToHead,
  useRealSchedule,
  useInjuries,
  useLineups,
  lineupFor,
  slotOf,
  HeadToHead,
  loadRealSchedule,
  realScheduleAvailable,
  record,
  totalRecord,
  seasonGames,
  startingFive,
  statsSeason,
  teamDna,
  teamOvr,
  useGameDayData,
  useGameDaySaved,
} from '../utils/gameDay';
import { usePlayoffRun } from '../utils/playoffRun';
import type { Series } from '../utils/playoffs';
import { gameHeadline, seriesHeadline, shortHeadline } from '../utils/gameHeadline';
import { playoffMeeting, teamsOf } from '../utils/seasonHistory';
import { specialGame, type SpecialGame } from '../utils/specialGame';
import { computeLeagueRosters } from '../utils/rosterEngine';
import { LineupNote, LineupPhotoButton, MovePlayer } from './LineupPhoto';
import { OtherSeries, RunCard, SeriesStrip } from './PlayoffRun';
import { SeriesSheet, useSeriesText } from './Playoffs';
import { SeasonCalendarSheet } from './SeasonCalendar';
import { UploadSchedule } from './UploadSchedule';
import { TeamCrest } from './TeamCrest';
import GameHeader, { type GameHeaderSide } from './GameHeader';

/* ------------------------------------------------------------------ */
/* Shared data                                                         */
/* ------------------------------------------------------------------ */

/**
 * Your schedule and the game in focus: `focusDay` when given, else the game on the day your
 * save is on, else the next one you noted.
 */
/**
 * `onSetDay` moves the Agenda's day: noting a result on a later day takes your save there, so
 * Game Day and the Agenda stay on the same day.
 */
export function useMatchup(state: LeagueLedgerState, focusDay?: string | null, onSetDay?: (day: string) => void) {
  const season = state.activeSeason;
  const data = useGameDayData(ERA.id, season);
  const { teamId: myTeam, openPicker } = useMyTeam();
  const { saved, setGame, setStats, setOvr, setRecord, importGames, loadSchedule } = useGameDaySaved(ERA.id, myTeam ?? '');
  const { injured } = useInjuries(ERA.id);
  const { lineups } = useLineups(ERA.id);
  const milestones = useMemo(() => seasonMilestones(season), [season]);
  const start = milestones.find((m) => m.key === 'season')!.date;
  const own = ownCalendar(ERA.id, season);
  // The opening day of the calendar 2K makes up is not known: a few days of margin.
  const from = own ? addDays(start, -OWN_CALENDAR_MARGIN) : start;
  const to = postseasonEnd(season);
  const games = useMemo(() => seasonGames(saved.games, from, to), [saved.games, from, to]);
  const day = state.agendaDates?.[season] ?? (own && games[0] && games[0][0] < start ? games[0][0] : start);
  // Your W-L is the regular season's: the play-in and the playoffs do not count.
  const noted = useMemo(() => record(games.filter(([d]) => d < postseasonStart(season))), [games, season]);
  const nextDay = games.find(([d]) => d >= day)?.[0] ?? null;
  // In the playoffs the next game comes from your series, noted in the calendar or not.
  const playoffs = usePlayoffRun(season, state.agendaDates?.[season] ?? null);
  const { run } = playoffs;
  const planned = run?.next;
  // With no game of yours to preview (waiting for a rival, out…) the regular season does not come back:
  // only a playoff game you put in the calendar before the bracket is known.
  const playoffDay = run?.stage === 'unknown' ? games.find(([d, g]) => d >= day && d >= postseasonStart(season) && !g.result)?.[0] : undefined;
  const focus = focusDay && playoffs.calendar[focusDay] ? focusDay : (planned?.day ?? (run ? (playoffDay ?? null) : nextDay));
  const game = focus ? playoffs.calendar[focus] : undefined;
  const rival = game && game.rival !== myTeam ? game.rival : null;

  // First season of an era: 2K plays the real schedule, so it loads on its own (once).
  const empty = games.length === 0;
  const seededTeam = saved.seeded[season];
  // Before, the Steph Era loaded the real one in some later seasons too: it is not the one you play.
  useEffect(() => {
    if (own && myTeam && seededTeam) loadSchedule(season, '', [], from, to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [own, myTeam, seededTeam, season, from, to]);
  useEffect(() => {
    if (!myTeam || !empty || seededTeam === myTeam || !realScheduleAvailable(ERA.id, season)) return;
    let alive = true;
    loadRealSchedule(ERA.id, season, myTeam).then((list) => {
      if (alive && list) loadSchedule(season, myTeam, list, from, to);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myTeam, empty, seededTeam, season, from, to]);
  const loadReal = async () => {
    if (!myTeam) return 0;
    const list = await loadRealSchedule(ERA.id, season, myTeam);
    if (list) loadSchedule(season, myTeam, list, from, to);
    return list?.length ?? 0;
  };

  const realSchedule = useRealSchedule(ERA.id, season);
  const h2h = useMemo(
    () => {
      if (!focus || !rival || !myTeam) return undefined;
      // The regular-season series and the playoff one are different things.
      const start = postseasonStart(season);
      const inPlayoffs = focus >= start;
      return headToHead(inPlayoffs ? undefined : realSchedule?.[myTeam], games.filter(([d]) => d >= start === inPlayoffs), focus, rival);
    },
    [focus, rival, myTeam, realSchedule, games, season]
  );

  const rosters = useMemo(() => (data ? computeLeagueRosters(state) : {}), [data, state]);
  const mine = useMemo(
    () => (data && myTeam ? startingFive(rosters[myTeam], data, saved.ovr, injured, lineupFor(lineups, myTeam, season)) : []),
    [data, myTeam, rosters, saved.ovr, injured, lineups, season]
  );
  const theirs = useMemo(
    () => (data && rival ? startingFive(rosters[rival], data, saved.ovr, injured, lineupFor(lineups, rival, season)) : []),
    [data, rival, rosters, saved.ovr, injured, lineups, season]
  );
  return {
    season,
    data,
    myTeam,
    openMyTeamPicker: openPicker,
    from,
    to,
    day,
    games,
    allGames: saved.games,
    /** The same, with your next playoff games on their proposed days. */
    calendar: playoffs.calendar,
    focus,
    game,
    rival,
    /** Your playoffs, once the regular season is over. */
    playoffs,
    upcoming: games.filter(([d, g]) => d >= day && d !== focus && !g.result).slice(0, 6),
    setGame: (d: string, g: Game | null) => {
      setGame(d, g);
      if (g?.result && d > day) onSetDay?.(d);
    },
    setStats,
    h2h,
    /** The real schedule of the season, with its results (null when there is none). */
    realSchedule,
    importGames: (list: [string, Game][]) => {
      importGames(list);
      const last = list.filter(([d, g]) => g.result && d >= from && d <= to).map(([d]) => d).sort().pop();
      if (last && last > day) onSetDay?.(last);
    },
    /** Takes the Agenda (your save) to that day. */
    setDay: onSetDay,
    hasRealSchedule: realScheduleAvailable(ERA.id, season),
    loadReal,
    setOvr,
    /** OVRs you typed, by player id. */
    ovr: saved.ovr,
    /** Your W-L: typed by hand plus the results noted since, else from the results you noted. */
    record: totalRecord(saved.records[season], noted),
    notedRecord: noted,
    manualRecord: Boolean(saved.records[season]),
    setRecord: (rec: { w: number; l: number } | null) => setRecord(season, rec, noted),
    mine,
    theirs,
    rosters,
    /** Starting fives read from a photo of your save, for this season. */
    myLineup: lineupFor(lineups, myTeam, season),
    rivalLineup: lineupFor(lineups, rival, season),
    keys: useMemo(() => gameKeys(mine, theirs), [mine, theirs]),
    duel: useMemo(() => starDuel(mine, theirs), [mine, theirs]),
  };
}

/** Why the game in focus is special, if it is. */
export function useSpecialGame(m: ReturnType<typeof useMatchup>): SpecialGame | undefined {
  const { t, lang } = usePrefs();
  const { getLook } = useTeamLook();
  const { rows } = useStandings(ERA.id, m.season) ?? { rows: {} };
  const { myTeam, rival, focus: day, game, season } = m;
  if (!myTeam || !rival || !day || !game) return undefined;
  const year = Number(season.slice(0, 4));
  const last = `${year - 1}-${String(year % 100).padStart(2, '0')}` as SeasonId;
  return specialGame({
    t, lang, nameOf: (id) => getLook(id, season)?.name ?? id, era: ERA.id, season, day, game, today: m.day, myTeam, games: m.games, rows,
    teams: teamsOf(season), realSchedule: m.realSchedule, lastPlayoffs: playoffMeeting(last, myTeam, rival),
  });
}

/** Why the game is special, in a few words. */
function SpecialStrip({ labels }: { labels: string[] }) {
  const { t } = usePrefs();
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 bg-[color-mix(in_srgb,#f5b301_16%,transparent)] px-4 py-2 text-[14px] leading-snug text-slate-900">
      <Star className="h-4 w-4 shrink-0 fill-current text-[#8a5a00] dark:text-[#f5b301]" aria-hidden="true" />
      <b className="mr-0.5">{t('Special game')}</b>
      {labels.map((x, i) => (
        <span key={x}>
          {x}
          {i < labels.length - 1 && <span className="ml-2 text-slate-500" aria-hidden="true">·</span>}
        </span>
      ))}
    </p>
  );
}

export function useDateFmt() {
  const { lang } = usePrefs();
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  return (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString(locale, opts).replace('.', '');
}

/** Small team badge for the calendar and the upcoming list. */
export function MiniCrest({ teamId, away, faded, small }: { teamId: string; away?: boolean; faded?: boolean; small?: boolean }) {
  const { getLook } = useTeamLook();
  const look = getLook(teamId);
  if (!look) return null;
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[4px] font-extrabold leading-none text-[#fff] ${
        small ? 'h-[13px] min-w-[26px] px-px text-[7.5px]' : 'h-4 min-w-[30px] px-0.5 text-[8.5px]'
      } ${faded ? 'opacity-50' : ''}`}
      style={{ backgroundColor: look.primary, boxShadow: `inset 0 -2px 0 ${look.secondary}` }}
      title={`${look.city} ${look.name}`}
    >
      {away ? '@' : ''}
      {look.abbr}
    </span>
  );
}

/** A next game with the rival's logo, for the lists where some rival has one. */
function NextRival({ teamId, away, date }: { teamId: string; away?: boolean; date: string }) {
  const { getLook } = useTeamLook();
  const look = getLook(teamId);
  if (!look) return null;
  return <NextGame abbr={look.abbr} name={`${look.city} ${look.name}`} color={look.primary} color2={look.secondary} logo={look.logo} away={away} date={date} />;
}

const lastName = (p: PlayerProfile) => p.player.name.split(' ').slice(1).join(' ') || p.player.name;

const CHIP: Record<Skill, string> = {
  paint: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-800',
  mid: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950 dark:text-teal-200 dark:border-teal-800',
  three: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-200 dark:border-violet-800',
  reb: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800',
  ast: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:border-sky-800',
  blk: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:border-indigo-800',
  stl: 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-200 dark:border-green-800',
  def: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-600',
  score: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800',
};

function Chips({ p, max, align = 'start' }: { p: PlayerProfile; max?: number; align?: 'start' | 'end' }) {
  const { t } = usePrefs();
  const list = max ? p.strengths.slice(0, max) : p.strengths;
  if (!list.length && !p.poorFreeThrows && !p.noData && !p.fromSeason) return null;
  return (
    <div className={`flex flex-wrap gap-1 mt-1 ${align === 'end' ? 'justify-end' : ''}`}>
      {list.map((k) => (
        <span key={k} className={`inline-block text-[10.5px] font-semibold leading-none px-1.5 py-[3px] rounded-full border whitespace-nowrap ${CHIP[k]}`}>
          {t(SKILL_CHIP[k])}
        </span>
      ))}
      {p.poorFreeThrows && (
        <span className="inline-block text-[10.5px] font-semibold leading-none px-1.5 py-[3px] rounded-full border whitespace-nowrap bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800">
          ⚠ {t('FT {pct}%', { pct: Math.round(p.ftp * 100) })}
        </span>
      )}
      {p.noData && <span className="text-[10.5px] text-slate-400">{t('No stats this season')}</span>}
      {p.fromSeason && (
        <span className="text-[10.5px] text-slate-500 whitespace-nowrap" title={t('Did not play this season in real life: stats from his last season.')}>
          {t('Stats {season}', { season: p.fromSeason })}
        </span>
      )}
    </div>
  );
}

function Ovr({ p, onEdit }: { p: PlayerProfile; onEdit?: () => void }) {
  const { t } = usePrefs();
  const cls = `inline-flex items-center justify-center min-w-7 h-[22px] px-1 rounded-md text-[13px] font-extrabold tabular-nums shrink-0 ${
    p.ovr >= 90 ? 'bg-[#111827] text-[#fbbf24]' : p.ovr >= 80 ? 'bg-slate-200 text-slate-900' : 'bg-slate-100 text-slate-800'
  } ${p.ovrFromUser ? 'ring-1 ring-brand-orange' : ''}`;
  if (!onEdit)
    return (
      <span className={cls}>
        {p.ovr}
      </span>
    );
  return (
    <button
      type="button"
      onClick={onEdit}
      className={`${cls} cursor-pointer`}
      title={p.ovrFromUser ? t('OVR from your 2K · tap to change') : t('Estimated OVR · tap to type the one in your 2K')}
    >
      {p.ovr}
    </button>
  );
}

/** Teams of a conference with a W-L before its places mean something. */
export const MIN_RANKED = 8;

/** Basketball in the same line style as the other icons. */
function Basketball() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2v20M5 5c4 4 4 10 0 14M19 5c-4 4-4 10 0 14" />
    </svg>
  );
}

/** The header of a game, shared with the other sports: here goes what basketball puts in it. */
function MatchHeader({ season, myTeam, rival, mine, theirs, label, action, myRecord, playoffRecordOf, h2h, day, game, games, series, special, below, onScore }: {
  season: SeasonId;
  /** Opens the quick score: from the VS, or by tapping the result to change it. */
  onScore?: () => void;
  myRecord?: { w: number; l: number };
  /** W-L of a team in the playoffs: in their games it takes the place of the regular season's. */
  playoffRecordOf: (id: string) => { w: number; l: number } | undefined;
  /** The game shown: once played, its result takes the place of "VS". */
  game: Game;
  day: string;
  /** Your games of the season, by day: the headline looks at the ones before this. */
  games: [string, Game][];
  h2h?: HeadToHead;
  special?: SpecialGame;
  /** Playoff series this next game belongs to: its story is the headline; `score` puts its wins in place of the VS. */
  series?: { n: number; wins: [number, number]; need: number; round: number; score?: boolean };
  myTeam: string;
  rival: string;
  mine: PlayerProfile[];
  theirs: PlayerProfile[];
  /** Line over the headline; without it, the headline goes first. Who won is said by the headline and the score. */
  label?: string;
  action?: React.ReactNode;
  /** Under the score: the games of the series. */
  below?: React.ReactNode;
}) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const me = getLook(myTeam);
  const them = getLook(rival);
  const [myLogo, theirLogo] = [useBigLogo(me).src, useBigLogo(them).src];
  const standings = useTeamStandings(ERA.id, season);
  const ranked = (id: string) => {
    const s = standings[id];
    return s && Object.values(standings).filter((x) => x.conference === s.conference).length >= MIN_RANKED ? s : undefined;
  };
  const postseason = day >= postseasonStart(season);
  const headline = series && !game.result ? seriesHeadline({
    me: me?.name ?? myTeam,
    them: them?.name ?? rival,
    n: series.n,
    score: series.wins,
    need: series.need,
    round: series.round,
    home: !game.away,
  }) : gameHeadline({
    me: me?.name ?? myTeam,
    them: them?.name ?? rival,
    game,
    before: games.filter(([d]) => d < day && d >= postseasonStart(season) === postseason).map(([, g]) => g),
    myStar: starOf(mine),
    theirStar: starOf(theirs),
    mine: ranked(myTeam),
    theirs: ranked(rival),
    postseason,
    special,
  });
  const headlineVars = 'conf' in headline.vars ? { ...headline.vars, conf: t(String(headline.vars.conf)) } : headline.vars;
  const inPlayoffs = day >= playoffsStart(season);
  const wlOf = (id: string) => (inPlayoffs ? playoffRecordOf(id) : standings[id]?.wl);
  const myWl = inPlayoffs ? wlOf(myTeam) : standings[myTeam]?.wl ?? (myRecord && myRecord.w + myRecord.l > 0 ? myRecord : undefined);
  const side = (id: string, look: TeamLook | null | undefined, home: boolean, wl: { w: number; l: number } | undefined, five: PlayerProfile[], linked: boolean): GameHeaderSide => ({
    name: look?.name ?? id,
    abbr: look?.abbr ?? id,
    logo: id === myTeam ? myLogo : theirLogo,
    color: look?.primary ?? '',
    color2: look?.secondary,
    home,
    record: wl && `${wl.w}-${wl.l}`,
    onRecord: inPlayoffs ? openBracket : linked ? openStandings : undefined,
    average: five.length > 0 ? teamOvr(five) : undefined,
  });
  return (
    <GameHeader
      icon={<Basketball />}
      when={label ?? ''}
      headline={t(shortHeadline(headline.text), headlineVars)}
      action={action}
      me={side(myTeam, me, !game.away, myWl, mine, standings[myTeam] !== undefined)}
      rival={side(rival, them, Boolean(game.away), wlOf(rival), theirs, true)}
      score={game.result && game.score ? [game.score[0], game.score[1]] : series?.score && !game.result ? series.wins : undefined}
      onScore={onScore}
      below={special ? <>{below}<SpecialStrip labels={special.labels} /></> : below}
      resultIcon={<Pencil />}
      facts={series?.score ? undefined : <>
        {h2h?.real && (
          <span>
            {t('In real life')}: <b className={h2h.real.won ? 'w' : 'l'}>{h2h.real.won ? t('W') : t('L')} {h2h.real.pts}-{h2h.real.opp}</b>
            {h2h.series && h2h.series.n > 1 && <> <span>({t('{i} of {n}', { i: h2h.real.game, n: h2h.series.n })})</span></>}
          </span>
        )}
        {h2h?.series && <span>{t('Real season series')}: <b>{h2h.series.w}-{h2h.series.l}</b></span>}
        {h2h && h2h.mine.w + h2h.mine.l > 0 && <span>{t('Your series')}: <b>{h2h.mine.w}-{h2h.mine.l}</b></span>}
      </>}
      labels={{ home: t('Home'), away: t('Visitor'), average: t('Avg'), averageTitle: t('Average OVR of the starting five'), result: game.result ? t('Change') : t('Result'), editResult: t('Change') }}
    />
  );
}

/** Day of the game in the header: "Today" / "Sat 14 Dec". */
function useDayLabel() {
  const { t } = usePrefs();
  const fmt = useDateFmt();
  return (day: string, today: string) => (day === today ? t('Today') : fmt(day, { weekday: 'short', day: 'numeric', month: 'short' }));
}

/** Label for the game in focus: "Today · home" / "Sat 14 Dec · away". */
export function useGameLabel() {
  const { t } = usePrefs();
  const fmt = useDateFmt();
  return (day: string, game: Game, today: string, short = false, noScore = false) => {
    const when = day === today ? t('Today') : fmt(day, short ? { day: 'numeric', month: 'short' } : { weekday: 'short', day: 'numeric', month: 'short' });
    const res = game.result ? (game.result === 'W' ? t('W') : t('L')) : '';
    const score = game.score ? `${game.score[0]}-${game.score[1]} ${res}` : game.result ? (game.result === 'W' ? t('Win') : t('Loss')) : '';
    return [when, game.away ? t('Away') : t('Home'), noScore ? '' : score].filter(Boolean).join(' · ');
  };
}

/** Sheet to note (or change) the game of a day: rival, home or away, and the final result. */
export function GameEditor({ day, game, season, myTeam, onSave, onClose }: {
  day: string;
  game?: Game;
  season: SeasonId;
  myTeam: string;
  onSave: (game: Game | null) => void;
  onClose: () => void;
}) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const fmt = useDateFmt();
  const [rival, setRival] = useState<string | null>(game?.rival ?? null);
  const [away, setAway] = useState(game?.away ?? false);
  const [result, setResult] = useState<Game['result']>(game?.result);
  const [mine, setMine] = useState(game?.score ? String(game.score[0]) : '');
  const [theirs, setTheirs] = useState(game?.score ? String(game.score[1]) : '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const teams = TEAMS.filter((tm) => tm.id !== myTeam && (!tm.expansionSeason || tm.expansionSeason <= season))
    .map((tm) => ({ id: tm.id, look: getLook(tm.id) }))
    .filter((tm) => tm.look)
    .sort((a, b) => a.look!.city.localeCompare(b.look!.city));

  // A full score decides the result by itself.
  const a = Number(mine);
  const b = Number(theirs);
  const hasScore = mine !== '' && theirs !== '' && a >= 0 && b >= 0 && a !== b;
  const shownResult = hasScore ? (a > b ? 'W' : 'L') : result;
  const save = () => {
    if (!rival) return;
    onSave({
      rival,
      ...(away ? { away: true } : {}),
      ...(shownResult ? { result: shownResult } : {}),
      ...(hasScore ? { score: [a, b] as [number, number] } : {}),
    });
  };
  const seg = (on: boolean) =>
    `flex-1 min-h-10 rounded-lg text-[13.5px] cursor-pointer ${on ? 'bg-white text-slate-900 font-semibold shadow-sm' : 'text-slate-500 font-medium'}`;
  const label = 'font-condensed text-xs font-bold uppercase tracking-[0.14em] text-slate-500 mb-1.5';
  const me = getLook(myTeam);
  const them = rival ? getLook(rival) : null;
  const scoreInput = (value: string, set: (v: string) => void, aria: string) => (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={250}
      value={value}
      onChange={(e) => set(e.target.value)}
      aria-label={aria}
      placeholder="–"
      className="w-16 h-10 rounded-lg border border-slate-300 bg-white text-center text-[17px] font-bold tabular-nums text-slate-900"
    />
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={t('Game of the day')}>
      <button type="button" className="absolute inset-0 bg-[#050a14]/55 cursor-default" aria-label={t('Close')} onClick={onClose} />
      <div className="relative w-full sm:max-w-2xl max-h-[92vh] flex flex-col bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl">
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-2 sm:pt-5 pb-3">
          <div className="w-10 h-1 rounded bg-slate-300 mx-auto mb-3 sm:hidden" />
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <div className="font-condensed text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                {fmt(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {game ? t('Edit game') : t('Who do you play?')}
              </h2>
            </div>
            <button type="button" onClick={onClose} className="w-9 h-9 -mr-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0" aria-label={t('Close')}>
              <X className="w-5 h-5" />
            </button>
          </div>

          <h3 className={label}>{t('Where do you play?')}</h3>
          <div className="flex p-[3px] rounded-xl bg-slate-100 mb-4" role="group" aria-label={t('Home or away')}>
            <button type="button" aria-pressed={!away} onClick={() => setAway(false)} className={seg(!away)}>🏠 {t('Home')}</button>
            <button type="button" aria-pressed={away} onClick={() => setAway(true)} className={seg(away)}>✈️ {t('Away')}</button>
          </div>

          <h3 className={label}>{t('Rival')}</h3>
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-4">
            {teams.map(({ id, look }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setRival(id)}
                  aria-pressed={id === rival}
                  className={`w-full flex items-center gap-2 min-h-11 px-2 py-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
                    id === rival ? 'border-brand-orange bg-slate-50 ring-2 ring-brand-orange/40' : 'border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <TeamCrest teamId={id} size="sm" />
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[11px] text-slate-500 truncate">{look!.city}</span>
                    <span className="block text-[13.5px] font-semibold text-slate-900 truncate">{look!.name}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <h3 className={label}>{t('Final result (optional)')}</h3>
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="text-[13px] font-semibold text-slate-700 truncate max-w-[30%] text-right">{me?.name}</span>
            {scoreInput(mine, setMine, t('Your points'))}
            <span className="text-slate-400 font-bold">–</span>
            {scoreInput(theirs, setTheirs, t('Rival points'))}
            <span className="text-[13px] font-semibold text-slate-700 truncate max-w-[30%]">{them?.name ?? t('Rival')}</span>
          </div>
          <div className="flex p-[3px] rounded-xl bg-slate-100" role="group" aria-label={t('Result')}>
            <button type="button" disabled={hasScore} aria-pressed={!shownResult} onClick={() => setResult(undefined)} className={`${seg(!shownResult)} ${hasScore && shownResult ? 'opacity-50' : ''}`}>{t('Not played')}</button>
            <button type="button" disabled={hasScore} aria-pressed={shownResult === 'W'} onClick={() => setResult('W')} className={`${seg(shownResult === 'W')} ${hasScore && shownResult !== 'W' ? 'opacity-50' : ''}`}>{t('Win')}</button>
            <button type="button" disabled={hasScore} aria-pressed={shownResult === 'L'} onClick={() => setResult('L')} className={`${seg(shownResult === 'L')} ${hasScore && shownResult !== 'L' ? 'opacity-50' : ''}`}>{t('Loss')}</button>
          </div>
          <p className="text-[11.5px] text-slate-500 mt-1.5">{t('With the score, the win or loss is set by itself.')}</p>
        </div>

        <div className="border-t border-slate-200 px-4 sm:px-6 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex gap-2">
          <button
            type="button"
            disabled={!rival}
            onClick={save}
            className="flex-1 min-h-11 rounded-lg bg-brand-navy text-[#fff] text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            {rival ? t('Save game') : t('Pick the rival')}
          </button>
          {game && (
            <button
              type="button"
              onClick={() => (confirmDelete ? onSave(null) : setConfirmDelete(true))}
              className={`min-h-11 px-4 rounded-lg border text-sm font-semibold cursor-pointer ${
                confirmDelete ? 'border-rose-600 bg-rose-600 text-[#fff]' : 'border-slate-200 text-rose-700 dark:text-rose-300'
              }`}
            >
              {confirmDelete ? t('Yes, delete') : t('Delete game')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Bottom-aligned offset that keeps a sheet above the on-screen keyboard (iOS does not resize
 * the layout viewport when the keyboard opens).
 */
function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}

/** Typing your points jumps to the rival's once the number looks complete (60-99 or 3 digits). */
const scoreDone = (v: string) => v.length >= 3 || (v.length === 2 && Number(v) >= 60);

/**
 * Quick score: only the two scores, with the number pad already open. The rival and home/away
 * come from your schedule; «Save and next» goes on to the next game with no result.
 */
export function ScoreSheet({ day: firstDay, games, myTeam, onSave, onEditGame, onClose }: {
  day: string;
  /** Your games in the season, in order. */
  games: [string, Game][];
  myTeam: string;
  onSave: (day: string, game: Game) => void;
  /** Opens the full editor (rival, home or away, delete) for that day. */
  onEditGame: (day: string) => void;
  onClose: () => void;
}) {
  const { t } = usePrefs();
  const fmt = useDateFmt();
  const { getLook } = useTeamLook();
  const [day, setDay] = useState(firstDay);
  const game = games.find(([d]) => d === day)?.[1];
  const [mine, setMine] = useState(game?.score ? String(game.score[0]) : '');
  const [theirs, setTheirs] = useState(game?.score ? String(game.score[1]) : '');
  const mineRef = useRef<HTMLInputElement>(null);
  const theirsRef = useRef<HTMLInputElement>(null);
  const inset = useKeyboardInset();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    mineRef.current?.focus();
  }, [day]);
  if (!game) return null;

  const a = Number(mine);
  const b = Number(theirs);
  const valid = mine !== '' && theirs !== '' && a !== b;
  const next = games.find(([d, g]) => d > day && !g.result)?.[0] ?? null;
  const save = (goNext: boolean) => {
    if (!valid) return;
    const { result: _r, score: _s, ...rest } = game;
    onSave(day, { ...rest, result: a > b ? 'W' : 'L', score: [a, b] });
    if (goNext && next) {
      const g = games.find(([d]) => d === next)?.[1];
      setMine(g?.score ? String(g.score[0]) : '');
      setTheirs(g?.score ? String(g.score[1]) : '');
      setDay(next);
    } else onClose();
  };
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 3);
  const box =
    'w-[4.5rem] h-14 rounded-xl border-2 border-slate-300 bg-white text-center text-[28px] font-extrabold tabular-nums text-slate-900 outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/25';
  const team = (id: string) => (
    <div className="flex flex-col items-center gap-1 min-w-0">
      <TeamCrest teamId={id} size="md" />
      <span className="text-[11.5px] font-semibold text-slate-600 truncate max-w-[5.5rem]">{getLook(id)?.name}</span>
    </div>
  );
  const shown = valid ? (a > b ? 'W' : 'L') : null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={t('Note result')}>
      <button type="button" className="absolute inset-0 bg-[#050a14]/55 cursor-default" aria-label={t('Close')} onClick={onClose} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(false);
        }}
        style={{ marginBottom: inset }}
        className="relative w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-4"
      >
        <div className="flex items-center gap-2">
          <span className="font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500 truncate">
            {fmt(day, { weekday: 'short', day: 'numeric', month: 'short' })} · {game.away ? `✈️ ${t('Away')}` : `🏠 ${t('Home')}`}
          </span>
          <button type="button" onClick={() => onEditGame(day)} className="ml-auto shrink-0 min-h-8 text-[12.5px] text-slate-500 underline underline-offset-2 hover:text-slate-900 cursor-pointer">
            {t('Change rival')}
          </button>
          <button type="button" onClick={onClose} className="w-8 h-8 -mr-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0" aria-label={t('Close')}>
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
        <div className="flex items-end justify-center gap-2.5 mt-2">
          <div className="flex flex-col items-center gap-1.5">
            {team(myTeam)}
            <input
              ref={mineRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              enterKeyHint="next"
              autoComplete="off"
              value={mine}
              placeholder="–"
              aria-label={t('Your points')}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const v = digits(e.target.value);
                setMine(v);
                if (scoreDone(v)) theirsRef.current?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  theirsRef.current?.focus();
                }
              }}
              className={box}
            />
          </div>
          <span className="pb-4 text-2xl font-bold text-slate-400">–</span>
          <div className="flex flex-col items-center gap-1.5">
            {team(game.rival)}
            <input
              ref={theirsRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              enterKeyHint="done"
              autoComplete="off"
              value={theirs}
              placeholder="–"
              aria-label={t('Rival points')}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setTheirs(digits(e.target.value))}
              className={box}
            />
          </div>
        </div>
        <p className="text-center text-[12px] min-h-5 mt-1.5 text-slate-500" aria-live="polite">
          {shown ? (
            <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#fff] ${shown === 'W' ? 'bg-[#16a34a]' : 'bg-[#dc2626]'}`}>
              {shown === 'W' ? t('Win') : t('Loss')}
            </span>
          ) : mine !== '' && theirs !== '' && a === b ? (
            t('There are no ties: check the score.')
          ) : (
            t('The win or loss is set by itself.')
          )}
        </p>
        <div className="flex gap-2 mt-2">
          <button type="submit" disabled={!valid} className="flex-1 min-h-11 rounded-lg bg-brand-navy text-[#fff] text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-default">
            {t('Save')}
          </button>
          {next && (
            <button
              type="button"
              disabled={!valid}
              onClick={() => save(true)}
              className="flex-[1.4] min-h-11 rounded-lg border border-slate-300 text-sm font-bold text-slate-900 cursor-pointer disabled:opacity-40 disabled:cursor-default inline-flex items-center justify-center gap-0.5"
            >
              {t('Save and next')}
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Regular-season calendar                                             */
/* ------------------------------------------------------------------ */


/** Type your team's W-L by hand, for when you have not noted every game and result. */
export function RecordEditor({ record: rec, manual, fromGames, onSave }: {
  record: { w: number; l: number };
  manual: boolean;
  fromGames: { w: number; l: number };
  onSave: (rec: { w: number; l: number } | null) => void;
}) {
  const { t } = usePrefs();
  const [w, setW] = useState(String(rec.w));
  const [l, setL] = useState(String(rec.l));
  const valid = w !== '' && l !== '' && Number(w) >= 0 && Number(l) >= 0;
  const input = (value: string, set: (v: string) => void, label: string) => (
    <label className="flex items-center gap-1.5">
      <span className="text-[12px] font-bold text-slate-500">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={82}
        value={value}
        onChange={(e) => set(e.target.value)}
        className="w-14 h-9 rounded-md border border-slate-300 bg-white text-center text-[15px] font-bold tabular-nums text-slate-900"
      />
    </label>
  );
  return (
    <div className="mt-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
      <div className="text-[12.5px] text-slate-700 mb-2">{t('Your team W-L in your save (if you have not noted every game):')}</div>
      <div className="text-[11.5px] text-slate-500 -mt-1 mb-2">{t('From then on, the results you note in the calendar are added to it.')}</div>
      <div className="flex flex-wrap items-center gap-2">
        {input(w, setW, t('W'))}
        {input(l, setL, t('L'))}
        <button
          type="button"
          disabled={!valid}
          onClick={() => onSave({ w: Number(w), l: Number(l) })}
          className="h-9 px-3 rounded-md bg-brand-navy text-[#fff] text-[13px] font-bold cursor-pointer disabled:opacity-40"
        >
          {t('Save')}
        </button>
        {manual && (
          <button type="button" onClick={() => onSave(null)} className="h-9 px-1 text-[12.5px] text-slate-500 underline cursor-pointer">
            {t('Use the noted games ({w}-{l})', { w: fromGames.w, l: fromGames.l })}
          </button>
        )}
      </div>
    </div>
  );
}

/** Paste many games at once (e.g. copied from the 2K calendar), one per line. */
export function ScheduleImport({ m, onDone }: { m: ReturnType<typeof useMatchup>; onDone: () => void }) {
  const { t } = usePrefs();
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ n: number; bad: string[] } | null>(null);
  const ids = useMemo(() => new Set(TEAMS.map((tm) => tm.id).filter((id) => id !== m.myTeam)), [m.myTeam]);
  const run = () => {
    const { games, bad } = parseSchedule(text, ids, m.from, m.to);
    if (games.length) m.importGames(games);
    setMsg({ n: games.length, bad });
    if (games.length && !bad.length) {
      setText('');
      setTimeout(onDone, 1200);
    }
  };
  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
      <div className="text-[12.5px] text-slate-700 mb-1">{t('One game per line: date and rival, with @ when you play away. Result and score (yours first) are optional.')}</div>
      <div className="text-[11.5px] text-slate-500 mb-2 font-mono">1992-01-21 PHX<br />1992-01-22 @CHA<br />1991-11-01 PHI L 90-111</div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        spellCheck={false}
        className="w-full rounded-md border border-slate-300 bg-white p-2 text-[13px] font-mono text-slate-900"
        aria-label={t('Paste a schedule')}
      />
      <div className="flex items-center gap-2 mt-2">
        <button
          type="button"
          disabled={!text.trim()}
          onClick={run}
          className="h-9 px-3 rounded-md bg-brand-navy text-[#fff] text-[13px] font-bold cursor-pointer disabled:opacity-40"
        >
          {t('Import')}
        </button>
        {msg && (
          <span className="text-[12px] text-slate-700">
            {t('{n} games added', { n: msg.n })}
            {msg.bad.length > 0 && ` · ${t('{n} lines not understood', { n: msg.bad.length })}`}
          </span>
        )}
      </div>
      {msg && msg.bad.length > 0 && (
        <div className="mt-1.5 text-[11.5px] text-rose-700 font-mono break-all">{msg.bad.slice(0, 5).join(' · ')}</div>
      )}
      <div className="text-[11px] text-slate-500 mt-1.5">{t('Results you already noted are kept, unless the line brings one.')}</div>
      <div className="text-[11px] text-slate-500 mt-1">{t('Coming from another device? Tap «Send results» there and paste it here.')}</div>
      {m.hasRealSchedule && m.myTeam && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-200">
          <div className="text-[12px] text-slate-700 mb-1.5">{t('First season of the era: 2K plays the real schedule.')}</div>
          <button
            type="button"
            onClick={async () => {
              const n = await m.loadReal();
              setMsg({ n, bad: [] });
              if (n) setTimeout(onDone, 1200);
            }}
            className="h-9 px-3 rounded-md border border-slate-300 bg-white text-[13px] font-semibold text-slate-900 cursor-pointer"
          >
            {t('Load the real schedule')}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Your games in Game Day: the next ones in a row, to jump between previews. The calendar
 * itself is the Agenda's (one for games and moves), opened with «Calendar».
 */
function GamesStrip({ m, selected, onSelect, onOpenCalendar }: {
  m: ReturnType<typeof useMatchup>;
  selected: string | null;
  onSelect: (day: string) => void;
  onOpenCalendar: () => void;
}) {
  const { t } = usePrefs();
  const fmt = useDateFmt();
  const { run, started, recordOf } = m.playoffs;
  // Once the playoffs begin, theirs.
  const wl = (started && m.myTeam && recordOf(m.myTeam)) || m.record;
  // Still to be played: once the regular season is over, only playoff games.
  const ahead = (run ? Object.entries(m.calendar).sort(([a], [b]) => a.localeCompare(b)) : m.games)
    .filter(([d, g]) => d >= m.day && d <= m.to && !g.result && (!run || d >= postseasonStart(m.season)))
    .slice(0, 12);
  const { getLook } = useTeamLook();
  const withLogos = ahead.some(([, g]) => getLook(g.rival)?.logo);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-3 pt-2 pb-2 mb-3" aria-label={t('Your schedule')}>
      <div className="flex items-center gap-2 min-h-8">
        <h2 className="font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500 whitespace-nowrap">{t('Next games')}</h2>
        <span className="flex-1 min-w-0 text-[12px] text-slate-500 whitespace-nowrap truncate">
          {t(started ? 'In the playoffs' : 'Your W-L')} <b className="text-slate-900 tabular-nums">{wl.w}-{wl.l}</b>
        </span>
        <button
          type="button"
          onClick={onOpenCalendar}
          className="inline-flex items-center gap-1 min-h-8 px-2.5 rounded-md border border-slate-200 text-[12.5px] font-semibold text-slate-900 cursor-pointer shrink-0"
        >
          <CalendarDays className="w-4 h-4 text-slate-500" />
          {t('Calendar')}
        </button>
      </div>
      {ahead.length > 0 ? (
        <ul className="flex gap-1.5 overflow-x-auto pt-1.5 pb-0.5">
          {ahead.map(([d, g]) => (
            <li key={d} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(d)}
                aria-pressed={d === selected}
                className={`flex flex-col items-center gap-0.5 rounded-lg px-1.5 py-1 cursor-pointer ${d === selected ? 'bg-brand-navy text-[#fff]' : 'hover:bg-slate-100 text-slate-500'}`}
              >
                {withLogos
                  ? <NextRival teamId={g.rival} away={g.away} date={fmt(d, { day: 'numeric', month: 'short' })} />
                  : <>
                    <MiniCrest teamId={g.rival} away={g.away} />
                    <span className="text-[10px] tabular-nums whitespace-nowrap">{fmt(d, { day: 'numeric', month: 'short' })}</span>
                  </>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[12px] text-slate-500 pt-1 pb-0.5">{t(run ? 'No game to play for now.' : 'Note your games in the calendar to see the next ones here.')}</p>
      )}
    </section>
  );
}

const KeyLine = ({ k }: { k: GameKey }) => {
  const { t } = usePrefs();
  return (
    <div className="flex gap-2 py-1.5 text-[13.5px] leading-snug text-slate-800">
      <span aria-hidden="true">{k.icon}</span>
      <span>{t(k.text, k.vars)}</span>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* A · Card in the Agenda                                              */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* A · Card in the Agenda                                              */
/* ------------------------------------------------------------------ */

function Upcoming({ list }: { list: [string, Game][] }) {
  const { t } = usePrefs();
  const fmt = useDateFmt();
  const { getLook } = useTeamLook();
  if (!list.length) return null;
  const withLogos = list.some(([, g]) => getLook(g.rival)?.logo);
  return (
    <div className="px-3 py-2 border-t border-slate-100">
      <div className="text-[11px] font-semibold text-slate-500 mb-1">{t('Next rivals')}</div>
      <ul className={withLogos ? 'nx-list' : 'flex gap-2.5 overflow-x-auto'}>
        {list.map(([d, g]) => (
          <li key={d} className={withLogos ? undefined : 'flex flex-col items-center gap-0.5 shrink-0'}>
            {withLogos
              ? <NextRival teamId={g.rival} away={g.away} date={fmt(d, { day: 'numeric', month: 'short' })} />
              : <>
                <MiniCrest teamId={g.rival} away={g.away} />
                <span className="text-[10px] text-slate-500 tabular-nums whitespace-nowrap">{fmt(d, { day: 'numeric', month: 'short' })}</span>
              </>}
          </li>
        ))}
      </ul>
    </div>
  );
}


const initials = (p: PlayerProfile) =>
  p.player.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
const firstName = (p: PlayerProfile) => (p.player.name.includes(' ') ? p.player.name.split(' ')[0] : '');

/** Relative luminance of a #rrggbb colour (0 = black, 1 = white). */
function luminance(hex: string) {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Season shown by Game Day, so each jersey carries the number worn with that team that season. */
const JerseySeason = createContext<SeasonId | null>(null);

/**
 * The player's jersey with his number, in his team's colours of the season: white at home and
 * the team colour away, as in 2K. Initials only when no roster gives his number.
 */
function Jersey({ p, teamId, home, size }: { p: PlayerProfile; teamId: string; home: boolean; size: number }) {
  const { getLook } = useTeamLook();
  const season = useContext(JerseySeason);
  const look = getLook(teamId);
  const primary = look?.primary ?? '#334155';
  const secondary = look?.secondary ?? '#94a3b8';
  const light = luminance(primary) > 0.45;
  const kit = home
    ? { body: '#ffffff', edge: '#cbd5e1', num: light ? secondary : primary, outline: light ? primary : secondary, trim: light ? secondary : primary }
    : { body: primary, edge: primary, num: light ? '#111827' : '#ffffff', outline: secondary, trim: secondary };
  const label = jerseyFor(ERA.id, p.player.name, teamId, season ?? undefined) || p.player.jersey?.trim() || initials(p);
  const fontSize = label.length > 2 ? 26 : label.length > 1 ? 36 : 42;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0" style={{ filter: 'drop-shadow(0 1px 2px #0004)' }} aria-hidden>
      <path d="M31 5 L40 5 Q50 20 60 5 L69 5 Q71 24 87 29 L87 97 L13 97 L13 29 Q29 24 31 5 Z" fill={kit.body} stroke={kit.edge} strokeWidth="1.5" />
      <path d="M40 5 Q50 20 60 5 M69 5 Q71 24 87 29 M31 5 Q29 24 13 29" fill="none" stroke={kit.trim} strokeWidth="5" />
      <text
        x="50"
        y="74"
        textAnchor="middle"
        fontFamily="var(--font-condensed)"
        fontWeight="800"
        fontSize={fontSize}
        fill={kit.num}
        stroke={kit.outline}
        strokeWidth="3"
        paintOrder="stroke"
      >
        {label}
      </text>
    </svg>
  );
}

/** Mirrored percentile bar of the duel: the winner of the row in his team colour. */
function DuelBar({ v, other, color, right }: { v: number; other: number; color: string; right?: boolean }) {
  return (
    <div className={`flex-1 h-2 rounded-full bg-slate-100 flex ${right ? 'justify-start' : 'justify-end'}`}>
      <div className="h-2 rounded-full" style={{ width: `${Math.max(2, v)}%`, background: color, opacity: v >= other ? 1 : 0.3 }} />
    </div>
  );
}

/**
 * A side's number in a head-to-head row (Starting five DNA, Star duel): the better side shows it
 * in a pill of its team's colour; the other side fades.
 */
function WinNum({ v, win, color, right }: { v: number; win: boolean; color: string; right?: boolean }) {
  return (
    <span
      className={`${right ? 'justify-self-start' : 'justify-self-end'} inline-flex items-center justify-center shrink-0 min-w-[26px] h-[20px] px-1 rounded-md text-[12px] tabular-nums ${
        win ? 'font-extrabold shadow-xs' : 'font-semibold text-slate-400'
      }`}
      style={win ? { backgroundColor: color, color: luminance(color) > 0.45 ? '#0f172a' : '#fff' } : undefined}
    >
      {v}
    </span>
  );
}

/** The category name in the middle of a head-to-head row, with an arrow towards the better side. */
function WinLabel({ a, b, ca, cb, className = '', children }: { a: number; b: number; ca: string; cb: string; className?: string; children: ReactNode }) {
  return (
    <span className={`text-center leading-tight ${a === b ? 'font-semibold text-slate-700' : 'font-bold text-slate-900'} ${className}`}>
      <span className={`${a > b ? '' : 'invisible'} text-[9px] mr-0.5`} style={{ color: ca }} aria-hidden="true">◀</span>
      {children}
      <span className={`${b > a ? '' : 'invisible'} text-[9px] ml-0.5`} style={{ color: cb }} aria-hidden="true">▶</span>
    </span>
  );
}

/** The duel tip: who wins it, and what to do about each star. */
function useDuelTip() {
  const { t } = usePrefs();
  return (d: StarDuel) => {
    const [w, l] = d.wins;
    const head =
      w === l
        ? t('Even duel {w}-{l}.', { w, l })
        : t('Edge {name} {w}-{l}.', { name: lastName(w > l ? d.mine : d.theirs), w: Math.max(w, l), l: Math.min(w, l) });
    const tips = [
      d.danger && t(DANGER_TIP[d.danger], { name: lastName(d.theirs) }),
      d.edge && t(EDGE_TIP[d.edge], { name: lastName(d.mine) }),
    ].filter(Boolean);
    return [head, ...tips].join(' ');
  };
}

/** Full face-off of both stars, skill by skill (Game Day page). */
function StarDuelCard({ d, myTeam, rival, season, myHome }: { d: StarDuel; myTeam: string; rival: string; season: SeasonId; myHome: boolean }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const tip = useDuelTip();
  const ca = getLook(myTeam)?.primary ?? '#334155';
  const cb = getLook(rival)?.primary ?? '#334155';
  const side = (p: PlayerProfile, right?: boolean) => (
    <div className={`min-w-0 flex-1 leading-tight ${right ? 'text-right' : ''}`}>
      <div className="text-[11.5px] text-slate-500 truncate">
        {[firstName(p), p.player.pos].filter(Boolean).join(' · ')}
      </div>
      <b className="block text-[16px] text-slate-900 truncate">{lastName(p)}</b>
      <div className="text-[12px] text-slate-500 tabular-nums truncate">
        {t('{pts} pts', { pts: p.pts.toFixed(1) })} · {p.player.pos === 'C' || p.player.pos === 'PF' || p.reb > p.ast * 2 ? t('{n} reb', { n: p.reb.toFixed(1) }) : t('{n} ast', { n: p.ast.toFixed(1) })}
      </div>
    </div>
  );
  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 mb-3" aria-label={t('Star duel')}>
      <h2 className="font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500 mb-2.5">⭐ {t('Star duel')}</h2>
      <div className="flex items-center gap-2.5 mb-2">
        <Jersey p={d.mine} teamId={myTeam} home={myHome} size={54} />
        {side(d.mine)}
        {side(d.theirs, true)}
        <Jersey p={d.theirs} teamId={rival} home={!myHome} size={54} />
      </div>
      <div className="space-y-1.5">
        {d.rows.map(({ skill, a, b }) => (
          <div key={skill} className="flex items-center gap-1.5 text-[13px]">
            <span className="w-[30px] flex justify-end"><WinNum v={a} win={a > b} color={ca} /></span>
            <DuelBar v={a} other={b} color={ca} />
            <WinLabel a={a} b={b} ca={ca} cb={cb} className="w-[100px] text-[12.5px] whitespace-nowrap">{t(SKILL_CHIP[skill])}</WinLabel>
            <DuelBar v={b} other={a} color={cb} right />
            <span className="w-[30px] flex justify-start"><WinNum v={b} win={b > a} color={cb} right /></span>
          </div>
        ))}
      </div>
      <div className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-[13px] text-slate-700 leading-snug">{tip(d)}</div>
      <p className="mt-1.5 text-[11px] text-slate-500 leading-snug">
        {t('The best player of each starting five. Percentile against the real {season} league.', { season })}
      </p>
    </section>
  );
}

/** Compact duel for the Agenda card. */
function StarDuelStrip({ d, myTeam, rival, myHome }: { d: StarDuel; myTeam: string; rival: string; myHome: boolean }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const ca = getLook(myTeam)?.primary ?? '#334155';
  const cb = getLook(rival)?.primary ?? '#334155';
  const side = (p: PlayerProfile, right?: boolean) => (
    <div className={`min-w-0 flex-1 leading-tight ${right ? 'text-right' : ''}`}>
      <div className="text-[14px] font-bold text-slate-900 truncate">
        {lastName(p)}
      </div>
      <div className="text-[11px] text-slate-500 tabular-nums">{t('{pts} pts', { pts: p.pts.toFixed(1) })}</div>
    </div>
  );
  return (
    <div className="px-3 pt-2.5 pb-1">
      <div
        className="flex items-center gap-2 rounded-xl px-2.5 py-2"
        style={{ background: `linear-gradient(90deg, ${ca}22, transparent 45%, transparent 55%, ${cb}22)` }}
        aria-label={t('Star duel')}
      >
        <Jersey p={d.mine} teamId={myTeam} home={myHome} size={40} />
        {side(d.mine)}
        <div className="text-center text-[10px] font-extrabold uppercase leading-tight text-brand-ink shrink-0">
          ⭐
          <br />
          {t('Duel')}
        </div>
        {side(d.theirs, true)}
        <Jersey p={d.theirs} teamId={rival} home={!myHome} size={40} />
      </div>
    </div>
  );
}

/** Under the score of the Agenda card: the full preview, in your team's colour, and noting the result. */
function CardActions({ onPreview, played, onNote, note }: { onPreview?: () => void; /** The game has its report to read. */ played?: boolean; onNote: () => void; note: ReactNode }) {
  const { t } = usePrefs();
  return (
    <div className="flex gap-2 px-3 pt-3 pb-1">
      {onPreview && (
        <button type="button" onClick={onPreview} className="flex-[1.2] min-w-0 min-h-[46px] rounded-lg bg-brand-orange px-1.5 text-[#fff] text-[14.5px] max-[359px]:text-[13.5px] font-bold leading-tight cursor-pointer inline-flex items-center justify-center gap-1">
          {t(played ? 'Read the report' : 'Full preview')}
          <ChevronRight className="w-4 h-4 shrink-0 max-[359px]:hidden" />
        </button>
      )}
      <button type="button" onClick={onNote} className="flex-1 min-w-0 min-h-[46px] rounded-lg border border-slate-300 px-1.5 text-slate-900 text-[13.5px] font-semibold leading-tight cursor-pointer inline-flex items-center justify-center gap-1.5 hover:border-slate-400">
        {note}
      </button>
    </div>
  );
}

/** Your next game of the series with the result button, and the other series below (Agenda, in the playoffs). */
function PlayoffCard({ m, onOpen, onSetDay, onOpenSeasons }: {
  m: ReturnType<typeof useMatchup>;
  onOpen: () => void;
  onSetDay?: (day: string) => void;
  onOpenSeasons?: () => void;
}) {
  const { t } = usePrefs();
  const fmt = useDateFmt();
  const text = useSeriesText(m.season);
  const { run, bracket, rows, typed, seedsByHand, saveSeries, savePlayIn } = m.playoffs;
  const [open, setOpen] = useState<{ key: string; noting?: boolean } | null>(null);
  if (!run || !bracket || !m.myTeam) return null;
  const shown = open && [...bracket.rounds.W.flat(), ...bracket.rounds.E.flat(), bracket.final].find((s) => s.key === open.key && s.a && s.b);
  const openSeries = (s: Series) => setOpen({ key: s.key });
  const { next, series } = run;
  return (
    <JerseySeason.Provider value={m.season}>
      {next && series && run.rival ? (
        <section className="mt-2.5 rounded-2xl border border-slate-200 bg-white overflow-hidden" aria-label={text.title(series)}>
          <MatchHeader
            season={m.season}
            myTeam={m.myTeam}
            rival={run.rival}
            mine={m.mine}
            theirs={m.theirs}
            myRecord={m.record}
            playoffRecordOf={m.playoffs.recordOf}
            label={`${t('Game {n}', { n: next.n })} · ${next.day === m.day ? t('Today') : fmt(next.day, { day: 'numeric', month: 'short' })}`}
            day={next.day}
            game={next.game}
            games={m.games}
            series={{ n: next.n, wins: run.score, need: series.need, round: series.round, score: true }}
            action={
              <button type="button" onClick={openBracket}>
                {t('Bracket')}
                <ChevronRight />
              </button>
            }
          />
          <CardActions
            onPreview={m.data ? onOpen : undefined}
            onNote={() => setOpen({ key: series.key, noting: true })}
            note={t('Note game {n}', { n: next.n })}
          />
          <SeriesStrip run={run} season={m.season} nextLabel={next.day === m.day ? t('Today') : fmt(next.day, { day: 'numeric', month: 'numeric' })} onOpen={() => openSeries(series)} />
          {next.n === 1 && series.round === 1 && !seedsByHand && (
            <p className="px-3 pb-2.5 text-[12px] leading-snug text-slate-500">
              {t('Rival according to your standings.')}{' '}
              <button type="button" onClick={openBracket} className="font-semibold underline underline-offset-2 cursor-pointer">
                {t('Not this one? Correct the seeds')}
              </button>
            </p>
          )}
          {m.data && (
            <>
              {m.duel && <StarDuelStrip d={m.duel} myTeam={m.myTeam} rival={run.rival} myHome={!next.game.away} />}
              <MatchupStrip mine={m.mine} theirs={m.theirs} myTeam={m.myTeam} rival={run.rival} onOpen={onOpen} />
              {m.keys[0] && (
                <div className="px-3 py-1 border-t border-slate-100 bg-slate-50">
                  <KeyLine k={m.keys[0]} />
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <RunCard run={run} bracket={bracket} season={m.season} myTeam={m.myTeam} onPlayIn={savePlayIn} onOpenSeries={openSeries} onOpenSeasons={onOpenSeasons} />
      )}
      {run.stage !== 'unknown' && <OtherSeries run={run} bracket={bracket} season={m.season} myTeam={m.myTeam} onOpen={openSeries} />}
      {shown && (
        <SeriesSheet
          key={shown.key}
          s={shown}
          bracket={bracket}
          season={m.season}
          myTeam={m.myTeam}
          rows={rows}
          agendaDay={m.day}
          typed={typed(shown)}
          noting={open?.noting}
          onScore={(x, y) => saveSeries(shown, x, y)}
          onDay={(d) => d > m.day && onSetDay?.(d)}
          onClose={() => setOpen(null)}
        />
      )}
    </JerseySeason.Provider>
  );
}

/** Your game on a day you are only looking at (Agenda): its headline, the score and what to read of it. */
export function DayGameCard({ state, day, onOpen, onSetDay }: { state: LeagueLedgerState; day: string; onOpen: () => void; onSetDay?: (day: string) => void }) {
  const { t } = usePrefs();
  const m = useMatchup(state, day, onSetDay);
  const special = useSpecialGame(m);
  const [scoring, setScoring] = useState(false);
  const [editing, setEditing] = useState(false);
  if (!m.myTeam || day < m.from || day > m.to) return null;
  if (!m.data || !m.rival || m.focus !== day || !m.game) {
    const coming = m.playoffs.run?.upcoming.find((g) => g.day === day);
    if (coming && !coming.game) {
      return <p className="mt-2.5 px-1 text-[13.5px] text-slate-600"><b className="text-slate-900">{t('Playoffs')}</b> · {t('To be decided')}{!coming.sure && ` · ${t('If needed')}`}</p>;
    }
    // Only when your calendar is there to say so.
    return m.games.length > 0 && day < postseasonStart(m.season) && !m.allGames[day] ? <p className="mt-2.5 px-1 text-[13.5px] text-slate-500">{t('You do not play that day.')}</p> : null;
  }
  const { run } = m.playoffs;
  const next = run?.next?.day === day && run.series ? { n: run.next.n, wins: run.score, need: run.series.need, round: run.series.round } : undefined;
  return (
    <section className="gd-bare mt-2.5 rounded-2xl border border-slate-200 bg-white overflow-hidden" aria-label="Game Day">
      <MatchHeader
        season={m.season}
        myTeam={m.myTeam}
        rival={m.rival}
        mine={m.mine}
        theirs={m.theirs}
        myRecord={m.record}
        playoffRecordOf={m.playoffs.recordOf}
        special={special}
        h2h={m.h2h}
        day={day}
        game={m.game}
        games={m.games}
        series={next}
      />
      <div className="pb-2">
        <CardActions
          onPreview={onOpen}
          played={Boolean(m.game.result)}
          onNote={() => (m.allGames[day] ? setScoring(true) : setEditing(true))}
          note={<><Pencil className="w-4 h-4 shrink-0" />{t(m.game.result ? 'Change' : 'Result')}</>}
        />
      </div>
      {scoring && (
        <ScoreSheet
          day={day}
          games={m.games}
          myTeam={m.myTeam}
          onSave={m.setGame}
          onEditGame={() => {
            setScoring(false);
            setEditing(true);
          }}
          onClose={() => setScoring(false)}
        />
      )}
      {editing && (
        <GameEditor
          day={day}
          game={m.game}
          season={m.season}
          myTeam={m.myTeam}
          onSave={(g) => {
            m.setGame(day, g);
            setEditing(false);
          }}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}

export function GameDayCard({ state, onOpen, onOpenCalendar, onSetDay, onAdvance, onOpenSeasons, between }: {
  state: LeagueLedgerState;
  onOpen: () => void;
  onOpenCalendar?: () => void;
  onSetDay?: (day: string) => void;
  /** Moves your save to the day of the game. */
  onAdvance?: (day: string) => void;
  onOpenSeasons?: () => void;
  /** The rest of the league that day (phones): after the game and before its details. */
  between?: ReactNode;
}) {
  const openCalendar = onOpenCalendar ?? onOpen;
  const { t } = usePrefs();
  const m = useMatchup(state, null, onSetDay);
  const special = useSpecialGame(m);
  const dayLabel = useDayLabel();
  const [editing, setEditing] = useState<string | true | false>(false);
  const [scoring, setScoring] = useState<string | null>(null);
  // Without standings to know your rival, a playoff game you put in the calendar shows as any other.
  const run = m.playoffs.run;
  if (run && !(run.stage === 'unknown' && m.data && m.rival && m.focus && m.focus >= postseasonStart(m.season))) {
    return <PlayoffCard m={m} onOpen={onOpen} onSetDay={onSetDay} onOpenSeasons={onOpenSeasons} />;
  }
  if (!gameDayAvailable(ERA.id, m.season) || !m.data) return between;
  // With no games, the card that asks for your calendar says it all.
  if (ownCalendar(ERA.id, m.season) && m.myTeam && !m.games.length) return between;

  const editDay = editing === true ? m.day : editing || null;
  const editor = m.myTeam && (
    <>
      {editDay && (
        <GameEditor
          day={editDay}
          game={m.allGames[editDay]}
          season={m.season}
          myTeam={m.myTeam}
          onSave={(g) => {
            m.setGame(editDay, g);
            setEditing(false);
          }}
          onClose={() => setEditing(false)}
        />
      )}
      {scoring && (
        <ScoreSheet
          day={scoring}
          games={m.games}
          myTeam={m.myTeam}
          onSave={m.setGame}
          onEditGame={(d) => {
            setScoring(null);
            setEditing(d);
          }}
          onClose={() => setScoring(null)}
        />
      )}
    </>
  );

  // Not ready yet: pick your team, then note your games.
  if (!m.myTeam || !m.rival || !m.focus || !m.game) {
    return (
      <>
      <section className="mt-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5" aria-label="Game Day">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-brand-navy text-[15px] inline-flex items-center justify-center shrink-0" aria-hidden="true">🏀</span>
          <p className="flex-1 min-w-0 text-[13px] leading-snug text-slate-900">
            <b>Game Day</b>
            <br />
            <span className="text-slate-600">
              {m.myTeam
                ? t('Note your games in the calendar to see your next rival: both starting fives and their strengths.')
                : t('Pick your team to preview your games.')}
            </span>
          </p>
        </div>
        <div className="flex gap-2 mt-2">
          {m.myTeam ? (
            <>
              <button type="button" onClick={() => setEditing(true)} className="flex-1 min-h-9 px-3 rounded-lg bg-brand-navy text-[#fff] text-[13px] font-bold cursor-pointer">
                {t("Today's game")}
              </button>
              <button type="button" onClick={openCalendar} className="flex-1 min-h-9 px-3 rounded-lg border border-slate-200 text-[13px] font-semibold text-slate-900 cursor-pointer inline-flex items-center justify-center gap-1.5">
                <CalendarDays className="w-4 h-4" />
                {t('Calendar')}
              </button>
            </>
          ) : (
            <button type="button" onClick={m.openMyTeamPicker} className="min-h-9 px-3 rounded-lg bg-brand-navy text-[#fff] text-[13px] font-bold cursor-pointer">
              {t('Your team')}
            </button>
          )}
        </div>
        {editor}
      </section>
      {between}
      </>
    );
  }

  const { focus } = m;
  const details = (
    <>
      {m.duel && <StarDuelStrip d={m.duel} myTeam={m.myTeam} rival={m.rival} myHome={!m.game.away} />}
      <MatchupStrip mine={m.mine} theirs={m.theirs} myTeam={m.myTeam} rival={m.rival} onOpen={onOpen} />
      {m.keys[0] && (
        <div className="px-3 py-1 border-t border-slate-100 bg-slate-50">
          <KeyLine k={m.keys[0]} />
        </div>
      )}
      <Upcoming list={m.upcoming} />
    </>
  );
  return (
    <JerseySeason.Provider value={m.season}>
    <section className="gd-bare mt-2.5 rounded-2xl border border-slate-200 bg-white overflow-hidden" aria-label="Game Day">
      <MatchHeader
        season={m.season}
        myTeam={m.myTeam}
        rival={m.rival}
        mine={m.mine}
        theirs={m.theirs}
        myRecord={m.record}
        playoffRecordOf={m.playoffs.recordOf}
        special={special}
        h2h={m.h2h}
        label={focus === m.day ? undefined : dayLabel(focus, m.day)}
        action={onAdvance && focus > m.day && (
          <button type="button" onClick={() => onAdvance(focus)}>
            {t('Advance to that day')}
            <ChevronRight />
          </button>
        )}
        day={m.focus}
        game={m.game}
        games={m.games}
      />
      <CardActions
        onPreview={onOpen}
        played={Boolean(m.game.result)}
        onNote={() => setScoring(m.focus)}
        note={<><Pencil className="w-4 h-4 shrink-0" />{t(m.game.result ? 'Change' : 'Result')}</>}
      />
      {between ? <div className="pb-2" /> : details}
      {editor}
    </section>
    {between}
    {between && (
      <section className="mt-2.5 rounded-2xl border border-slate-200 bg-white overflow-hidden" aria-label={t('Game preview')}>
        {details}
      </section>
    )}
    </JerseySeason.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* B · Full preview page, with your schedule                           */
/* ------------------------------------------------------------------ */

function OvrEditor({ p, onSave, onClose }: { p: PlayerProfile; onSave: (v: number | null) => void; onClose: () => void }) {
  const { t } = usePrefs();
  const [value, setValue] = useState(String(p.ovr));
  const commit = () => {
    const n = Number(value);
    onSave(Number.isFinite(n) && n > 0 ? n : null);
    onClose();
  };
  return (
    <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2 flex flex-wrap items-center gap-2 text-[12.5px]">
      <span className="text-slate-600">{t('OVR of {name} in your 2K', { name: p.player.name })}</span>
      <input
        type="number"
        inputMode="numeric"
        min={40}
        max={99}
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="w-16 h-8 rounded-md border border-slate-300 bg-white px-2 text-slate-900 tabular-nums"
      />
      <button type="button" onClick={commit} className="h-8 px-3 rounded-md bg-brand-navy text-[#fff] font-bold cursor-pointer">{t('Save')}</button>
      {p.ovrFromUser && (
        <button type="button" onClick={() => { onSave(null); onClose(); }} className="h-8 px-2 text-slate-500 underline cursor-pointer">
          {t('Use the estimate')}
        </button>
      )}
    </div>
  );
}

/** «For Pippen (injured)»: this starter covers an injured teammate you noted in the roster. */
function Replaces({ p }: { p: PlayerProfile }) {
  const { t } = usePrefs();
  if (!p.replaces) return null;
  const name = p.replaces.name.split(' ').slice(1).join(' ') || p.replaces.name;
  return (
    <div className="text-[11px] font-semibold text-red-700 truncate" title={t('Starts for {player} (injured)', { player: p.replaces.name })}>
      <Cross className="inline w-3 h-3 -mt-0.5 mr-0.5" aria-hidden="true" />
      {t('For {player}', { player: name })}
    </div>
  );
}

/** Team colour of each side of a matchup, and who wins it on OVR (null when level). */
export function useMatchupColors(myTeam: string, rival: string) {
  const { getLook } = useTeamLook();
  const ca = getLook(myTeam)?.primary ?? '#334155';
  const look = getLook(rival);
  // Two red teams (Bulls vs 76ers) would look the same: the rival then takes its other colour, or slate.
  const cb = [look?.primary, look?.secondary, '#475569'].find((c): c is string => !!c && colorGap(c, ca) > 120 && luminance(c) < 0.6) ?? '#475569';
  return { ca, cb };
}
/** Rough distance between two #rrggbb colours (0 = same, ~440 = black vs white). */
function colorGap(x: string, y: string) {
  const rgb = (h: string) => {
    const n = parseInt(h.replace('#', '').slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [a, b] = [rgb(x), rgb(y)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
const winnerOf = (p: PlayerProfile, q: PlayerProfile): 'a' | 'b' | null => (p.ovr > q.ovr ? 'a' : q.ovr > p.ovr ? 'b' : null);
const onColor = (c: string) => (luminance(c) > 0.45 ? '#0f172a' : '#fff');

/**
 * Tug of war: a bar from the centre towards the side that wins, longer the bigger the gap
 * (a gap of `scale` or more fills that half).
 */
function TugBar({ a, b, ca, cb, scale, thin }: { a: number; b: number; ca: string; cb: string; scale: number; thin?: boolean }) {
  const w = a > b ? 'a' : b > a ? 'b' : null;
  const pct = w ? Math.min(50, (Math.abs(a - b) / scale) * 50 + 3) : 0;
  return (
    <div className={`relative ${thin ? 'h-2' : 'h-2.5'} rounded-full bg-slate-100`}>
      {w && (
        <div
          className="absolute inset-y-0 rounded-full"
          style={{ background: w === 'a' ? ca : cb, width: `${pct}%`, ...(w === 'a' ? { right: '50%' } : { left: '50%' }) }}
        />
      )}
      <div className="absolute -inset-y-[3px] left-1/2 w-[2px] -translate-x-1/2 bg-slate-400 rounded" />
    </div>
  );
}

/** «◀ Bulls · You win 3 of 5 matchups · Knicks ▶»: which way each bar pulls. */
function MatchupTally({ mine, theirs, myTeam, rival }: { mine: PlayerProfile[]; theirs: PlayerProfile[]; myTeam: string; rival: string }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const { ca, cb } = useMatchupColors(myTeam, rival);
  const pairs = mine.map((p, i) => [p, theirs[i]] as const).filter(([, q]) => q);
  const wins = pairs.filter(([p, q]) => p.ovr > q.ovr).length;
  return (
    <div className="flex items-center justify-between gap-2 text-[12px] text-slate-500 mt-1.5 mb-0.5">
      <span className="font-bold whitespace-nowrap truncate" style={{ color: ca }}>◀ {getLook(myTeam)?.name}</span>
      <span className="text-center">
        {t('You win')} <b className="tabular-nums" style={{ color: ca }}>{wins}</b> {t('of {n} matchups', { n: pairs.length })}
      </span>
      <span className="font-bold whitespace-nowrap truncate" style={{ color: cb }}>{getLook(rival)?.name} ▶</span>
    </div>
  );
}

/** One side of a matchup's top line: jersey, OVR (filled in the team colour when he wins) and name. */
function DuelName({ p, teamId, home, win, color, right, onEdit }: {
  p: PlayerProfile;
  teamId: string;
  home: boolean;
  win: boolean;
  color: string;
  right?: boolean;
  onEdit: () => void;
}) {
  const { t } = usePrefs();
  return (
    <div className={`min-w-0 flex items-center gap-1.5 sm:gap-2 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <span className="sm:hidden max-[379px]:hidden shrink-0"><Jersey p={p} teamId={teamId} home={home} size={26} /></span>
      <span className="hidden sm:block shrink-0"><Jersey p={p} teamId={teamId} home={home} size={32} /></span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEdit();
        }}
        className={`inline-flex items-center justify-center min-w-[30px] h-[24px] px-1 rounded-md text-[13.5px] font-extrabold tabular-nums shrink-0 cursor-pointer ${
          win ? '' : 'border-[1.5px] border-slate-300 bg-white text-slate-600'
        } ${p.ovrFromUser ? 'ring-2 ring-brand-orange ring-offset-1' : ''}`}
        style={win ? { backgroundColor: color, color: onColor(color) } : undefined}
        title={p.ovrFromUser ? t('OVR from your 2K · tap to change') : t('Estimated OVR · tap to type the one in your 2K')}
      >
        {p.ovr}
      </button>
      <div className="min-w-0">
        <b className={`block truncate leading-tight text-[13.5px] sm:text-[14.5px] ${win ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-500'}`} title={p.player.name}>
          <span className="sm:hidden">{lastName(p)}</span>
          <span className="hidden sm:inline">{p.player.name}</span>
        </b>
        <Replaces p={p} />
      </div>
    </div>
  );
}

/** What to do in this matchup: use your player's best edge, or stop the rival's. */
function useMatchupTip() {
  const { t } = usePrefs();
  return (d: StarDuel, winner: 'a' | 'b' | null) => {
    const edge = d.edge && t(EDGE_TIP[d.edge], { name: lastName(d.mine) });
    const danger = d.danger && t(DANGER_TIP[d.danger], { name: lastName(d.theirs) });
    return (winner === 'b' ? danger || edge : edge || danger) || '';
  };
}

function Duel({ p, q, onSetOvr, myTeam, rival, myHome, open, onToggle }: {
  p: PlayerProfile;
  q: PlayerProfile;
  onSetOvr: (id: string, v: number | null) => void;
  myTeam: string;
  rival: string;
  myHome: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const { t } = usePrefs();
  const [editing, setEditing] = useState<PlayerProfile | null>(null);
  const { ca, cb } = useMatchupColors(myTeam, rival);
  const tipOf = useMatchupTip();
  const w = winnerOf(p, q);
  const wc = w === 'a' ? ca : w === 'b' ? cb : '#64748b';
  const duel = useMemo(() => pairDuel(p, q), [p, q]);
  const tip = tipOf(duel, w);
  // The skills that matter in this matchup: the five where either player stands out most.
  const rows = useMemo(() => [...duel.rows].sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b)).slice(0, 5), [duel]);
  return (
    <li className="py-2 border-t border-slate-100 first:border-t-0">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className="cursor-pointer"
        title={t('Tap to compare them skill by skill')}
      >
        <div className="grid grid-cols-[1fr_auto_1fr] gap-1.5 items-center">
          <DuelName p={p} teamId={myTeam} home={myHome} win={w === 'a'} color={ca} onEdit={() => setEditing(editing === p ? null : p)} />
          <span className="font-condensed text-[12.5px] font-extrabold text-[#fff] bg-slate-400 rounded-[5px] px-1.5 py-0.5 leading-none">{slotOf(p)}</span>
          <DuelName p={q} teamId={rival} home={!myHome} win={w === 'b'} color={cb} right onEdit={() => setEditing(editing === q ? null : q)} />
        </div>
        <div className="mt-2 mb-1">
          <TugBar a={p.ovr} b={q.ovr} ca={ca} cb={cb} scale={22} />
        </div>
        <div className="flex items-start gap-1.5">
          <p className="flex-1 text-center text-[12px] leading-snug text-slate-600">
            <b className="tabular-nums" style={{ color: wc }}>
              {w ? `+${Math.abs(p.ovr - q.ovr)} ${lastName(w === 'a' ? p : q)}` : t('Even')}
            </b>
            {tip && <> · {tip}</>}
          </p>
          <ChevronDown className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </div>
      </div>
      {editing && <OvrEditor key={editing.player.id} p={editing} onSave={(v) => onSetOvr(editing.player.id, v)} onClose={() => setEditing(null)} />}
      {open && (
        <div className="mt-1.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0"><Chips p={p} /></div>
            <div className="min-w-0"><Chips p={q} align="end" /></div>
          </div>
          <div className="mt-1.5 rounded-xl bg-slate-50 px-2.5 py-2 space-y-1.5">
            {rows.map(({ skill, a, b }) => (
              <div key={skill} className="grid grid-cols-[76px_24px_1fr_24px] sm:grid-cols-[110px_28px_1fr_28px] gap-1.5 items-center text-[12px]">
                <span className="font-semibold text-slate-700 truncate">{t(SKILL_CHIP[skill])}</span>
                <b className="text-right tabular-nums" style={{ color: a > b ? ca : '#94a3b8' }}>{a}</b>
                <TugBar a={a} b={b} ca={ca} cb={cb} scale={40} thin />
                <b className="tabular-nums" style={{ color: b > a ? cb : '#94a3b8' }}>{b}</b>
              </div>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

/** The five matchups at a glance for the Agenda card: a small tug of war per position. */
function MatchupStrip({ mine, theirs, myTeam, rival, onOpen }: { mine: PlayerProfile[]; theirs: PlayerProfile[]; myTeam: string; rival: string; onOpen: () => void }) {
  const { t } = usePrefs();
  const { ca, cb } = useMatchupColors(myTeam, rival);
  const pairs = mine.map((p, i) => [p, theirs[i]] as const).filter(([, q]) => q);
  if (!pairs.length) return null;
  const wins = pairs.filter(([p, q]) => p.ovr > q.ovr).length;
  const losses = pairs.filter(([p, q]) => q.ovr > p.ovr).length;
  return (
    <button type="button" onClick={onOpen} className="block w-full text-left px-3 pt-2 pb-2.5 cursor-pointer" aria-label={t('Matchups by position')}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">{t('Matchups by position')}</span>
        <span className="text-[12px] text-slate-600 whitespace-nowrap">
          {t('You win')} <b className="tabular-nums" style={{ color: ca }}>{wins}</b>-{losses}
        </span>
      </div>
      <div className="space-y-1">
        {pairs.map(([p, q]) => {
          const w = winnerOf(p, q);
          return (
            <div key={p.player.id} className="grid grid-cols-[minmax(0,1fr)_24px_26px_minmax(56px,1.3fr)_24px_minmax(0,1fr)] gap-1.5 items-center text-[12px]">
              <span className={`text-right truncate ${w === 'a' ? 'font-bold text-slate-900' : 'text-slate-400'}`} title={p.player.name}>{lastName(p)}</span>
              <b className="text-right tabular-nums" style={{ color: w === 'a' ? ca : '#94a3b8' }}>{p.ovr}</b>
              <span className="font-condensed text-[11px] font-extrabold text-[#fff] bg-slate-400 rounded px-0.5 text-center leading-[15px]">{slotOf(p)}</span>
              <TugBar a={p.ovr} b={q.ovr} ca={ca} cb={cb} scale={22} thin />
              <b className="tabular-nums" style={{ color: w === 'b' ? cb : '#94a3b8' }}>{q.ovr}</b>
              <span className={`truncate ${w === 'b' ? 'font-bold text-slate-900' : 'text-slate-400'}`} title={q.player.name}>{lastName(q)}</span>
            </div>
          );
        })}
      </div>
    </button>
  );
}

export function GameDayPage({ state, focusDay, onBack, onSetDay, onMovePlayer }: {
  state: LeagueLedgerState;
  /** Opens on the game of that day instead of the next one. */
  focusDay?: string;
  onBack: () => void;
  onSetDay: (day: string | null) => void;
  /** Release a player from his team and sign him with another (a move of your save the app missed). */
  onMovePlayer?: MovePlayer;
}) {
  const { t, seasonShort } = usePrefs();
  const { getLook } = useTeamLook();
  const [selected, setSelected] = useState<string | null>(focusDay ?? null);
  const m = useMatchup(state, selected, onSetDay);
  const special = useSpecialGame(m);
  const fmt = useDateFmt();
  const [openDuel, setOpenDuel] = useState<string | null>(null);
  // The Agenda moved to another day (beside this page on PCs and landscape tablets, or from
  // the calendar): drop the game picked by hand so the preview follows the next game again.
  const [shownDay, setShownDay] = useState(m.day);
  if (shownDay !== m.day) {
    setShownDay(m.day);
    setSelected(null);
  }
  const dayLabel = useDayLabel();
  const [editDay, setEditDay] = useState<string | null>(null);
  const [scoreDay, setScoreDay] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const available = gameDayAvailable(ERA.id, m.season);

  const back = (
    <button type="button" onClick={onBack} className="lg:hidden inline-flex items-center gap-1 text-[13px] text-slate-500 hover:text-slate-900 cursor-pointer mb-2">
      <ChevronLeft className="w-4 h-4" />
      {t('Agenda')}
    </button>
  );
  const title = (
    <header className="mb-3">
      <div className="text-xs font-medium text-slate-500 mb-1">
        {t(ERA.name)}
        {!isCurrentSeason(m.season) && (
          <>
            {' '}
            · <span className="tabular-nums">{seasonShort(m.season)}</span>
          </>
        )}
      </div>
      <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Game Day</h1>
    </header>
  );

  if (!available || !m.data || !m.myTeam) {
    return (
      <div className="max-w-2xl lg:mx-auto">
        {back}
        {title}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-[14px] text-slate-700">
          {!available
            ? t('Game Day is only ready for the first season of the Jordan Era (1991-92) for now.')
            : t('Pick your team to preview your games.')}
          {available && (
            <button type="button" onClick={m.openMyTeamPicker} className="mt-3 flex min-h-10 px-4 rounded-lg bg-brand-navy text-[#fff] text-[13.5px] font-bold cursor-pointer items-center">
              {t('Your team')}
            </button>
          )}
        </div>
      </div>
    );
  }

  const myTeam = m.myTeam;
  const editor = (
    <>
      {editDay && (
        <GameEditor
          day={editDay}
          game={m.allGames[editDay] ?? (editDay === m.focus ? m.game : undefined)}
          season={m.season}
          myTeam={myTeam}
          onSave={(g) => {
            m.setGame(editDay, g);
            setSelected(g ? editDay : null);
            setEditDay(null);
          }}
          onClose={() => setEditDay(null)}
        />
      )}
      {scoreDay && (
        <ScoreSheet
          day={scoreDay}
          // The next playoff game may not be in the calendar yet.
          games={m.game && scoreDay === m.focus && !m.allGames[scoreDay] ? [...m.games, [scoreDay, m.game]] : m.games}
          myTeam={myTeam}
          onSave={(d, g) => {
            m.setGame(d, g);
            setSelected(d);
          }}
          onEditGame={(d) => {
            setScoreDay(null);
            setEditDay(d);
          }}
          onClose={() => setScoreDay(null)}
        />
      )}
    </>
  );

  const [dnaOpen, toggleDna] = useFold('ui-game-day-dna-open');
  const calendarSheet = (
    <>
      {calendarOpen && (
        <SeasonCalendarSheet
          state={state}
          onSetDay={(d) => {
            setSelected(null);
            onSetDay(d);
          }}
          onClose={() => setCalendarOpen(false)}
        />
      )}
    </>
  );

  if (!m.rival || !m.focus || !m.game) {
    return (
      <div className="max-w-2xl lg:mx-auto">
        {back}
        {title}
        <GamesStrip m={m} selected={m.focus} onSelect={setSelected} onOpenCalendar={() => setCalendarOpen(true)} />
        {calendarSheet}
        <UploadSchedule key={`${m.season}-${m.myTeam}`} state={state} onSetDay={onSetDay} onMovePlayer={onMovePlayer} onOpenCalendar={() => setCalendarOpen(true)} />
        {m.playoffs.run ? (
          <PlayoffCard m={m} onOpen={onBack} onSetDay={onSetDay} />
        ) : (!ownCalendar(ERA.id, m.season) || m.games.length > 0) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-[14px] text-slate-700 mb-6">
          {t('Open the calendar to note your games. The preview of your next game shows up here.')}
        </div>
        )}
        {editor}
      </div>
    );
  }

  const dnaMine = teamDna(m.mine);
  const dnaTheirs = teamDna(m.theirs);
  const myColor = getLook(m.myTeam)?.primary ?? '#64748b';
  const theirColor = getLook(m.rival)?.primary ?? '#94a3b8';
  const sectionTitle = 'font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500';
  const focus = m.focus;
  const { run } = m.playoffs;
  /** Which game of your series this is, played or next (0 = none). */
  const gameN = run?.upcoming.find((g) => g.day === focus)?.n ?? (run?.played.findIndex(([d]) => d === focus) ?? -1) + 1;
  const series = run?.next?.day === focus && run.series ? { n: run.next.n, wins: run.score, need: run.series.need, round: run.series.round } : undefined;

  // The arrows go through your playoffs up to the next game, or through the games in your calendar.
  const next = run?.series && run.next?.day;
  const days = next ? [...m.games.filter(([d, g]) => g.result && d >= playoffsStart(m.season) && d < next).map(([d]) => d), next] : m.games.map(([d]) => d);
  const before = days.filter((d) => d < focus).pop();
  const after = days.find((d) => d > focus);
  const arrow = 'w-9 max-[359px]:w-7 h-11 inline-flex items-center justify-center text-slate-900 cursor-pointer disabled:text-slate-300 disabled:cursor-default shrink-0';

  return (
    <JerseySeason.Provider value={m.season}>
    <div className="max-w-2xl lg:mx-auto">
      <header className="-mt-2 lg:mt-0 mb-1.5 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="min-w-0">
          <button type="button" onClick={onBack} className="lg:hidden inline-flex min-h-11 items-center gap-0.5 text-[13.5px] text-slate-600 hover:text-slate-900 cursor-pointer">
            <ChevronLeft className="w-4 h-4" />
            {t('Agenda')}
          </button>
          <h1 className="max-lg:sr-only font-display text-2xl font-bold tracking-tight text-slate-900">Game Day</h1>
        </div>
        <div className="flex items-center">
          <button type="button" disabled={!before} onClick={() => before && setSelected(before)} aria-label={t('Previous game')} className={arrow}>
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span aria-live="polite" className="min-w-[104px] max-[359px]:min-w-0 text-center font-condensed text-[18px] font-bold text-slate-900 whitespace-nowrap first-letter:uppercase">
            {gameN && run?.series ? t('Game {n} of {total}', { n: gameN, total: run.series.need * 2 - 1 }) : dayLabel(focus, m.day)}
          </span>
          <button type="button" disabled={!after} onClick={() => after && setSelected(after)} aria-label={t('Next game')} className={arrow}>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
        <button type="button" onClick={() => setCalendarOpen(true)} aria-label={t('Calendar')} title={t('Calendar')} className="justify-self-end w-11 h-11 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer">
          <CalendarDays className="w-5 h-5" />
        </button>
      </header>
      {calendarSheet}
      <section className="gd-bare rounded-2xl overflow-hidden border border-slate-200 mb-3" aria-label={t('Game preview')}>
        <MatchHeader
          season={m.season}
          myTeam={m.myTeam}
          rival={m.rival}
          mine={m.mine}
          theirs={m.theirs}
          myRecord={m.record}
          playoffRecordOf={m.playoffs.recordOf}
          special={special}
          h2h={m.h2h}
          // The bar above says the day, except in the playoffs, where it counts the games of the series.
          label={gameN && focus !== m.day ? `${t('Game {n}', { n: gameN })} · ${dayLabel(focus, m.day)}` : undefined}
          day={focus}
          game={m.game}
          games={m.games}
          series={series}
          below={gameN > 0 && run && (
            <div className="border-b border-slate-200">
              <SeriesStrip
                run={run}
                season={m.season}
                nextLabel={run.next && (run.next.day === m.day ? t('Today') : fmt(run.next.day, { day: 'numeric', month: 'numeric' }))}
                selected={focus}
                onPick={setSelected}
              />
            </div>
          )}
          onScore={() => setScoreDay(focus)}
        />
      </section>

      <GameNews m={m} state={state} />

      {m.game.result && m.allGames[focus] && <GameStatsCard key={focus} game={m.game} myTeam={m.myTeam} season={m.season} rosters={m.rosters} onSave={(stats, box) => m.setStats(focus, stats, box)} />}

      {m.duel && m.rival && <StarDuelCard d={m.duel} myTeam={m.myTeam} rival={m.rival} season={statsSeason(m.data)} myHome={!m.game.away} />}

      <section className={`rounded-2xl border border-slate-200 bg-white px-3.5 mb-3 ${dnaOpen ? 'py-3' : 'py-1.5'}`} aria-label={t('Starting five DNA')}>
        <button type="button" onClick={toggleDna} aria-expanded={dnaOpen} className="w-full flex items-center gap-2 min-h-8 cursor-pointer text-left">
          <h2 className={`${sectionTitle} flex-1`}>{t('Starting five DNA')}</h2>
          {!dnaOpen && (
            <span className="text-[12px] text-slate-600 whitespace-nowrap">
              {t('{a}-{b} in categories', { a: DNA_SKILLS.filter((k) => dnaMine[k] > dnaTheirs[k]).length, b: DNA_SKILLS.filter((k) => dnaTheirs[k] > dnaMine[k]).length })}
            </span>
          )}
          <span className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-slate-700 shrink-0">
            {dnaOpen ? t('Fold') : t('Open')}
            <ChevronDown className={`w-4 h-4 transition-transform ${dnaOpen ? 'rotate-180' : ''}`} />
          </span>
        </button>
        {dnaOpen && (
        <>
        <ul className="mt-1.5">
          {DNA_SKILLS.map((k) => {
            const a = dnaMine[k];
            const b = dnaTheirs[k];
            const num = (v: number, win: boolean, color: string, right?: boolean) => <WinNum v={v} win={win} color={color} right={right} />;
            return (
              <li key={k} className="grid grid-cols-[30px_1fr_96px_1fr_30px] sm:grid-cols-[32px_1fr_120px_1fr_32px] items-center gap-1.5 my-1.5">
                {num(a, a > b, myColor)}
                <div className="h-2 rounded bg-slate-100 flex justify-end overflow-hidden">
                  <div className="h-full rounded" style={{ width: `${a}%`, backgroundColor: myColor, opacity: a >= b ? 1 : 0.3 }} />
                </div>
                <WinLabel a={a} b={b} ca={myColor} cb={theirColor} className="text-[11.5px]">{t(SKILL_LABEL[k])}</WinLabel>
                <div className="h-2 rounded bg-slate-100 overflow-hidden">
                  <div className="h-full rounded" style={{ width: `${b}%`, backgroundColor: theirColor, opacity: b >= a ? 1 : 0.3 }} />
                </div>
                {num(b, b > a, theirColor, true)}
              </li>
            );
          })}
        </ul>
        <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
          {t('Percentile against the real league in {season} (0–99), average of the starters. Paint, mid-range, threes and defense are estimates from Wikipedia averages.', { season: seasonShort(statsSeason(m.data)) })}
        </p>
        </>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white px-3.5 pt-3 pb-1 mb-3" aria-label={t('Matchups by position')}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={sectionTitle}>{t('Matchups by position')}</h2>
          <LineupPhotoButton m={m} onMovePlayer={onMovePlayer} />
        </div>
        <MatchupTally mine={m.mine} theirs={m.theirs} myTeam={m.myTeam!} rival={m.rival!} />
        <ul className="mt-1">
          {m.mine.map((p, i) =>
            m.theirs[i] ? (
              <Duel
                key={p.player.id}
                p={p}
                q={m.theirs[i]}
                onSetOvr={m.setOvr}
                myTeam={m.myTeam!}
                rival={m.rival!}
                myHome={!m.game!.away}
                open={openDuel === slotOf(p)}
                onToggle={() => setOpenDuel(openDuel === slotOf(p) ? null : slotOf(p))}
              />
            ) : null
          )}
        </ul>
        <p className="text-[11px] text-slate-400 pb-2 leading-snug flex items-start gap-1">
          <Pencil className="w-3 h-3 mt-0.5 shrink-0" />
          {t('OVR is estimated from real stats (the app has no 2K ratings). Tap it to type the one in your 2K.')} {t('Tap a matchup to compare them skill by skill.')}
        </p>
        <LineupNote m={m} />
      </section>

      {m.keys.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 mb-6" aria-label={t('Keys to the game')}>
          <h2 className={`${sectionTitle} mb-1`}>{t('Keys to the game')}</h2>
          {m.keys.map((k) => (
            <KeyLine key={k.text} k={k} />
          ))}
        </section>
      )}
      {editor}
    </div>
    </JerseySeason.Provider>
  );
}
