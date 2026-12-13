import { ArrowLeftRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, PartyPopper, PenLine, Play, RotateCcw, UserMinus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
  dueCount,
  isDecided,
  isoOf,
  Milestone,
  seasonMilestones,
  seasonWindow,
} from '../utils/agenda';
import { resolvePlayer } from '../utils/rosterEngine';
import { SwipeRow } from './SwipeRow';

interface AgendaViewProps {
  state: LeagueLedgerState;
  /** Save the day the user's MyNBA save is on for the active season (null clears it). */
  onSetDay: (day: string | null) => void;
  onDecide: (item: AgendaItem, status: TradeDecisionStatus) => void;
  /** Open the move in its own section (Trades, Signings, Retirements). */
  onOpenItem: (item: AgendaItem) => void;
}

const KIND_ICON = { trade: ArrowLeftRight, signing: PenLine, retirement: UserMinus } as const;
const KIND_LABEL = {
  en: { trade: 'Trade', signing: 'Signing', retirement: 'Retirement' },
  es: { trade: 'Traspaso', signing: 'Fichaje', retirement: 'Retirada' },
} as const;
const KIND_COLOR = {
  trade: 'text-[#1f6f8b] dark:text-[#5fb7d4]',
  signing: 'text-brand-purple dark:text-[#b69ce0]',
  retirement: 'text-red-700',
} as const;

const EXACT_DAY = /^[A-Z][a-z]{2} \d{1,2}, \d{4}$/;

/** Upcoming moves shown before "Show all". */
const LATER_PREVIEW = 4;

