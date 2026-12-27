import { AdvisorCard } from './AdvisorCard';
import { DayGameCard, GameDayCard } from './GameDay';
import { LeagueDay } from './LeagueDay';
import type { MovePlayer } from './LineupPhoto';
import { SyncPhotosButton } from './SyncPhotos';
import { UploadSchedule } from './UploadSchedule';
import { ArrowLeftRight, Check, ChevronDown, ChevronRight, PartyPopper, PenLine, Play, RotateCcw, UserMinus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ERA, PLAYER_MAP } from '../data/era';
import { isSeasonReady } from '../data/eras';
import { usePrefs } from '../i18n/PreferencesContext';
import { resolveIdentity, teamFullName } from '../teamLook';
import { LeagueLedgerState, SeasonId, TradeDecisionStatus } from '../types/nba';
import {
  addDays,
  agendaDateOf,
  AgendaItem,
  agendaItems,
  daysBetween,
  isDecided,
  seasonMilestones,
  seasonWindow,
} from '../utils/agenda';
import { usePlayoffRun } from '../utils/playoffRun';
import { resolvePlayer } from '../utils/rosterEngine';
import { SwipeRow } from './SwipeRow';
import { UndoBar, useUndo } from './UndoBar';

interface AgendaViewProps {
  state: LeagueLedgerState;
  /** Day on screen, which may not be the one of your save (null until you say it). */
  shown: string | null;
  /** Null goes back to the day of your save. */
  onShow: (day: string | null) => void;
  /** Moves your save to that day. */
  onAdvanceDay: (day: string) => void;
  onOpenCalendar: (day?: string) => void;
  /** Your league is in the main column, not here. */
  wide?: boolean;
  /** Save the day the user's MyNBA save is on for the active season (null clears it). */
  onSetDay: (day: string | null) => void;
  onDecide: (item: AgendaItem, status: TradeDecisionStatus) => void;
  /** Open the move in its own section (Trades, Signings, Retirements). */
  onOpenItem: (item: AgendaItem) => void;
  /** Open the full Game Day preview, on the next game or on the one of that day. */
  onOpenGameDay?: (day?: string) => void;
  /** Open Trades → Advisor. */
  onOpenAdvisor?: () => void;
  /** Move a player to another team (lineups read from a photo). */
  onMovePlayer?: MovePlayer;
  /** Go to your seasons, to close this one. */
  onOpenSeasons?: () => void;
}

export const KIND_ICON = { trade: ArrowLeftRight, signing: PenLine, retirement: UserMinus } as const;
export const KIND_LABEL = {
  en: { trade: 'Trade', signing: 'Signing', retirement: 'Retirement' },
  es: { trade: 'Traspaso', signing: 'Fichaje', retirement: 'Retirada' },
} as const;
export const KIND_COLOR = {
  trade: 'text-[#1f6f8b] dark:text-[#5fb7d4]',
  signing: 'text-brand-purple dark:text-[#b69ce0]',
  retirement: 'text-red-700',
} as const;

const EXACT_DAY = /^[A-Z][a-z]{2} \d{1,2}, \d{4}$/;

/** Upcoming moves shown before "Show all". */
const LATER_PREVIEW = 4;

export function useItemText() {
  const { t, tradeTitle, significance, tier } = usePrefs();
  const abbr = (teamId: string | null | undefined, season: SeasonId) =>
    teamId ? (resolveIdentity(teamId, season)?.abbr ?? teamId) : null;
  const playerName = (id: string, state: LeagueLedgerState) =>
    resolvePlayer(id, state.customPlayers)?.name ?? PLAYER_MAP[id]?.name ?? id;

  return (item: AgendaItem, state: LeagueLedgerState) => {
    const season = item.move.season;
    if (item.kind === 'trade') {
      const m = item.move;
      return {
        title: tradeTitle(m.title),
        meta: m.teamsInvolved.map((id) => abbr(id, season)).join(m.teamsInvolved.length === 2 ? ' ⇄ ' : ' · '),
        tag: m.significance !== 'Notable' ? significance(m.significance) : null,
        teamId: m.teamsInvolved[0],
      };
    }
    if (item.kind === 'signing') {
      const m = item.move;
      return {
        title: t('{name} signs with {team}', { name: playerName(m.playerId, state), team: teamFullName(m.toTeamId, season) }),
        meta: `${abbr(m.fromTeamId, season) ?? t('Free agent')} → ${abbr(m.toTeamId, season)}`,
        tag: m.significance !== 'Notable' ? significance(m.significance) : null,
        teamId: m.toTeamId,
      };
    }
    const m = item.move;
    return {
      title: t('{name} retires', { name: playerName(m.playerId, state) }),
      meta: abbr(m.teamId, season) ?? '',
      tag: m.tier !== 'Veteran' ? tier(m.tier) : null,
      teamId: m.teamId,
    };
  };
}

