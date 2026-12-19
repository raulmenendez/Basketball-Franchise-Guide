import { ArrowLeftRight, Cross, HeartPulse, Trash2, UserMinus, UserX } from 'lucide-react';
import { useEffect } from 'react';
import type { Player } from '../types/nba';
import { usePrefs } from '../i18n/PreferencesContext';
import { HonorBadge } from './HonorBadge';

interface PlayerActionSheetProps {
  player: Player;
  canTrade: boolean;
  canRemoveCustom: boolean;
  onClose: () => void;
  onTrade: () => void;
  onRetire: () => void;
  onRelease: () => void;
  onRemoveCustom: () => void;
  /** Injury note (live league only, shown with canTrade). */
  injured?: boolean;
  onToggleInjury?: () => void;
}

/**
 * Phone-only bottom sheet with a roster row's actions. Replacing the three
 * per-row buttons with one "⋯" button leaves room for the full player name
 * and honor badge on a single line.
 */
export function PlayerActionSheet({
  player,
  canTrade,
  canRemoveCustom,
  onClose,
  onTrade,
  onRetire,
  onRelease,
  onRemoveCustom,
  injured,
  onToggleInjury,
}: PlayerActionSheetProps) {
  const { t } = usePrefs();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const run = (action: () => void) => () => {
    onClose();
    action();
  };

  const itemClass =
    'w-full flex items-center gap-3 px-5 min-h-12 text-sm font-medium text-left cursor-pointer hover:bg-slate-50';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-action-sheet-title"
      onClick={onClose}
    >
      <div
        className="bg-white border-t border-slate-200 rounded-t-2xl w-full pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <h2 id="player-action-sheet-title" className="font-display text-base font-bold text-slate-900">
              {player.name}
            </h2>
            <HonorBadge playerId={player.id} />
          </div>
          <div className="font-mono text-xs text-slate-500 tabular-nums">
            {player.pos}{player.jersey ? ` · #${player.jersey}` : ''}
          </div>
        </div>
        <div className="py-1">
          {canTrade && (
            <>
              <button type="button" onClick={run(onTrade)} className={`${itemClass} text-red-700`}>
                <ArrowLeftRight className="w-4 h-4" />
                {t('Trade')}
              </button>
              <button type="button" onClick={run(onRetire)} className={`${itemClass} text-slate-700`}>
                <UserMinus className="w-4 h-4" />
                {t('Retire')}
              </button>
              <button type="button" onClick={run(onRelease)} className={`${itemClass} text-slate-700`}>
                <UserX className="w-4 h-4" />
                {t('Release')}
              </button>
              {onToggleInjury && (
                <button type="button" onClick={run(onToggleInjury)} className={`${itemClass} ${injured ? 'text-emerald-700' : 'text-slate-700'}`}>
                  {injured ? <HeartPulse className="w-4 h-4" /> : <Cross className="w-4 h-4" />}
                  {injured ? t('Mark as healthy again') : t('Mark as injured')}
                </button>
              )}
            </>
          )}
          {canRemoveCustom && (
            <button type="button" onClick={run(onRemoveCustom)} className={`${itemClass} text-red-700`}>
              <Trash2 className="w-4 h-4" />
              {t('Remove custom player')}
            </button>
          )}
        </div>
        <div className="px-4 pt-1 pb-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-11 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 cursor-pointer"
          >
            {t('Cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