function useItemText() {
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
 * overdue, due today, the next 7 days and later on. Lives next to the Historical Timeline.
 */
export function AgendaView({ state, onSetDay, onDecide, onOpenItem }: AgendaViewProps) {
  const { t, lang, showAllMoves, seasonLabel } = usePrefs();
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const season = state.activeSeason;
  const ready = isSeasonReady(ERA, season);
  const items = useMemo(() => agendaItems(state, season, showAllMoves), [state, season, showAllMoves]);
  const win = useMemo(() => seasonWindow(season, items), [season, items]);
  const milestones = useMemo(() => seasonMilestones(season), [season]);
  const savedDay = agendaDateOf(state, season);
  const day = savedDay ?? addDays(win.start, -1);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [showAllLater, setShowAllLater] = useState(false);
  const [lastDecision, setLastDecision] = useState<{ item: AgendaItem; status: TradeDecisionStatus } | null>(null);

  // The undo bar goes away by itself after a few seconds.
  useEffect(() => {
    if (!lastDecision) return;
    const id = window.setTimeout(() => setLastDecision(null), 5000);
    return () => window.clearTimeout(id);
  }, [lastDecision]);

  const decide = (item: AgendaItem, status: TradeDecisionStatus) => {
    onDecide(item, status);
    setLastDecision({ item, status });
  };

  const undo = () => {
    if (!lastDecision) return;
    onDecide(lastDecision.item, 'pending');
    setLastDecision(null);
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

  // Days with moves, for the arrows: jump to the previous / next one.
  const moveDays = useMemo(() => [...new Set(items.map((i) => i.date.slice(0, 10)))].sort(), [items]);
  const prevDay = savedDay ? [...moveDays].reverse().find((d) => d < savedDay) : undefined;
  const nextDay = moveDays.find((d) => d > day);

  const phase = [...milestones].reverse().find((m) => m.date <= day);
  const PHASE_TEXT: Record<Milestone['key'], string> = {
    draft: 'Draft and offseason',
    freeAgency: 'Free agency and preseason',
    season: 'Regular season',
    deadline: 'After the trade deadline',
    playoffs: 'Playoffs',
    finals: 'Offseason',
  };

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
        rightLabel={t('Done')}
        leftLabel={t('Skip')}
        onSwipeRight={() => decide(item, 'executed')}
        onSwipeLeft={() => decide(item, 'skipped')}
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

  return (
    <div className="max-w-2xl">
      {/* The day the save is on */}
      <section className="rounded-2xl bg-brand-navy text-[#fff] p-3 sm:p-4 dark:ring-1 dark:ring-slate-200" aria-label={t('Your save is on')}>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">
          {savedDay ? t('Your save is on') : seasonLabel(season)}
        </div>
        {savedDay ? (
          <div className="flex items-center gap-2 mt-1">
            <button
              type="button"
              disabled={!prevDay}
              onClick={() => prevDay && onSetDay(prevDay)}
              aria-label={t('Previous day with moves')}
              className="w-10 h-10 rounded-full bg-[#fff]/10 hover:bg-[#fff]/20 disabled:opacity-30 inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="flex-1 min-w-0 text-center cursor-pointer rounded-lg hover:bg-[#fff]/5 py-0.5"
              aria-label={t('Change the day')}
            >
              <span className="font-condensed text-[26px] min-[380px]:text-[30px] font-bold leading-none uppercase tracking-wide inline-flex items-center gap-1 whitespace-nowrap">
                {fmt(savedDay, { day: 'numeric', month: 'short', year: 'numeric' })}
                <ChevronDown className="w-5 h-5 text-brand-orange" />
              </span>
              <span className="block text-xs text-[#cbd5e1] mt-1 truncate">
                {fmt(savedDay, { weekday: 'long' })}
                {phase && <> · {t(PHASE_TEXT[phase.key])}</>}
              </span>
            </button>
            <button
              type="button"
              disabled={!nextDay}
              onClick={() => nextDay && onSetDay(nextDay)}
              aria-label={t('Next day with moves')}
              className="w-10 h-10 rounded-full bg-[#fff]/10 hover:bg-[#fff]/20 disabled:opacity-30 inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="mt-1">
            <div className="font-display text-lg font-bold leading-snug">{t('What day is your MyNBA save on?')}</div>
            <p className="text-xs text-[#cbd5e1] mt-1">
              {t('Set it and you will see what already happened in the NBA by then, what is due today and what comes next.')}
            </p>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="mt-3 inline-flex items-center gap-2 min-h-10 px-4 rounded-lg bg-brand-orange text-brand-navy text-sm font-bold cursor-pointer"
            >
              <CalendarDays className="w-4 h-4" />
              {t('Pick the day')}
            </button>
          </div>
        )}
        <PhaseRail milestones={milestones} day={day} fmt={fmt} />
      </section>

      {savedDay && nextStop && nextStopDate && (
        <div className="flex items-center gap-2.5 mt-2.5 rounded-xl border border-brand-orange/60 bg-red-50 px-3 py-2.5">
          <span className="w-8 h-8 rounded-full bg-brand-orange text-brand-navy inline-flex items-center justify-center shrink-0" aria-hidden="true">
            <Play className="w-3.5 h-3.5" />
          </span>
          <p className="flex-1 min-w-0 text-[13px] leading-snug text-slate-900">
            <b>{t('When you are done, sim to {date}.', { date: dayMonth(nextStopDate) })}</b>
            <br />
            <span className="text-slate-600">
              {t('That day: {title}', { title: text(nextStop, state).title })}
              {sameDayAsNext > 1 && <> {t('and {n} more', { n: sameDayAsNext - 1 })}</>}
            </span>
          </p>
        </div>
      )}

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
          {section(t('Today · {date}', { date: dayMonth(day) }), today.length, 'text-brand-orange', 'bg-brand-orange')}
          <ul className="space-y-2">{today.map((i) => row(i, 'today'))}</ul>
        </>
      )}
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
      {items.length === 0 && <p className="mt-4 text-sm text-slate-600">{t('No historical moves this season.')}</p>}

      {lastDecision && (
        <div
          role="status"
          className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-5 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[420px] z-50 flex items-center gap-3 rounded-xl bg-[#0f172a] text-[#fff] pl-4 pr-1.5 py-1.5 shadow-lg"
        >
          <span className="flex-1 min-w-0 text-[13px] truncate">
            {lastDecision.status === 'executed' ? t('Marked as done') : t('Marked as skipped')}
            {' · '}
            <span className="text-[#cbd5e1]">{text(lastDecision.item, state).title}</span>
          </span>
          <button
            type="button"
            onClick={undo}
            className="min-h-10 px-3 rounded-lg text-[13px] font-bold text-brand-orange hover:bg-[#fff]/10 cursor-pointer"
          >
            {t('Undo')}
          </button>
        </div>
      )}

      {pickerOpen && (
        <DayPickerSheet
          initial={savedDay ?? pending[0]?.date.slice(0, 10) ?? win.start}
          hasSaved={Boolean(savedDay)}
          window={win}
          milestones={milestones}
          items={items}
          fmt={fmt}
          onClose={() => setPickerOpen(false)}
          onPick={(d) => {
            onSetDay(d);
            setPickerOpen(false);
          }}
        />
      )}
    </div>
  );
}

type Fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => string;

const RAIL_LABEL: Record<Milestone['key'], string> = {
  draft: 'Draft',
  freeAgency: 'Free agency',
  season: 'League',
  deadline: 'Deadline',
  playoffs: 'Playoffs',
  finals: 'Finals',
};

/** Phone labels: «Free agency» crowds «League» next to it on a phone. */
const RAIL_SHORT: Partial<Record<Milestone['key'], string>> = {
  freeAgency: 'FA',
};

/** Six season phases on a line, with a dot for the save's day. */
function PhaseRail({ milestones, day, fmt }: { milestones: Milestone[]; day: string; fmt: Fmt }) {
  const { t } = usePrefs();
  const n = milestones.length - 1;
  // Position between the milestone before and after the day.
  let pos = 0;
  for (let i = 0; i < n; i++) {
    const a = milestones[i].date;
    const b = milestones[i + 1].date;
    if (day >= b) pos = i + 1;
    else if (day >= a) pos = i + Math.max(0, Math.min(1, daysBetween(a, day) / Math.max(1, daysBetween(a, b))));
  }
  const pct = (pos / n) * 100;
  const reached = (m: Milestone) => m.date <= day;
  const started = day >= milestones[0].date;
  return (
    <div className="relative mt-4 sm:mx-1" aria-hidden="true">
      <div className="absolute left-[8.33%] right-[8.33%] top-[7px] h-[3px] rounded bg-[#fff]/20" />
      {started && (
        <>
          <div
            className="absolute left-[8.33%] top-[7px] h-[3px] rounded bg-brand-orange"
            style={{ width: `calc(83.33% * ${pct / 100})` }}
          />
          <div
            className="absolute top-0 w-[17px] h-[17px] rounded-full bg-brand-orange border-[3px] border-brand-navy shadow-[0_0_0_3px_rgba(232,119,46,.35)]"
            style={{ left: `calc(8.33% + 83.33% * ${pct / 100} - 8.5px)` }}
          />
        </>
      )}
      <div className="relative grid grid-cols-6">
        {milestones.map((m) => (
          <div key={m.key} className="text-center min-w-0">
            <div
              className={`w-[11px] h-[11px] mx-auto mt-[3px] rounded-full border-2 ${
                reached(m) ? 'bg-brand-orange border-brand-orange' : 'bg-brand-navy border-[#fff]/30'
              }`}
            />
            <div className={`mt-1.5 text-[11px] max-[379px]:text-[9.5px] max-[379px]:tracking-tight font-semibold leading-tight whitespace-nowrap ${reached(m) ? 'text-[#fff]' : 'text-[#94a3b8]'}`}>
              {RAIL_SHORT[m.key] ? (
                <>
                  <span className="sm:hidden">{t(RAIL_SHORT[m.key]!)}</span>
                  <span className="hidden sm:inline">{t(RAIL_LABEL[m.key])}</span>
                </>
              ) : (
                t(RAIL_LABEL[m.key])
              )}
            </div>
            <div className="font-mono text-[10px] max-[379px]:text-[9px] text-[#94a3b8] tabular-nums whitespace-nowrap">
              {m.approx ? fmt(m.date, { month: 'short' }) : fmt(m.date, { day: 'numeric', month: 'short' })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const MILESTONE_CHIP: Record<Milestone['key'], string> = {
  draft: 'Draft night',
  freeAgency: 'Free agency opens',
  season: 'Regular season',
  deadline: 'Trade deadline',
  playoffs: 'Playoffs',
  finals: 'Finals',
};

/** Bottom sheet with a month calendar to set the day the save is on. */
function DayPickerSheet({
  initial,
  hasSaved,
  window: win,
  milestones,
  items,
  fmt,
  onClose,
  onPick,
}: {
  initial: string;
  hasSaved: boolean;
  window: { start: string; end: string };
  milestones: Milestone[];
  items: AgendaItem[];
  fmt: Fmt;
  onClose: () => void;
  onPick: (day: string | null) => void;
}) {
  const { t, lang } = usePrefs();
  const [sel, setSel] = useState(initial);
  const [month, setMonth] = useState(initial.slice(0, 7)); // YYYY-MM

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const pendingByDay = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) if (!isDecided(i.status)) m.set(i.date.slice(0, 10), (m.get(i.date.slice(0, 10)) ?? 0) + 1);
    return m;
  }, [items]);
  const deadline = milestones.find((m) => m.key === 'deadline');

  const [y, mo] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1, 12));
  const daysInMonth = new Date(Date.UTC(y, mo, 0, 12)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const monthKey = (d: Date) => isoOf(d).slice(0, 7);
  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, mo - 1 + n, 1, 12));
    setMonth(monthKey(d));
  };
  const canPrev = month > win.start.slice(0, 7);
  const canNext = month < win.end.slice(0, 7);
  const weekdays = lang === 'es' ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const due = dueCount(items, sel);

  const choose = (d: string) => {
    setSel(d);
    setMonth(d.slice(0, 7));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={t('What day is your MyNBA save on?')}>
      <button type="button" className="absolute inset-0 bg-brand-navy-deep/50 cursor-default" aria-label={t('Close')} onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl">
        <div className="w-10 h-1 rounded bg-slate-300 mx-auto mb-3 sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">{t('What day is your MyNBA save on?')}</h2>
          <button type="button" onClick={onClose} className="w-9 h-9 -mr-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0" aria-label={t('Close')}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[12.5px] text-slate-500 mt-0.5 mb-3">{t('Check the date at the top of the MyNBA menu and mark it here.')}</p>

        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 mb-3 [scrollbar-width:none]">
          {milestones.map((m) => {
            const on = sel === m.date;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => choose(m.date)}
                className={`shrink-0 inline-flex items-baseline gap-1 px-2.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                  on ? 'border-brand-orange bg-red-50 text-slate-900' : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400'
                }`}
              >
                {t(MILESTONE_CHIP[m.key])}
                <span className="font-mono text-[11px] font-normal text-slate-500">
                  {m.approx ? '≈' : ''}
                  {fmt(m.date, { day: 'numeric', month: 'short' })}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between mb-1.5">
          <button type="button" disabled={!canPrev} onClick={() => shift(-1)} aria-label={t('Previous month')} className="w-9 h-9 rounded-full bg-slate-100 disabled:opacity-30 inline-flex items-center justify-center cursor-pointer">
            <ChevronLeft className="w-4.5 h-4.5" />
          </button>
          <span className="font-condensed text-[17px] font-bold uppercase tracking-wider text-slate-900">
            {fmt(`${month}-01`, { month: 'long', year: 'numeric' })}
          </span>
          <button type="button" disabled={!canNext} onClick={() => shift(1)} aria-label={t('Next month')} className="w-9 h-9 rounded-full bg-slate-100 disabled:opacity-30 inline-flex items-center justify-center cursor-pointer">
            <ChevronRight className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-0.5">
          {weekdays.map((w, i) => (
            <div key={i} className="text-center text-[11px] font-semibold text-slate-500 pb-1">
              {w}
            </div>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <div key={`b${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = `${month}-${String(i + 1).padStart(2, '0')}`;
            const isSel = d === sel;
            const count = pendingByDay.get(d) ?? 0;
            const isDeadline = deadline && !deadline.approx && d === deadline.date;
            const outside = d < addDays(win.start, -1) || d > win.end;
            return (
              <button
                key={d}
                type="button"
                disabled={outside}
                onClick={() => setSel(d)}
                aria-pressed={isSel}
                aria-label={fmt(d, { day: 'numeric', month: 'long' }) + (count ? ` · ${t('{n} moves', { n: count })}` : '')}
                className={`h-10 rounded-lg flex flex-col items-center justify-center text-sm tabular-nums cursor-pointer disabled:opacity-25 disabled:cursor-default ${
                  isSel
                    ? 'bg-brand-navy text-white font-bold dark:bg-brand-cream dark:text-brand-navy'
                    : `${d < sel ? 'text-slate-400' : 'text-slate-900'} hover:bg-slate-100 ${isDeadline ? 'ring-[1.5px] ring-inset ring-brand-orange' : ''}`
                }`}
              >
                {i + 1}
                <span className="h-[5px] mt-0.5 flex">
                  {count > 0 && <i className={`block w-[5px] h-[5px] rounded-full ${d < sel ? 'bg-red-600' : 'bg-brand-orange'}`} />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-slate-500 mt-2 mb-3">
          <span className="inline-flex items-center gap-1"><i className="block w-[7px] h-[7px] rounded-full bg-brand-orange" />{t('day with moves')}</span>
          <span className="inline-flex items-center gap-1"><i className="block w-[7px] h-[7px] rounded-full bg-red-600" />{t('overdue')}</span>
          {deadline && !deadline.approx && (
            <span className="inline-flex items-center gap-1"><i className="block w-[9px] h-[9px] rounded-sm ring-[1.5px] ring-inset ring-brand-orange" />{t('trade deadline')}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onPick(sel)}
          className="w-full min-h-12 rounded-xl bg-brand-orange text-brand-navy text-[15px] font-bold cursor-pointer"
        >
          {due > 0
            ? t('I am on {date} · {n} to do', { date: fmt(sel, { day: 'numeric', month: 'short', year: 'numeric' }), n: due })
            : t('I am on {date}', { date: fmt(sel, { day: 'numeric', month: 'short', year: 'numeric' }) })}
        </button>
        {hasSaved && (
          <button type="button" onClick={() => onPick(null)} className="w-full min-h-10 mt-1 text-[13px] text-slate-500 hover:text-slate-900 cursor-pointer">
            {t('Clear the day (count the whole season)')}
          </button>
        )}
      </div>
    </div>
  );
}
