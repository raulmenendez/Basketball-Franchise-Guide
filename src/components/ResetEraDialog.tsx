import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useEffect } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';

/**
 * Asks before starting an era's simulation over, listing everything that is erased.
 * Used from ⚙ inside the era and from the era's tile on the start screen.
 */
export function ResetEraDialog({
  eraName,
  startLabel,
  onCancel,
  onConfirm,
}: {
  eraName: string;
  startLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = usePrefs();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const items = [
    t('Trades, signings and retirements you marked'),
    t('Trades, players and roster moves you created'),
    t('The day you set in the Agenda'),
    t('Game Day: games, results and W-L'),
    t('The seasons you closed'),
    t('The team OVRs you noted'),
    t('The settings you ticked in Era Setup'),
    t('The team you play with'),
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="reset-era-title"
      aria-describedby="reset-era-desc"
      onClick={onCancel}
    >
      <div
        className="bg-white text-slate-900 border border-slate-200 rounded-t-2xl sm:rounded-xl max-w-md w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-full bg-red-50 text-red-700 border border-red-200">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="reset-era-title" className="ui-h">
              {t('Reset the {era}?', { era: eraName })}
            </h2>
            <p id="reset-era-desc" className="mt-1 text-sm text-slate-600 leading-snug">
              {t('You start a new simulation from {start}. This erases on this device:', { start: startLabel })}
            </p>
          </div>
        </div>
        <ul className="space-y-1.5 text-sm text-slate-700">
          {items.map((it) => (
            <li key={it} className="flex gap-2">
              <span className="mt-[7px] w-1.5 h-1.5 shrink-0 rounded-full bg-red-600" aria-hidden="true" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs font-semibold text-red-700">{t('It cannot be undone. Your other eras are kept.')}</p>
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="px-4 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-sm sm:text-xs font-medium text-slate-700 cursor-pointer"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-11 sm:min-h-9 rounded-md bg-red-700 hover:bg-red-800 text-[#fff] text-sm sm:text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {t('Reset era')}
          </button>
        </div>
      </div>
    </div>
  );
}
