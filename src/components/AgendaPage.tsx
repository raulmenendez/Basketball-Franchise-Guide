import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, SeasonId, TradeDecisionStatus } from '../types/nba';
import { AgendaItem } from '../utils/agenda';
import { AgendaView } from './AgendaView';
import { HistoryTimeline } from './HistoryTimeline';

type Mode = 'date' | 'seasons';
const MODE_KEY = 'ui-agenda-mode';

function readMode(): Mode {
  try {
    return localStorage.getItem(MODE_KEY) === 'seasons' ? 'seasons' : 'date';
  } catch {
    return 'date';
  }
}

interface AgendaPageProps {
  state: LeagueLedgerState;
  onSetDay: (day: string | null) => void;
  onDecide: (item: AgendaItem, status: TradeDecisionStatus) => void;
  onOpenItem: (item: AgendaItem) => void;
  onOpenSeason: (season: SeasonId) => void;
}

/** Agenda (by date, for the active season) and the Historical Timeline (by season), one tap apart. */
export function AgendaPage({ state, onSetDay, onDecide, onOpenItem, onOpenSeason }: AgendaPageProps) {
  const { t, seasonShort } = usePrefs();
  const [mode, setModeState] = useState<Mode>(readMode);
  const setMode = (m: Mode) => {
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* ignore */
    }
  };

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => setMode(m)}
      className={`flex-1 min-h-9 rounded-lg text-[13px] cursor-pointer transition-colors ${
        mode === m ? 'bg-white text-slate-900 font-semibold shadow-sm' : 'text-slate-500 font-medium hover:text-slate-900'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-2xl">
      {mode === 'date' && (
        <header className="mb-3">
          <div className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5" />
            {t(ERA.name)} · <span className="tabular-nums">{seasonShort(state.activeSeason)}</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{t('Season agenda')}</h1>
        </header>
      )}
      <div role="tablist" aria-label={t('Season agenda')} className="flex p-[3px] rounded-xl bg-slate-100 mb-4">
        {tab('date', t('By date'))}
        {tab('seasons', t('By season'))}
      </div>
      {mode === 'date' ? (
        <AgendaView state={state} onSetDay={onSetDay} onDecide={onDecide} onOpenItem={onOpenItem} />
      ) : (
        <HistoryTimeline state={state} onOpenSeason={onOpenSeason} />
      )}
    </div>
  );
}
