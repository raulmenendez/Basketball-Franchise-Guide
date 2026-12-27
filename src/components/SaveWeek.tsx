import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { type CSSProperties, useMemo } from 'react';
import '../teamHero.css';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import { inkOn } from '../teamTheme';
import type { LeagueLedgerState } from '../types/nba';
import { addDays, agendaDateOf, agendaItems, daysBetween, isDecided, Milestone, seasonMilestones, seasonWindow } from '../utils/agenda';
import { usePlayoffRun } from '../utils/playoffRun';
import { openBracket } from '../utils/standings';
import { useDateFmt } from './GameDay';
import { playoffSteps } from './PlayoffRun';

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
  const { run, calendar } = usePlayoffRun(season, today ?? null);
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
    const game = calendar[d];
    const coming = run?.upcoming.find((g) => g.day === d);
    // A playoff game with its rival still to be known
    const open = coming && !game;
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
      open && `${t('Playoffs')}, ${t('To be decided')}`,
      coming && !coming.sure && t('If needed'),
      moves && t('Real moves'),
    ].filter(Boolean).join(' · ');
    return (
      <button
        key={d}
        type="button"
        className={`wk-day ${mine || open ? 'game' : ''} ${coming && !coming.sure ? 'maybe' : ''} ${d === shown ? 'on' : ''} ${d === today ? 'today' : ''}`}
        style={rival ? ({ '--c1': rival.primary, '--c2': rival.secondary, '--ink': inkOn(rival.primary) } as CSSProperties) : undefined}
        aria-pressed={d === shown}
        aria-label={label}
        disabled={d < win.start || d > win.end}
        onClick={() => onShow(d)}
      >
        {/* The word only where it fits: on a phone, your day is the one with its number on white */}
        <small>
          {d === today && <span className="wk-word">{t('Today')}</span>}
          <span className="wk-letter">{fmt(d, { weekday: 'narrow' })}</span>
        </small>
        <b>{Number(d.slice(8))}</b>
        {mine && (rival?.logo ? <img className="wk-logo" src={rival.logo} alt="" draggable={false} /> : <span className="wk-abbr">{rival?.abbr ?? mine.rival}</span>)}
        {mine && <span className={`wk-note ${mine.result ? mine.result.toLowerCase() : ''}`}>{won ? <>{won}{score && <i> {score}</i>}</> : place}</span>}
        {open && <span className="wk-abbr">?</span>}
        {moves && <i className="wk-moves" title={t('Real moves')} />}
      </button>
    );
  };

  const dates = seasonMilestones(season);
  const next = dates.find((m) => m.date >= today);
  const left = next ? daysBetween(today, next.date) : 0;
  const name = next && t(NEXT_KEY[next.key]);
  const steps = run?.path.length ? playoffSteps(run) : null;
  const round = steps?.find((s) => s.current);
  const rival = run?.rival && (getLook(run.rival, season)?.name ?? run.rival);
  return (
    <div className="wk">
      <div className="wk-line">
        <div className="wk-month">
          {arrow(-7)}
          <button type="button" className="wk-date" onClick={() => onOpenCalendar(shown)} aria-label={`${t('Season calendar')}: ${fmt(shown, { day: 'numeric', month: 'long', year: 'numeric' })}`}>
            {fmt(shown, { month: 'short' })} <span className="wk-year">{shown.slice(0, 4)}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          {arrow(7)}
        </div>
        {steps && round ? (
          <button type="button" className="wk-goal" onClick={openBracket} aria-label={[t(round.label), rival, round.score, t('Bracket')].filter(Boolean).join(' · ')}>
            <b className={`wk-series ${round.lost ? 'lost' : ''}`}>{round.score}</b>
            <span>{t(round.label)}</span>
            <span className="wk-rounds">
              {steps.map((s) => (
                <i key={s.label} className={s.reached ? 'on' : ''} />
              ))}
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          next && (
            <button
              type="button"
              className="wk-goal"
              onClick={() => onOpenCalendar(next.date)}
              aria-label={`${t('Next key date')}: ${
                left === 0
                  ? t('{name}: today', { name: name! })
                  : left === 1
                    ? t('{name} tomorrow', { name: name! })
                    : t(next.approx ? '{name} in ~{n} days' : '{name} in {n} days', { name: name!, n: left })
              }`}
            >
              <span>{name}</span>
              <b>{left === 0 ? t('Today') : `${next.approx ? '~' : ''}${left} d`}</b>
              <ChevronRight className="w-4 h-4" />
            </button>
          )
        )}
      </div>
      <div className="wk-days">{Array.from({ length: 7 }, (_, i) => cell(addDays(monday, i)))}</div>
    </div>
  );
}
