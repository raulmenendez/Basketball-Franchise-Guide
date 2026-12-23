import { ChevronDown, Cross } from 'lucide-react';
import { ReactNode, useId, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';

/** Bench block of a team card: folded to one line with its player count until you tap it. */
export function BenchFold({
  label,
  count,
  injured = 0,
  children,
}: {
  label: string;
  count: number;
  /** Injured bench players, flagged on the folded line so they are not missed. */
  injured?: number;
  children: ReactNode;
}) {
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  return (
    <div className="mt-3 border-t border-slate-100">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={bodyId}
        className="w-full min-h-11 sm:min-h-9 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 hover:text-slate-900 tracking-wide cursor-pointer"
      >
        <span>{label}</span>
        <span className="inline-flex items-center gap-1.5 font-mono font-normal tabular-nums">
          {injured > 0 && (
            <span className="inline-flex items-center gap-0.5 text-red-700">
              <Cross className="w-3 h-3" aria-label={t('Injured')} />
              {injured}
            </span>
          )}
          {count}
          <ChevronDown aria-hidden="true" className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      <p id={bodyId} hidden={!open} className="text-xs text-slate-600 leading-relaxed">
        {children}
      </p>
    </div>
  );
}
