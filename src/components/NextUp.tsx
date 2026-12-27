import { Check, ChevronUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ERA } from '../data/era';
import { isSeasonReady } from '../data/eras';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, TradeDecisionStatus } from '../types/nba';
import { addDays, agendaDateOf, AgendaItem, agendaItems, isDecided, seasonWindow } from '../utils/agenda';
import { useSwipeAway } from '../utils/useSwipeAway';
import { useItemText } from './AgendaView';
import { KIND_LABEL } from './MoveCard';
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

/** Swiped away: it stays hidden in every section until the app is loaded again, so it is not stored. */
let swipedAway = false;

/**
 * Phones and portrait tablets: the next Agenda task, docked above the bottom bar in every section, so the
 * Agenda is never more than a glance away. Tap it to open the Agenda; ✓ marks it done in MyNBA.
 * A swipe to either side puts it away until the next time the app is loaded.
 */
export function NextUpStrip({ state, onDecide, onOpenAgenda }: NextUpProps) {
  const { t, lang } = usePrefs();
  const fmt = useDates();
  const text = useItemText();
  const undo = useUndo();
  const { ready, savedDay, day, due, upcoming } = useNextUp(state);
  const item = due[0] ?? upcoming[0];
  const [away, setAway] = useState(swipedAway);
  const swipe = useSwipeAway(() => { swipedAway = true; setAway(true); });
  const visible = ready && !!item && !away;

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
        <div {...swipe} className="max-w-2xl mx-auto flex items-stretch rounded-2xl overflow-hidden bg-brand-navy text-[#fff] shadow-xl ring-1 ring-[#fff]/10 dark:bg-[#1b2d4d]">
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
