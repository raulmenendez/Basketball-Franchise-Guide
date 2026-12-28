import { Clock } from 'lucide-react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { SeasonId } from '../types/nba';

/** Shown for seasons of an era whose trades and retirements are still being researched. */
export function SeasonInPreparation({ season, message }: { season: SeasonId; message?: string }) {
  const { t, seasonLabel, eraNote } = usePrefs();
  return (
    <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 sm:p-10 text-center">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-50 text-red-700 mb-3">
        <Clock className="w-6 h-6" />
      </span>
      <h3 className="ui-h text-slate-900">
        {t('{season}: data in preparation', { season: seasonLabel(season) })}
      </h3>
      <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto">{eraNote(season)}</p>
      <p className="mt-3 text-xs text-slate-500 max-w-md mx-auto">
        {message ??
          t('The {era} is being added in phases. This season’s trades, retirements and sliders will arrive in the next update; your progress in earlier seasons is kept.', {
            era: t(ERA.name),
          })}
      </p>
    </div>
  );
}
