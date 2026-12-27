import { CalendarDays, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { ERA, isCurrentSeason } from '../data/era';
import { isSeasonReady } from '../data/eras';
import { readModernLive } from '../data/modern/live';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, SeasonId, TradeDecisionStatus } from '../types/nba';
import { AgendaItem } from '../utils/agenda';
import { AgendaView } from './AgendaView';
import type { MovePlayer } from './LineupPhoto';
import { useMyTeam } from '../myTeam';
import { LeagueHead } from './LeagueHead';
import { SaveWeek } from './SaveWeek';
import { TeamHero } from './TeamHero';
import { SeasonsView } from './SeasonsView';
import { YourTeam } from './YourTeam';

export type AgendaMode = 'date' | 'team' | 'league' | 'history';

interface AgendaPageProps {
  mode: AgendaMode;
  onModeChange: (mode: AgendaMode) => void;
  /** Your league, where it is an option of this page: on wide screens it is a section of its own. */
  league?: ReactNode;
  /** On a column beside the sections, instead of a page of its own. */
  wide?: boolean;
  /** The week of your save is in the band of your team, over both columns. */
  weekAbove?: boolean;
  /** Goes under the header of your team. */
  notice?: ReactNode;
  /** Day on screen, which may not be the one of your save (null until you say it). */
  shown: string | null;
  /** Null goes back to the day of your save. */
  onShow: (day: string | null) => void;
  /** Moves your save to that day. */
  onAdvanceDay: (day: string) => void;
  onOpenCalendar: (day?: string) => void;
  state: LeagueLedgerState;
  onSetDay: (day: string | null) => void;
  onDecide: (item: AgendaItem, status: TradeDecisionStatus) => void;
  onOpenItem: (item: AgendaItem) => void;
  onOpenSeason: (season: SeasonId) => void;
  onAdvance: (closed: SeasonId, next: SeasonId | null) => void;
  onOpenGameDay?: (day?: string) => void;
  onOpenAdvisor?: () => void;
  onMovePlayer?: MovePlayer;
}

/** Home: the agenda by date, your team, your league (on phones) and the story of your save. */
export function AgendaPage({ mode, onModeChange: setMode, league, wide = false, weekAbove = false, notice, shown, onShow, onAdvanceDay, onOpenCalendar, state, onSetDay, onDecide, onOpenItem, onOpenSeason, onAdvance, onOpenGameDay, onOpenAdvisor, onMovePlayer }: AgendaPageProps) {
  const { t, seasonShort, lang } = usePrefs();
  const { teamId } = useMyTeam();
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

  const synced = isCurrentSeason(state.activeSeason) && (
    <p className="text-[11.5px] text-slate-500 flex items-center gap-1.5">
      <RefreshCw className="w-3 h-3 shrink-0" />
      {checkedLabel
        ? t(checkedToday ? 'Up to date with the real NBA · checked at {when} (Wikipedia)' : 'Up to date with the real NBA · checked on {when} (Wikipedia)', { when: checkedLabel })
        : t('New real NBA moves are added when you open the era (Wikipedia)')}
    </p>
  );
  const byDate = mode === 'date' && isSeasonReady(ERA, state.activeSeason);
  const inBand = weekAbove && Boolean(teamId);
  const inHero = !wide && Boolean(teamId);
  const week = <SaveWeek state={state} shown={shown} onShow={onShow} onOpenCalendar={onOpenCalendar} />;

  return (
    <div className="home-hero max-w-2xl mx-auto">
      {/* The week goes inside the header of your team on phones; in the column, on a card of its own unless the band has it */}
      {byDate && inHero && <TeamHero key={teamId} season={state.activeSeason}>{week}</TeamHero>}
      {mode === 'league' && league && <LeagueHead state={state} world="mine" />}
      {notice}
      {mode === 'date' && !(byDate && inHero) && !inBand && (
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
          {synced && <div className="mt-1">{synced}</div>}
        </header>
      )}
      <div role="tablist" aria-label={t('Season agenda')} className="flex p-[3px] rounded-xl bg-slate-100 mb-4">
        {tab('date', t(wide ? 'Your day' : 'Day'))}
        {tab('team', t('Your team'))}
        {league && tab('league', t('League'))}
        {tab('history', t('History'))}
      </div>
      {byDate && !inHero && !inBand && (
        <section className="wk-card" aria-label={t('Your save is on')}>
          {week}
        </section>
      )}
      {mode === 'date' ? (
        <>
          <AgendaView
            state={state}
            shown={shown}
            wide={wide}
            onShow={onShow}
            onAdvanceDay={onAdvanceDay}
            onOpenCalendar={onOpenCalendar}
            onSetDay={onSetDay}
            onDecide={onDecide}
            onOpenItem={onOpenItem}
            onOpenGameDay={onOpenGameDay}
            onOpenAdvisor={onOpenAdvisor}
            onMovePlayer={onMovePlayer}
            onOpenSeasons={() => setMode('history')}
          />
          {(inBand || (byDate && inHero)) && synced && <div className="mt-5 flex justify-center">{synced}</div>}
        </>
      ) : mode === 'team' ? (
        <YourTeam state={state} onAdd={() => setMode('date')} />
      ) : mode === 'league' ? (
        league
      ) : (
        <SeasonsView state={state} onOpenSeason={onOpenSeason} onAdvance={onAdvance} />
      )}
    </div>
  );
}
