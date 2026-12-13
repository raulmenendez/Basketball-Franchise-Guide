import { CalendarDays, Check, ChevronRight, ChevronUp, Play } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { ERA } from '../data/era';
import { isSeasonReady } from '../data/eras';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, TradeDecisionStatus } from '../types/nba';
import { addDays, agendaDateOf, AgendaItem, agendaItems, isDecided, seasonWindow } from '../utils/agenda';
import { KIND_COLOR, KIND_ICON, KIND_LABEL, useItemText } from './AgendaView';
import { UndoBar, useUndo } from './UndoBar';

interface NextUpProps {
  state: LeagueLedgerState;
  onDecide: (item: AgendaItem, status: TradeDecisionStatus) => void;
  /** Open the move in its own section. */
  onOpenItem: (item: AgendaItem) => void;
  onOpenAgenda: () => void;
}

/**
 * What the Agenda says is next, for the sections that are not the Agenda: moves already due by
 * the day the save is on (overdue or today), then what comes after. Without a day, the whole
 * season counts as to do, oldest first (same rule as the nav badges).
 */
function useNextUp(state: LeagueLedgerState) {
  const { showAllMoves } = usePrefs();
  const season = state.activeSeason;
  const items = useMemo(() => agendaItems(state, season, showAllMoves), [state, season, showAllMoves]);
  const savedDay = agendaDateOf(state, season);
  const day = savedDay ?? addDays(seasonWindow(season, items).start, -1);
  const pending = items.filter((i) => !isDecided(i.status));
  const due = savedDay ? pending.filter((i) => i.date.slice(0, 10) <= day) : pending;
  const upcoming = savedDay ? pending.filter((i) => i.date.slice(0, 10) > day) : [];
  return { ready: isSeasonReady(ERA, season), savedDay, day, due, upcoming };
}

function useDates() {
  const { lang } = usePrefs();
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(locale, opts).replace('.', '');
  return fmt;
}

/** Height the strip takes above the bottom bar; other floating bars move up by it. */
const DOCK = '96px';

/**
 * Phones and tablets: the next Agenda task, docked above the bottom bar in every section, so the
 * Agenda is never more than a glance away. Tap it to open the Agenda; ✓ marks it done in MyNBA.
 */
export function NextUpStrip({ state, onDecide, onOpenAgenda }: NextUpProps) {
  const { t, lang } = usePrefs();
  const fmt = useDates();
  const text = useItemText();
  const undo = useUndo();
  const { ready, savedDay, day, due, upcoming } = useNextUp(state);
  const item = due[0] ?? upcoming[0];
  const visible = ready && !!item;

  useEffect(() => {
    document.documentElement.style.setProperty('--dock', visible ? DOCK : '0px');
    return () => document.documentElement.style.setProperty('--dock', '0px');
  }, [visible]);

  if (!visible) return <UndoBar entry={undo.entry} onClose={undo.clear} />;

  const iso = item.date.slice(0, 10);
  const isDue = due.length > 0;
  const tone = !savedDay ? 'next' : !isDue ? 'next' : iso < day ? 'late' : 'today';
  const label = tone === 'late' ? t('Overdue') : tone === 'today' ? t('Today') : t('Next');
  const labelColor = tone === 'late' ? 'text-[#fca5a5]' : tone === 'today' ? 'text-brand-orange' : 'text-[#93c5fd]';
  const bar = tone === 'late' ? 'bg-[#dc2626]' : tone === 'today' ? 'bg-brand-orange' : 'bg-[#64748b]';
  const { title } = text(item, state);

  const decide = () => {
    onDecide(item, 'executed');
    undo.show({ title, status: 'executed', undo: () => onDecide(item, 'pending') });
  };

  return (
    <>
      <div className="lg:hidden fixed left-0 right-0 z-30 px-3 bottom-[calc(4rem+28px+env(safe-area-inset-bottom))]">
        <div className="max-w-2xl mx-auto flex items-stretch rounded-2xl overflow-hidden bg-brand-navy text-[#fff] shadow-xl ring-1 ring-[#fff]/10 dark:bg-[#1b2d4d]">
          <span className={`w-1 shrink-0 ${bar}`} aria-hidden="true" />
          <button
            type="button"
            onClick={onOpenAgenda}
            className="flex-1 min-w-0 flex items-center gap-2.5 pl-2.5 pr-1 py-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-orange"
            aria-label={`${t('Season agenda')}: ${label}, ${title}`}
          >
            <span className="w-9 shrink-0 text-center leading-none" aria-hidden="true">
              <span className="block font-condensed text-lg font-bold">{fmt(iso, { day: 'numeric' })}</span>
              <span className="block text-[10px] font-semibold uppercase text-[#94a3b8] mt-0.5">{fmt(iso, { month: 'short' })}</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide">
                <span className={labelColor}>{label}</span>
                <span className="text-[#94a3b8] normal-case tracking-normal truncate">
                  · {KIND_LABEL[lang === 'es' ? 'es' : 'en'][item.kind]}
                  {isDue && due.length > 1 && <> · {t('1 of {n}', { n: due.length })}</>}
                </span>
              </span>
              <span className="block text-[13.5px] font-semibold leading-tight truncate mt-0.5">{title}</span>
              <span className="flex items-center gap-1 text-[11px] text-[#94a3b8] mt-0.5 truncate">
                <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {savedDay
                  ? t('Open the agenda · you are on {date}', { date: fmt(savedDay, { day: 'numeric', month: 'short' }) })
                  : t('Open the agenda · set the day of your save')}
              </span>
            </span>
          </button>
          {isDue && (
            <button
              type="button"
              onClick={decide}
              aria-label={`${t('Done in MyNBA')}: ${title}`}
              className="m-2 w-11 shrink-0 rounded-xl bg-brand-orange text-brand-navy inline-flex items-center justify-center cursor-pointer active:scale-95"
            >
              <Check className="w-5 h-5" strokeWidth={2.75} />
            </button>
          )}
        </div>
      </div>
      <UndoBar entry={undo.entry} onClose={undo.clear} />
    </>
  );
}