/**
 * Agenda: the user says what day their MyNBA save is on and gets the real moves as tasks:
 * overdue, due today, the next 7 days and later on. Lives next to your seasons.
 */
export function AgendaView({ state, shown, onShow, onAdvanceDay, onOpenCalendar, wide = false, onSetDay, onDecide, onOpenItem, onOpenGameDay, onOpenAdvisor, onMovePlayer, onOpenSeasons }: AgendaViewProps) {
  const { t, lang, showAllMoves } = usePrefs();
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const season = state.activeSeason;
  const ready = isSeasonReady(ERA, season);
  const items = useMemo(() => agendaItems(state, season, showAllMoves), [state, season, showAllMoves]);
  const win = useMemo(() => seasonWindow(season, items), [season, items]);
  const milestones = useMemo(() => seasonMilestones(season), [season]);
  const savedDay = agendaDateOf(state, season);
  const day = savedDay ?? addDays(win.start, -1);
  const { run } = usePlayoffRun(season, savedDay ?? null);
  const [showDone, setShowDone] = useState(false);
  const [showAllLater, setShowAllLater] = useState(false);
  const undo = useUndo();

  const decide = (item: AgendaItem, status: TradeDecisionStatus) => {
    onDecide(item, status);
    undo.show({ title: text(item, state).title, status, undo: () => onDecide(item, 'pending') });
  };

  const text = useItemText();

  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString(locale, opts).replace('.', '');
  const dayMonth = (iso: string) => fmt(iso, { day: 'numeric', month: 'short' });

  const pending = items.filter((i) => !isDecided(i.status));
  const done = items.filter((i) => isDecided(i.status));
  const overdue = pending.filter((i) => i.date.slice(0, 10) < day);
  const today = pending.filter((i) => i.date.slice(0, 10) === day);
  const week = pending.filter((i) => i.date.slice(0, 10) > day && daysBetween(day, i.date) <= 7);
  const later = pending.filter((i) => daysBetween(day, i.date) > 7);
  const nextStop = pending.find((i) => i.date.slice(0, 10) > day);
  const nextStopDate = nextStop?.date.slice(0, 10);
  const sameDayAsNext = nextStopDate ? pending.filter((i) => i.date.slice(0, 10) === nextStopDate).length : 0;

  if (!ready) {
    return (
      <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-4">{t('Season data in preparation')}</p>
    );
  }

  const row = (item: AgendaItem, tone: 'late' | 'today' | 'next' | 'done') => {
    const Icon = KIND_ICON[item.kind];
    const { title, meta, tag } = text(item, state);
    const iso = item.date.slice(0, 10);
    const exact = EXACT_DAY.test(item.displayDate.trim());
    const left =
      tone === 'late' ? 'border-l-red-600' : tone === 'today' ? 'border-l-brand-orange' : 'border-l-slate-300';
    const actionable = tone === 'late' || tone === 'today';
    const cardClass = `flex gap-2.5 bg-white border border-slate-200 border-l-4 ${left} rounded-xl p-2.5 sm:p-3`;
    const body = (
      <>
        <div className="w-11 shrink-0 text-center pt-0.5" aria-hidden="true">
          <div className="font-condensed text-lg font-bold leading-none text-slate-900">
            {exact ? fmt(iso, { day: 'numeric' }) : '≈'}
          </div>
          <div className="text-[11px] font-semibold uppercase text-slate-500 mt-0.5">{fmt(iso, { month: 'short' })}</div>
        </div>
        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onOpenItem(item)}
            className="block w-full text-left cursor-pointer group focus-visible:outline-2 focus-visible:outline-brand-orange rounded"
          >
            <span className={`flex items-center gap-1.5 text-[11.5px] font-semibold ${KIND_COLOR[item.kind]}`}>
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {KIND_LABEL[lang === 'es' ? 'es' : 'en'][item.kind]}
              {tag && (
                <span className="px-1.5 py-px rounded bg-amber-50 text-amber-700 text-[10px] ring-1 ring-inset ring-amber-300 font-bold uppercase tracking-wider">{tag}</span>
              )}
              {!exact && <span className="font-normal text-slate-500">· {t('no exact day')}</span>}
              {tone === 'done' && (
                <span className={`ml-auto font-semibold ${item.status === 'executed' ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {item.status === 'executed' ? t('Done') : lang === 'es' ? 'Omitido' : 'Skipped'}
                </span>
              )}
            </span>
            <span className="block font-display text-[14.5px] font-semibold leading-snug text-slate-900 mt-0.5 group-hover:underline">
              {title}
            </span>
            <span className="block font-mono text-xs text-slate-500 mt-0.5 truncate">{meta}</span>
          </button>
          {actionable && (
            <div className="flex gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => decide(item, 'executed')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-9 rounded-lg bg-brand-navy text-white dark:bg-brand-cream dark:text-brand-navy text-[13px] font-semibold cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {t('Done in MyNBA')}
              </button>
              <button
                type="button"
                onClick={() => decide(item, 'skipped')}
                className="min-h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900 text-[13px] font-medium cursor-pointer hover:border-slate-400"
              >
                {t('Skip')}
              </button>
            </div>
          )}
          {tone === 'done' && (
            <button
              type="button"
              onClick={() => onDecide(item, 'pending')}
              className="mt-2 inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900 text-[13px] font-medium cursor-pointer hover:border-slate-400"
            >
              <RotateCcw className="w-4 h-4" />
              {t('Restore Pending')}
            </button>
          )}
        </div>
      </>
    );
    if (tone === 'done') {
      return (
        <li key={item.id} className={cardClass}>
          {body}
        </li>
      );
    }
    return (
      <SwipeRow
        key={item.id}
        className={cardClass}
        doneLabel={t('Done')}
        skipLabel={t('Skip')}
        onDone={() => decide(item, 'executed')}
        onSkip={() => decide(item, 'skipped')}
      >
        {body}
      </SwipeRow>
    );
  };

  const section = (label: string, count: number | null, color: string, bg: string, note?: string) => (
    <div className="flex items-center gap-2 mt-5 mb-2">
      <h2 className={`text-xs font-bold uppercase tracking-wider ${color}`}>{label}</h2>
      {count !== null && (
        <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-bold leading-[18px] text-center text-[#fff] ${bg}`}>
          {count}
        </span>
      )}
      <span className="flex-1 h-px bg-slate-200" />
      {note && <span className="text-[11px] text-slate-500">{note}</span>}
    </div>
  );

  const laterShown = showAllLater ? later : later.slice(0, LATER_PREVIEW);

  const league = !wide && shown && <LeagueDay state={state} day={shown} />;
  const phase = [...milestones].reverse().find((m) => m.date <= day);
  const inSeason = onOpenGameDay && (!savedDay || run || (phase && ['season', 'deadline', 'playoffs'].includes(phase.key)));

  // Another day: what you and the league did or will do then, without moving the save
  if (savedDay && shown && shown !== savedDay) {
    const that = items.filter((i) => i.date.slice(0, 10) === shown);
    const ahead = shown > savedDay;
    return (
      <div className="max-w-2xl">
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5">
          <div className="min-w-0">
            <b className="block text-[14.5px] leading-snug text-slate-900 first-letter:uppercase">{fmt(shown, { weekday: 'long', day: 'numeric', month: 'long' })}</b>
            <small className="block text-[12.5px] text-slate-500">
              {t('Your save: {date}', { date: dayMonth(savedDay) })}
              {ahead && (
                <>
                  {' · '}
                  <button type="button" onClick={() => onShow(null)} className="font-semibold text-slate-700 underline underline-offset-2 cursor-pointer">
                    {t('Go back')}
                  </button>
                </>
              )}
            </small>
          </div>
          {ahead ? (
            <button type="button" onClick={() => onAdvanceDay(shown)} className="shrink-0 min-h-11 rounded-xl bg-[var(--hero-bg)] px-3.5 text-[14px] font-bold text-[#fff] cursor-pointer">
              {t('Advance here')}
            </button>
          ) : (
            <button type="button" onClick={() => onShow(null)} className="shrink-0 min-h-11 rounded-xl border border-slate-200 px-3.5 text-[14px] font-bold text-slate-900 cursor-pointer hover:border-slate-400">
              {t('Back to today')}
            </button>
          )}
        </section>
        {onOpenGameDay && <DayGameCard key={shown} state={state} day={shown} onSetDay={onSetDay} onOpen={() => onOpenGameDay(shown)} />}
        {that.length > 0 && (
          <>
            {section(t('Real moves'), that.length, 'text-slate-600', 'bg-slate-500')}
            <ul className="space-y-2">{that.map((i) => row(i, isDecided(i.status) ? 'done' : ahead ? 'next' : 'late'))}</ul>
          </>
        )}
        {league}
        <UndoBar entry={undo.entry} onClose={undo.clear} />
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      {/* Game Day: your next game, during the regular season and the playoffs; on phones, with the rest of the league */}
      {inSeason && <GameDayCard state={state} onOpen={() => onOpenGameDay()} onOpenCalendar={() => onOpenCalendar()} onSetDay={onSetDay} onAdvance={onAdvanceDay} onOpenSeasons={onOpenSeasons} between={league} />}

      {/* From the second season on (not in the Eras) 2K makes up the schedule: asks for yours */}
      {!run && <UploadSchedule key={season} state={state} onSetDay={onSetDay} onMovePlayer={onMovePlayer} onOpenCalendar={() => onOpenCalendar()} />}

      {savedDay && nextStop && nextStopDate && (
        <button type="button" onClick={() => onShow(nextStopDate)} className="w-full text-left cursor-pointer flex items-center gap-2.5 mt-2.5 rounded-xl border border-brand-orange/60 bg-red-50 px-3 py-2.5">
          <span className="w-8 h-8 rounded-full bg-brand-orange text-brand-navy inline-flex items-center justify-center shrink-0" aria-hidden="true">
            <Play className="w-3.5 h-3.5" />
          </span>
          <span className="flex-1 min-w-0 text-[13px] leading-snug text-slate-900">
            <b>{t('When you are done, sim to {date}.', { date: dayMonth(nextStopDate) })}</b>
            <br />
            <span className="text-slate-600">
              {t('That day: {title}', { title: text(nextStop, state).title })}
              {sameDayAsNext > 1 && <> {t('and {n} more', { n: sameDayAsNext - 1 })}</>}
            </span>
          </span>
          <ChevronRight className="w-4 h-4 shrink-0 text-slate-500" aria-hidden="true" />
        </button>
      )}

      {/* Sync with photos: standings, calendar and lineups of your save in one review */}
      {inSeason && <SyncPhotosButton state={state} onSetDay={onSetDay} onMovePlayer={onMovePlayer} />}

      {savedDay && overdue.length === 0 && today.length === 0 && (
        <div className="flex items-center gap-2 mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-800">
          <PartyPopper className="w-4 h-4 shrink-0" />
          {t('Up to date with real life on this day.')}
        </div>
      )}

      {overdue.length > 0 && (
        <>
          {section(t('Overdue'), overdue.length, 'text-red-600', 'bg-red-600', t('already happened in the NBA'))}
          <ul className="space-y-2">{overdue.map((i) => row(i, 'late'))}</ul>
        </>
      )}
      {today.length > 0 && (
        <>
          {section(t('Today · {date}', { date: dayMonth(day) }), today.length, 'text-brand-ink', 'bg-brand-orange')}
          <ul className="space-y-2">{today.map((i) => row(i, 'today'))}</ul>
        </>
      )}
      {/* After what is due: the real moves come first */}
      {onOpenAdvisor && <AdvisorCard state={state} onOpen={onOpenAdvisor} />}
      {week.length > 0 && (
        <>
          {section(savedDay ? t('Next 7 days') : t('First moves'), week.length, 'text-slate-600', 'bg-slate-500')}
          <ul className="space-y-2">{week.map((i) => row(i, 'next'))}</ul>
        </>
      )}
      {later.length > 0 && (
        <>
          {section(savedDay ? t('Later on') : t('Rest of the season'), later.length, 'text-slate-600', 'bg-slate-500')}
          <ul className="space-y-2">{laterShown.map((i) => row(i, 'next'))}</ul>
          {later.length > LATER_PREVIEW && (
            <button
              type="button"
              onClick={() => setShowAllLater((v) => !v)}
              className="mt-2 inline-flex items-center gap-1 min-h-10 text-sm font-semibold text-slate-900 cursor-pointer"
            >
              {showAllLater ? t('Show fewer') : t('Show {n} more', { n: later.length - LATER_PREVIEW })}
              <ChevronDown className={`w-4 h-4 transition-transform ${showAllLater ? 'rotate-180' : ''}`} />
            </button>
          )}
        </>
      )}
      {done.length > 0 && (
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setShowDone((v) => !v)}
            aria-expanded={showDone}
            className="inline-flex items-center gap-1.5 min-h-10 text-[13px] font-medium text-slate-600 cursor-pointer"
          >
            <Check className="w-4 h-4 text-emerald-600" />
            {t('{n} done or skipped this season', { n: done.length })}
            <ChevronDown className={`w-4 h-4 transition-transform ${showDone ? 'rotate-180' : ''}`} />
          </button>
          {showDone && <ul className="space-y-2 mt-1 opacity-80">{done.map((i) => row(i, 'done'))}</ul>}
        </div>
      )}
      {items.length === 0 && <p className="mt-4 text-sm text-slate-600">{t('No real-life moves this season.')}</p>}

      <UndoBar entry={undo.entry} onClose={undo.clear} />

    </div>
  );
}
