import { ChevronRight, Target } from 'lucide-react';
import { useAdvice } from '../hooks/useAdvice';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import type { LeagueLedgerState } from '../types/nba';
import { TeamCrest } from './TeamCrest';

/** Agenda: the first positions to improve and the best option for each, one tap from the advisor. */
export function AdvisorCard({ state, onOpen }: { state: LeagueLedgerState; onOpen: () => void }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const { advice } = useAdvice(state);
  const top = (advice?.needs ?? []).filter((n) => n.options.length).slice(0, 3);
  if (!top.length) return null;
  return (
    <section className="mt-3 bg-white border border-slate-200 rounded-xl overflow-hidden" aria-labelledby="advisor-card">
      <h2 id="advisor-card" className="flex items-center gap-2 px-3 pt-3 pb-1 font-display text-[14.5px] font-bold text-slate-900">
        <Target className="w-4 h-4 text-slate-500" aria-hidden="true" />
        {t('What to improve first')}
      </h2>
      <ul className="px-3 divide-y divide-slate-100">
        {top.map((n) => {
          const o = n.options[0];
          return (
            <li key={n.pos} className="flex items-center gap-2.5 py-2">
              <span className="shrink-0 w-8 h-8 inline-flex items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-bold text-slate-700">{n.pos}</span>
              <span className="flex-1 min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900">{o.target.player.name} · {o.target.ovr}</span>
                <span className="block truncate text-xs text-slate-500">
                  {o.kind === 'free' ? t('Free agent') : t('Trade with {team}', { team: getLook(o.teamId)?.name ?? o.teamId })}
                </span>
              </span>
              {o.kind === 'trade' && <TeamCrest teamId={o.teamId} size="sm" />}
              <span className="shrink-0 w-7 text-right text-sm font-bold text-emerald-700 tabular-nums" title={t('What your team gains')}>
                +{Math.max(1, Math.round(o.gain))}
              </span>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={onOpen}
        className="w-full flex items-center justify-center gap-1 min-h-11 border-t border-slate-100 text-[13px] font-semibold text-brand-ink hover:bg-slate-50 cursor-pointer">
        {t('Open the signings advisor')}
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </section>
  );
}
