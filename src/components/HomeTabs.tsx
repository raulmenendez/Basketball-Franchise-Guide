import { hasRealLeague } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { LEAGUE, useLeagueLogo } from '../leagueLogo';
import type { SeasonId } from '../types/nba';
import { badgeLabel, NavBadge } from '../utils/pendingBadges';
import type { AgendaMode } from './AgendaPage';

/**
 * The options of your save and, in a box of its own after them, the real league behind its logo. On a wide screen,
 * where your league and the real one are sections of the bar, only the first ones.
 */
export function HomeTabs({ mode, season, wide = false, onMode, onReal, badge }: {
  mode: AgendaMode | 'real';
  season: SeasonId;
  wide?: boolean;
  onMode: (mode: AgendaMode) => void;
  onReal: () => void;
  /** Real results not seen yet. */
  badge?: NavBadge;
}) {
  const { t } = usePrefs();
  const logo = useLeagueLogo();
  const real = mode === 'real';
  const label = badge ? `${t('Real NBA')}, ${badgeLabel(badge, t)}` : t('Real NBA');
  const tab = (m: AgendaMode, text: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => onMode(m)}
      className={`flex-auto min-w-0 px-0.5 rounded-lg text-[13px] whitespace-nowrap cursor-pointer transition-colors ${wide ? 'min-h-9' : 'min-h-[42px]'} ${
        mode === m ? 'bg-white text-slate-900 font-semibold shadow-sm' : 'text-slate-500 font-medium hover:text-slate-900'
      }`}
    >
      {text}
    </button>
  );
  return (
    <div className="flex items-stretch gap-1.5 min-[375px]:gap-2.5 mb-4">
      <div role="tablist" aria-label={t('Season agenda')} className="flex-1 min-w-0 flex p-[3px] rounded-xl bg-slate-100">
        {tab('date', t(wide ? 'Your day' : 'Day'))}
        {tab('team', t('Your team'))}
        {!wide && tab('league', t('League'))}
        {tab('history', t('History'))}
      </div>
      {!wide && hasRealLeague(season) && (
        <button
          type="button"
          onClick={onReal}
          aria-current={real ? 'page' : undefined}
          aria-label={label}
          title={label}
          className={`relative shrink-0 w-[46px] min-[375px]:w-[54px] inline-flex items-center justify-center rounded-xl bg-white cursor-pointer active:scale-[0.97] ${
            real ? 'ring-2 ring-inset ring-[#0369a1] dark:ring-sky-400' : 'ring-1 ring-inset ring-slate-200'
          }`}
        >
          {logo ? (
            <img src={logo} alt="" draggable={false} className="w-10 h-[38px] object-contain" />
          ) : (
            <span className="font-condensed text-xl font-extrabold leading-none text-slate-900">{LEAGUE.name}</span>
          )}
          {badge && 'count' in badge && (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#dc2626] text-[#fff] text-[10.5px] font-bold leading-[18px] text-center tabular-nums"
            >
              {badge.count > 99 ? '99+' : badge.count}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
