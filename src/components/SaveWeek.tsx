import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import '../teamHero.css';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import type { LeagueLedgerState } from '../types/nba';
import { addDays, agendaDateOf, agendaItems, daysBetween, isDecided, Milestone, seasonMilestones, seasonWindow } from '../utils/agenda';
import { type Game, useGameDaySaved } from '../utils/gameDay';
import { usePlayoffRun } from '../utils/playoffRun';
import { useDateFmt } from './GameDay';
import { PlayoffPath } from './PlayoffRun';
import { TeamCrest } from './TeamCrest';

const mondayOf = (day: string) => addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));

const NEXT_KEY: Record<Milestone['key'], string> = {
  draft: 'Draft night',
  freeAgency: 'Free agency',
  season: 'Season start',
  deadline: 'Trade deadline',
  playoffs: 'Playoffs',
  finals: 'Finals',
};

export interface SaveWeekProps {
  state: LeagueLedgerState;
  /** Day on screen: null until you say the one of your save. */
  shown: string | null;
  onShow: (day: string) => void;
  onOpenCalendar: (day?: string) => void;
}

/**
 * The one date of the home screen: the week of the day shown, with your games and their results. Picking a day
 * only shows it, here and in your league; the save moves with its own button (Agenda) or from the calendar.
 */
