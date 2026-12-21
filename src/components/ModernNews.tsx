import { ArrowLeftRight, ChevronRight, Flame, Trophy, X } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';

const DISMISS_KEY = 'ui-modern-news-dismissed';

type Seen = { trades: number; rumors: number; results?: number };

function readDismissed(): Seen | null {
  try {
    const raw = sessionStorage.getItem(DISMISS_KEY);
    return raw ? (JSON.parse(raw) as Seen) : null;
  } catch {
    return null;
  }
}

interface ModernNewsProps {
  /** Real trades already made in the NBA that are still to do in your save. */
  pendingTrades: number;
  /** Rumor headlines you have not seen yet. */
  newRumors: number;
  /** Real NBA results not seen yet in Clasificación. */
  newResults?: number;
  onOpenPendingTrades: () => void;
  onOpenRumors: () => void;
  onOpenResults?: () => void;
}

/**
 * Modern Era: notice shown on entering the era with what changed in the real NBA — real trades
 * still to do in your save, new rumors and new results. Closing it (or following one of its links) hides it
 * for this app session, until a count goes up.
 */
export function ModernNews({ pendingTrades, newRumors, newResults = 0, onOpenPendingTrades, onOpenRumors, onOpenResults }: ModernNewsProps) {
  const { t } = usePrefs();
  const [dismissed, setDismissed] = useState(readDismissed);
  if (!pendingTrades && !newRumors && !newResults) return null;
  if (dismissed && pendingTrades <= dismissed.trades && newRumors <= dismissed.rumors && newResults <= (dismissed.results ?? 0)) return null;

  const dismiss = () => {
    const seen = { trades: pendingTrades, rumors: newRumors, results: newResults };
    try {
      sessionStorage.setItem(DISMISS_KEY, JSON.stringify(seen));
    } catch {
      /* ignore */
    }
    setDismissed(seen);
  };
  const row = (icon: ReactNode, text: string, action: string, onClick: () => void) => (
    <button type="button" onClick={() => {
      dismiss();
      onClick();
    }}
      className="w-full flex items-center gap-2.5 px-3 py-2 min-h-11 text-left rounded-lg bg-white/70 hover:bg-white cursor-pointer transition-colors dark:bg-slate-900/40">
      <span className="shrink-0">{icon}</span>
      <span className="flex-1 min-w-0 text-[13px] font-semibold text-slate-900 leading-snug">{text}</span>
      <span className="shrink-0 inline-flex items-center text-xs font-semibold text-brand-ink">
        {action}
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
      </span>
    </button>
  );

  return (
    <section role="status" aria-label={t('News from the real NBA')}
      className="mb-4 rounded-xl border border-red-200 bg-red-50 p-2.5 dark:border-red-900/60 dark:bg-red-950/30">
      <div className="flex items-center justify-between gap-2 pl-1 pb-1.5">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
          {t('News from the real NBA')}
        </h2>
        <button type="button" onClick={dismiss} aria-label={t('Close')}
          className="min-w-8 min-h-8 -m-1 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 cursor-pointer">
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-1.5">
        {pendingTrades > 0 &&
          row(
            <ArrowLeftRight className="w-4 h-4 text-red-600" aria-hidden="true" />,
            pendingTrades === 1
              ? t('1 real trade already made, still to do in your save')
              : t('{n} real trades already made, still to do in your save', { n: pendingTrades }),
            t('Do them'),
            onOpenPendingTrades
          )}
        {newRumors > 0 &&
          row(
            <Flame className="w-4 h-4 text-amber-600" aria-hidden="true" />,
            newRumors === 1 ? t('1 new trade rumor') : t('{n} new trade rumors', { n: newRumors }),
            t('Read'),
            onOpenRumors
          )}
        {newResults > 0 &&
          onOpenResults &&
          row(
            <Trophy className="w-4 h-4 text-sky-700 dark:text-sky-300" aria-hidden="true" />,
            newResults === 1 ? t('1 new real result') : t('{n} new real results', { n: newResults }),
            t('See'),
            onOpenResults
          )}
      </div>
    </section>
  );
}
