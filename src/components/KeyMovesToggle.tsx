import { Eye, Star } from 'lucide-react';
import { usePrefs } from '../i18n/PreferencesContext';

/**
 * Line under the filters: by default only key moves (starters and rotation) are listed and
 * counted; "See all moves" brings back the depth moves. The choice is shared by every list.
 */
export function KeyMovesToggle({ hiddenCount }: { hiddenCount: number }) {
  const { t, showAllMoves, setShowAllMoves } = usePrefs();
  if (!showAllMoves && hiddenCount === 0) return null;
  return (
    <div className="flex items-center gap-2 sm:gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
      {showAllMoves ? (
        <Eye className="w-4 h-4 shrink-0 text-slate-500" aria-hidden />
      ) : (
        <Star className="w-4 h-4 shrink-0 text-brand-orange" aria-hidden />
      )}
      <span className="flex-1 min-w-0">
        {showAllMoves ? (
          t('All moves, bench included')
        ) : (
          <>
            <span className="font-semibold text-slate-800">{t('Key moves only')}</span>
            <span className="hidden sm:inline"> · {t('starters and rotation')}</span>
            {' · '}
            {hiddenCount === 1 ? t('1 bench move hidden') : t('{n} bench moves hidden', { n: hiddenCount })}
          </>
        )}
      </span>
      <button
        type="button"
        onClick={() => setShowAllMoves(!showAllMoves)}
        className="shrink-0 px-3 py-1.5 min-h-9 rounded-md border border-slate-300 bg-white text-slate-800 font-medium hover:bg-slate-100 cursor-pointer whitespace-nowrap"
      >
        {showAllMoves ? t('Key moves only') : t('See all moves')}
      </button>
    </div>
  );
}
