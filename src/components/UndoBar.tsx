import { useEffect, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { TradeDecisionStatus } from '../types/nba';

export interface UndoEntry {
  title: string;
  /** What was decided; without it the title says it all. */
  status?: TradeDecisionStatus;
  undo: () => void;
}

/** Last decision taken on a card, with a way to take it back for a few seconds. */
export function useUndo() {
  const [entry, setEntry] = useState<UndoEntry | null>(null);
  useEffect(() => {
    if (!entry) return;
    const id = window.setTimeout(() => setEntry(null), 5000);
    return () => window.clearTimeout(id);
  }, [entry]);
  return { entry, show: setEntry, clear: () => setEntry(null) };
}

/** «Done · {move} · Undo» bar above the bottom navigation. */
export function UndoBar({ entry, onClose }: { entry: UndoEntry | null; onClose: () => void }) {
  const { t } = usePrefs();
  if (!entry) return null;
  return (
    <div
      role="status"
      className="fixed bottom-[calc(5.5rem+var(--dock,0px)+env(safe-area-inset-bottom))] lg:bottom-5 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[420px] z-50 flex items-center gap-3 rounded-xl bg-[#0f172a] text-[#fff] pl-4 pr-1.5 py-1.5 shadow-lg"
    >
      <span className="flex-1 min-w-0 text-[13px] truncate">
        {entry.status ? (
          <>
            {entry.status === 'executed' ? t('Marked as done') : t('Marked as skipped')}
            {' · '}
            <span className="text-[#cbd5e1]">{entry.title}</span>
          </>
        ) : (
          entry.title
        )}
      </span>
      <button
        type="button"
        onClick={() => {
          entry.undo();
          onClose();
        }}
        className="min-h-10 px-3 rounded-lg text-[13px] font-bold text-brand-orange hover:bg-[#fff]/10 cursor-pointer"
      >
        {t('Undo')}
      </button>
    </div>
  );
}
