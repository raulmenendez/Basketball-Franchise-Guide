import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';

/** Teams a power ranking shows before unfolding it. */
const TOP = 10;

/**
 * A power ranking opens on its top 10 (plus your team, wherever it is) and folds the rest.
 * `shows` says whether the team in that position is visible.
 */
export function usePowerFold(ids: string[], myTeam: string | null) {
  const [open, setOpen] = useState(false);
  const shows = (id: string, i: number) => open || i < TOP || id === myTeam;
  const folded = ids.filter((id, i) => i >= TOP && id !== myTeam).length;
  return { shows, folded, open, toggle: () => setOpen((o) => !o) };
}

export function PowerFoldButton({ folded, open, toggle }: Pick<ReturnType<typeof usePowerFold>, 'folded' | 'open' | 'toggle'>) {
  const { t } = usePrefs();
  if (!folded) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={open}
      className="w-full min-h-11 flex items-center justify-center gap-1.5 border-t border-slate-100 dark:border-slate-200 text-[13px] font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
    >
      {open ? t('Show only the top 10') : t('See the other {n} teams', { n: folded })}
      <ChevronDown aria-hidden="true" className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
  );
}