export function SaveWeek({ state, shown, onShow, onOpenCalendar }: SaveWeekProps) {
  const { t, showAllMoves, seasonLabel } = usePrefs();
  const fmt = useDateFmt();
  const { getLook } = useTeamLook();
  const { teamId: myTeam } = useMyTeam();
  const season = state.activeSeason;
  const today = agendaDateOf(state, season);
  const { games } = useGameDaySaved(ERA.id, myTeam ?? '').saved;
  const { run } = usePlayoffRun(season, today ?? null);
  const items = useMemo(() => agendaItems(state, season, showAllMoves), [state, season, showAllMoves]);
  const win = useMemo(() => seasonWindow(season, items), [season, items]);
  // The dot says there is something to do that day; once it is done or skipped, it goes away.
  const moveDays = useMemo(() => new Set(items.filter((i) => !isDecided(i.status)).map((i) => i.date.slice(0, 10))), [items]);

  if (!today || !shown) {
    return (
      <div className="wk-intro">
        <small>{seasonLabel(season)}</small>
        <b>{t('What day is your MyNBA save on?')}</b>
        <p>{t('Set it and you will see what already happened in the NBA by then, what is due today and what comes next.')}</p>
        <button type="button" onClick={() => onOpenCalendar()}>
          <CalendarDays className="w-4 h-4" />
          {t('Pick the day')}
        </button>
      </div>
    );
  }

  const monday = mondayOf(shown);
  const arrow = (step: 7 | -7) => {
    const to = addDays(shown, step);
    const Icon = step < 0 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        className="wk-arrow"
        disabled={step < 0 ? addDays(monday, -1) < win.start : addDays(monday, 7) > win.end}
        onClick={() => onShow(to < win.start ? win.start : to > win.end ? win.end : to)}
        aria-label={t(step < 0 ? 'Previous week' : 'Next week')}
      >
        <Icon className="w-5 h-5" />
      </button>
    );
  };
  const cell = (d: string) => {
    const game: Game | undefined = games[d] ?? (run?.next?.day === d ? run.next.game : undefined);
    const mine = game && game.rival !== myTeam ? game : undefined;
    const rival = mine && getLook(mine.rival, season);
    const place = mine && t(mine.away ? 'Away' : 'Home');
    const won = mine?.result && t(mine.result === 'W' ? 'W' : 'L');
    // Three-digit scores do not fit with the W on a phone: only the W or the L, and the score where there is room.
    const score = won && mine.score ? `${mine.score[0]}-${mine.score[1]}` : undefined;
    const moves = moveDays.has(d);
    const label = [
      d === today && t('Today'),
      fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }),
      mine && `${place}, ${rival?.name ?? mine.rival}`,
      won && [won, score].filter(Boolean).join(' '),
      moves && t('Real moves'),
    ].filter(Boolean).join(' · ');
    return (
      <button
        key={d}
        type="button"
        className={`wk-day ${d === shown ? 'on' : ''} ${d === today ? 'today' : ''}`}
        aria-pressed={d === shown}
        aria-label={label}
        disabled={d < win.start || d > win.end}
        onClick={() => onShow(d)}
      >
        <small>{d === today && !new URLSearchParams(location.search).get('v') ? t('Today') : fmt(d, { weekday: 'narrow' })}</small>
        <b>{Number(d.slice(8))}</b>
        {mine && (
          <span className={`wk-rival ${rival?.logo ? 'logo' : ''}`}>
            <TeamCrest teamId={mine.rival} size="sm" season={season} />
          </span>
        )}
        {mine && <span className="wk-note">{won ? <>{won}{score && <i> {score}</i>}</> : place}</span>}
        {moves && <i className="wk-moves" title={t('Real moves')} />}
      </button>
    );
  };

  const dates = seasonMilestones(season);
  const at = dates.findIndex((m) => m.date >= today);
  const next = dates[at];
  const from = dates[at - 1];
  const left = next ? daysBetween(today, next.date) : 0;
  const name = next && t(NEXT_KEY[next.key]);
  const v = new URLSearchParams(location.search).get('v');
  if (v) {
    const ROUNDS = ['First round', 'Semifinal', run?.conf === 'E' ? 'East Final' : 'West Final', 'Finals'];
    const at4 = run?.series ? run.series.round - 1 : 0;
    const goal = run?.path.length ? (
      <button type="button" className="wx-goal">
        <b className="wx-score">{run.score[0]}-{run.score[1]}</b>
        <span>{t(ROUNDS[at4])}</span>
        <span className="wx-pips">{ROUNDS.map((r, i) => <i key={r} className={i <= at4 ? 'on' : ''} />)}</span>
        <ChevronRight className="w-4 h-4" />
      </button>
    ) : next ? (
      <button type="button" className="wx-goal">
        <span>{name}</span>
        <b>{left} d</b>
        <ChevronRight className="w-4 h-4" />
      </button>
    ) : null;
    const g = games[shown];
    const r = g && getLook(g.rival, season);
    const week = <div className="wk-days">{Array.from({ length: 7 }, (_, i) => cell(addDays(monday, i)))}</div>;
    if (v[0] === 'b')
      return (
        <div className={`wk wx wx-b ${v === 'bo' ? 'open' : ''}`}>
          <div className="wx-line">
            <button type="button" className="wk-arrow"><ChevronLeft className="w-5 h-5" /></button>
            <button type="button" className="wx-day">
              <b>{shown === today ? t('Today') : fmt(shown, { weekday: 'short' })} {fmt(shown, { day: 'numeric', month: 'short' })}</b>
              {g && <span className="wk-rival logo"><TeamCrest teamId={g.rival} size="sm" season={season} /></span>}
              {g && <em>{g.result ? `${t(g.result)} ${g.score?.join('-') ?? ''}` : t(g.away ? 'Away' : 'Home')}</em>}
              {!g && r}
              <ChevronDown className="w-4 h-4" />
            </button>
            <button type="button" className="wk-arrow"><ChevronRight className="w-5 h-5" /></button>
          </div>
          {v === 'bo' && week}
          {v === 'bo' && <div className="wx-foot"><button type="button" className="wx-month"><CalendarDays className="w-4 h-4" />{fmt(shown, { month: 'short' })} {shown.slice(0, 4)}</button>{goal}</div>}
        </div>
      );
    return (
      <div className="wk wx wx-a">
        <div className="wk-top">
          <div className="wx-line">
            <div className="wx-nav">
              {arrow(-7)}
              <button type="button" className="wk-date">{fmt(shown, { month: 'short' })} {shown.slice(0, 4)}<ChevronDown className="w-4 h-4" /></button>
              {arrow(7)}
            </div>
            {goal}
          </div>
          {week}
        </div>
      </div>
    );
  }
  return (
    <div className="wk">
      <div className="wk-top">
        <div className="wk-month">
          {arrow(-7)}
          <button type="button" className="wk-date" onClick={() => onOpenCalendar(shown)} aria-label={`${t('Season calendar')}: ${fmt(shown, { day: 'numeric', month: 'long', year: 'numeric' })}`}>
            {fmt(shown, { month: 'short' })} {shown.slice(0, 4)}
            <ChevronDown className="w-4 h-4" />
          </button>
          {arrow(7)}
        </div>
        <div className="wk-days">{Array.from({ length: 7 }, (_, i) => cell(addDays(monday, i)))}</div>
      </div>
      {run?.path.length ? (
        <PlayoffPath run={run} season={season} />
      ) : (
        next && (
          <button type="button" className="wk-key" onClick={() => onOpenCalendar(next.date)}>
            <span>{t('Next key date')}</span>
            <span className="wk-bar" aria-hidden="true">
              <i style={{ width: `${from ? Math.round((100 * daysBetween(from.date, today)) / Math.max(1, daysBetween(from.date, next.date))) : 0}%` }} />
            </span>
            <b>
              {left === 0
                ? t('{name}: today', { name: name! })
                : left === 1
                  ? t('{name} tomorrow', { name: name! })
                  : t(next.approx ? '{name} in ~{n} days' : '{name} in {n} days', { name: name!, n: left })}
              <ChevronRight className="w-4 h-4" />
            </b>
          </button>
        )
      )}
    </div>
  );
}
