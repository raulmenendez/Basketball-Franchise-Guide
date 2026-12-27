import { CalendarDays, RefreshCw } from 'lucide-react';
import { ERA, isCurrentSeason } from '../data/era';
import { readModernLive } from '../data/modern/live';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, SeasonId, TradeDecisionStatus } from '../types/nba';
import { AgendaItem } from '../utils/agenda';
import { AgendaView } from './AgendaView';
import type { MovePlayer } from './LineupPhoto';
import { FranchiseView } from './FranchiseView';
import { SeasonsView } from './SeasonsView';
import { TeamPlayView } from './TeamPlayView';

export type AgendaMode = 'date' | 'play' | 'seasons' | 'franchise';

interface AgendaPageProps {
  mode: AgendaMode;
  onModeChange: (mode: AgendaMode) => void;
  state: LeagueLedgerState;
  onSetDay: (day: string | null) => void;
  onDecide: (item: AgendaItem, status: TradeDecisionStatus) => void;
  onOpenItem: (item: AgendaItem) => void;
  onOpenSeason: (season: SeasonId) => void;
  onAdvance: (closed: SeasonId, next: SeasonId | null) => void;
  onOpenGameDay?: () => void;
  onOpenAdvisor?: () => void;
  onMovePlayer?: MovePlayer;
}

/** Agenda (by date, for the active season), your seasons next to the real ones, and what they add up to. */
export function AgendaPage({ mode, onModeChange: setMode, state, onSetDay, onDecide, onOpenItem, onOpenSeason, onAdvance, onOpenGameDay, onOpenAdvisor, onMovePlayer }: AgendaPageProps) {
  const { t, seasonShort, lang } = usePrefs();
  // Modern Era: when the app last read the real NBA's moves (it checks on entering the era).
  const live = isCurrentSeason(state.activeSeason) ? readModernLive() : null;
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const checked = live ? new Date(live.checkedAt) : null;
  const checkedToday = checked?.toDateString() === new Date().toDateString();
  const checkedLabel = checked
    ? checkedToday
      ? checked.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
      : checked.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
    : null;
  const tab = (m: AgendaMode, label: string) => (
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
    <div className="max-w-2xl lg:mx-auto">
      {mode === 'date' && (
        <header className="mb-3">
          <div className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5" />
            {t(ERA.name)}
            {!isCurrentSeason(state.activeSeason) && (
              <>
                {' '}
                · <span className="tabular-nums">{seasonShort(state.activeSeason)}</span>
              </>
            )}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{t('Season agenda')}</h1>
          {isCurrentSeason(state.activeSeason) && (
            <p className="mt-1 text-[11.5px] text-slate-500 flex items-center gap-1.5">
              <RefreshCw className="w-3 h-3 shrink-0" />
              {checkedLabel
                ? t(checkedToday ? 'Up to date with the real NBA · checked at {when} (Wikipedia)' : 'Up to date with the real NBA · checked on {when} (Wikipedia)', { when: checkedLabel })
                : t('New real NBA moves are added when you open the era (Wikipedia)')}
            </p>
          )}
        </header>
      )}
      <div role="tablist" aria-label={t('Season agenda')} className="flex p-[3px] rounded-xl bg-slate-100 mb-4">
        {tab('date', t('By date'))}
        {tab('play', t('Your play'))}
        {tab('seasons', t('Seasons'))}
        {tab('franchise', t('Franchise'))}
      </div>
      {mode === 'date' ? (
        <AgendaView state={state} onSetDay={onSetDay} onDecide={onDecide} onOpenItem={onOpenItem} onOpenGameDay={onOpenGameDay} onOpenAdvisor={onOpenAdvisor} onMovePlayer={onMovePlayer} onOpenSeasons={() => setMode('seasons')} />
      ) : mode === 'play' ? (
        <TeamPlayView state={state} onAdd={() => setMode('date')} />
      ) : mode === 'seasons' ? (
        <SeasonsView state={state} onOpenSeason={onOpenSeason} onAdvance={onAdvance} />
      ) : (
        <FranchiseView state={state} onOpenSeasons={() => setMode('seasons')} />
      )}
    </div>
  );
}