/** Desktop rows shown in the rail before «Open the full agenda». */
const RAIL_DUE = 6;
const RAIL_NEXT = 3;

/**
 * Desktop: the Agenda as a column on the right of every section, with what is due and what comes
 * next, so the list of tasks stays in view while you work in Trades, Rosters…
 */
export function AgendaRail({ state, onDecide, onOpenItem, onOpenAgenda }: NextUpProps) {
  const { t, lang, seasonShort } = usePrefs();
  const fmt = useDates();
  const text = useItemText();
  const undo = useUndo();
  const { ready, savedDay, day, due, upcoming } = useNextUp(state);
  if (!ready) return null;

  const nextStop = upcoming[0];

  const row = (item: AgendaItem, tone: 'late' | 'today' | 'next') => {
    const Icon = KIND_ICON[item.kind];
    const iso = item.date.slice(0, 10);
    const { title } = text(item, state);
    const edge = tone === 'late' ? 'border-l-red-600' : tone === 'today' ? 'border-l-brand-orange' : 'border-l-slate-300';
    const actionable = tone !== 'next' || !savedDay;
    return (
      <li key={item.id} className={`flex items-center gap-2 border-l-[3px] ${edge} rounded-lg bg-slate-50 pl-2 pr-1.5 py-1.5`}>
        <span className="w-8 shrink-0 text-center leading-none" aria-hidden="true">
          <span className="block font-condensed text-base font-bold text-slate-900">{fmt(iso, { day: 'numeric' })}</span>
          <span className="block text-[10px] font-semibold uppercase text-slate-500">{fmt(iso, { month: 'short' })}</span>
        </span>
        <button
          type="button"
          onClick={() => onOpenItem(item)}
          className="flex-1 min-w-0 text-left cursor-pointer group"
          title={title}
        >
          <span className={`flex items-center gap-1 text-[11px] font-semibold ${KIND_COLOR[item.kind]}`}>
            <Icon className="w-3 h-3" aria-hidden="true" />
            {KIND_LABEL[lang === 'es' ? 'es' : 'en'][item.kind]}
          </span>
          <span className="block text-[13px] font-semibold leading-snug text-slate-900 truncate group-hover:underline">{title}</span>
        </button>
        {actionable && (
          <button
            type="button"
            onClick={() => {
              onDecide(item, 'executed');
              undo.show({ title, status: 'executed', undo: () => onDecide(item, 'pending') });
            }}
            aria-label={`${t('Done in MyNBA')}: ${title}`}
            title={t('Done in MyNBA')}
            className="w-8 h-8 shrink-0 rounded-lg bg-brand-navy text-[#fff] dark:bg-brand-cream dark:text-brand-navy inline-flex items-center justify-center cursor-pointer hover:brightness-110"
          >
            <Check className="w-4 h-4" strokeWidth={2.5} />
          </button>
        )}
      </li>
    );
  };

  const heading = (label: string, count: number | null, color: string) => (
    <h3 className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${color} mt-3 mb-1.5`}>
      {label}
      {count !== null && <span className="tabular-nums">· {count}</span>}
    </h3>
  );

  const overdue = savedDay ? due.filter((i) => i.date.slice(0, 10) < day) : [];
  const today = savedDay ? due.filter((i) => i.date.slice(0, 10) === day) : [];
  const shownDue = (savedDay ? [...overdue, ...today] : due).slice(0, RAIL_DUE);
  const moreDue = (savedDay ? overdue.length + today.length : due.length) - shownDue.length;

  return (
    <aside
      aria-label={t('Season agenda')}
      className="hidden lg:flex flex-col w-80 xl:w-[360px] shrink-0 sticky top-[84px] self-start max-h-[calc(100vh-100px)] mt-8 mr-8 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onOpenAgenda}
        className="text-left bg-brand-navy text-[#fff] px-4 py-3 cursor-pointer hover:brightness-110 dark:bg-[#1b2d4d]"
      >
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">
          <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
          {savedDay ? `${t('Agenda')} · ${t('Your save is on')}` : `${t('Agenda')} · ${seasonShort(state.activeSeason)}`}
        </span>
        {savedDay ? (
          <span className="block font-condensed text-2xl font-bold uppercase tracking-wide mt-0.5">
            {fmt(savedDay, { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        ) : (
          <span className="block font-display text-[15px] font-bold leading-snug mt-0.5">{t('What day is your MyNBA save on?')}</span>
        )}
        {savedDay && nextStop && (
          <span className="mt-2 flex items-center gap-1.5 rounded-lg bg-brand-orange/20 px-2.5 py-1.5 text-[12.5px]">
            <Play className="w-3 h-3 shrink-0 text-brand-orange" aria-hidden="true" />
            {t('When you are done, sim to {date}.', { date: fmt(nextStop.date, { day: 'numeric', month: 'short' }) })}
          </span>
        )}
        {!savedDay && (
          <span className="mt-2 inline-flex items-center gap-1.5 min-h-8 px-3 rounded-lg bg-brand-orange text-brand-navy text-[13px] font-bold">
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            {t('Pick the day')}
          </span>
        )}
      </button>

      <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-3">
        {savedDay && due.length === 0 && (
          <p className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[12.5px] text-emerald-800">
            {t('Up to date with real life on this day.')}
          </p>
        )}
        {savedDay ? (
          <>
            {overdue.length > 0 && heading(t('Overdue'), overdue.length, 'text-red-600')}
            {overdue.length > 0 && <ul className="space-y-1.5">{shownDue.filter((i) => overdue.includes(i)).map((i) => row(i, 'late'))}</ul>}
            {today.length > 0 && shownDue.some((i) => today.includes(i)) && heading(t('Today'), today.length, 'text-brand-orange')}
            {today.length > 0 && <ul className="space-y-1.5">{shownDue.filter((i) => today.includes(i)).map((i) => row(i, 'today'))}</ul>}
          </>
        ) : (
          due.length > 0 && (
            <>
              {heading(t('First moves'), due.length, 'text-slate-600')}
              <ul className="space-y-1.5">{shownDue.map((i) => row(i, 'next'))}</ul>
            </>
          )
        )}
        {moreDue > 0 && (
          <button type="button" onClick={onOpenAgenda} className="mt-1.5 text-[12px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer">
            {t('and {n} more', { n: moreDue })}
          </button>
        )}
        {savedDay && upcoming.length > 0 && (
          <>
            {heading(t('Next'), null, 'text-slate-500')}
            <ul className="space-y-1.5">{upcoming.slice(0, RAIL_NEXT).map((i) => row(i, 'next'))}</ul>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenAgenda}
        className="flex items-center justify-between gap-2 px-4 py-3 border-t border-slate-200 text-[13px] font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
      >
        {t('Open the full agenda')}
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
      <UndoBar entry={undo.entry} onClose={undo.clear} />
    </aside>
  );
}
