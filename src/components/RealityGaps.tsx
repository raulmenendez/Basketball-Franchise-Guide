import { ArrowLeftRight, Check, ChevronRight, PenLine, UserPlus, X } from 'lucide-react';
import { ReactNode, useEffect } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { RealityGap } from '../utils/realityGaps';
import { RealRowComparison, RETIRED_LOCATION } from '../utils/realRosters';

export interface GapHandlers {
  onJumpToTeamTrades: (teamId: string) => void;
  onJumpToTeamSignings: (teamId: string) => void;
  /** Release the player from his current team (if any) and sign him with his real team. */
  onBringToRealTeam: (playerId: string, fromTeamId: string | null, toTeamId: string) => void;
}

const mpgText = (mpg: number, lang: string) => (lang === 'es' ? mpg.toFixed(1).replace('.', ',') : mpg.toFixed(1));

/** "Starter · 15.8 min · now with SAS" */
function GapDetail({ gap }: { gap: RealityGap }) {
  const { t, lang } = usePrefs();
  const a = gap.action;
  const where =
    a.kind === 'elsewhere'
      ? t('now with {team}', { team: a.teamId })
      : a.kind === 'retired'
        ? t('retired in your league')
        : a.kind === 'free-agent'
          ? t('free agent')
          : gap.row.liveTeamId && gap.row.liveTeamId !== RETIRED_LOCATION
            ? t('now with {team}', { team: gap.row.liveTeamId })
            : t('free agent');
  return (
    <>
      {gap.row.isStarter ? t('Starter') : t('Rotation')} ·{gap.row.row[4] > 0 && ` ${mpgText(gap.row.row[4], lang)} min ·`} {where}
    </>
  );
}

/** The one action that fixes the gap: open the pending historical move, or move the player in one tap. */
export function GapActionButton({ gap, handlers, onDone }: { gap: RealityGap; handlers: GapHandlers; onDone?: () => void }) {
  const { t } = usePrefs();
  const a = gap.action;
  const cls =
    'inline-flex items-center gap-1 min-h-11 sm:min-h-8 px-1 text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0';
  const run = (fn: () => void) => () => {
    onDone?.();
    fn();
  };
  if (a.kind === 'retired') {
    return <span className="text-[11px] text-slate-500 shrink-0">{t('Retired')}</span>;
  }
  if (a.kind === 'trade') {
    return (
      <button type="button" className={`${cls} text-emerald-700 hover:text-emerald-800`} onClick={run(() => handlers.onJumpToTeamTrades(gap.teamId))}>
        <ArrowLeftRight className="w-3.5 h-3.5" />
        {t('Go to trade')}
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    );
  }
  if (a.kind === 'signing') {
    return (
      <button type="button" className={`${cls} text-emerald-700 hover:text-emerald-800`} onClick={run(() => handlers.onJumpToTeamSignings(gap.teamId))}>
        <PenLine className="w-3.5 h-3.5" />
        {t('Go to signing')}
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    );
  }
  const from = a.kind === 'elsewhere' ? a.teamId : null;
  return (
    <button
      type="button"
      className={`${cls} text-red-700 hover:text-red-800`}
      title={from ? t('Release from {from} and sign with {to}', { from, to: gap.teamId }) : t('Sign with {to}', { to: gap.teamId })}
      onClick={run(() => handlers.onBringToRealTeam(gap.row.player!.id, from, gap.teamId))}
    >
      <UserPlus className="w-3.5 h-3.5" />
      {t('Move to {team}', { team: gap.teamId })}
    </button>
  );
}

/** Box at the bottom of a team card: who the real team had that yours does not. */
export function TeamGapsNote({ gaps, handlers }: { gaps: RealityGap[]; handlers: GapHandlers }) {
  const { t } = usePrefs();
  if (gaps.length === 0) return null;
  return (
    <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2">
      <div className="text-[11px] font-semibold text-amber-900">{t('Missing from the real roster')}</div>
      <ul className="divide-y divide-amber-300/50">
        {gaps.map((gap) => (
          <li key={gap.row.row[0]} className="flex items-center justify-between gap-2 py-0.5">
            <span className="min-w-0 text-xs leading-snug">
              <span className="font-semibold text-slate-900">{gap.row.player?.name ?? gap.row.row[0]}</span>
              <span className="block text-[11px] text-slate-600">
                <GapDetail gap={gap} />
              </span>
            </span>
            <GapActionButton gap={gap} handlers={handlers} />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface RealityGapsSheetProps {
  seasonText: string;
  gaps: RealityGap[];
  /** Players who left their real team mid-season in a move you already made (they count as done). */
  leftMidSeason: { teamId: string; row: RealRowComparison }[];
  handlers: GapHandlers;
  onClose: () => void;
}

/** Everything that keeps your league from 100% real, starters first, each with its fix. */
export function RealityGapsSheet({ seasonText, gaps, leftMidSeason, handlers, onClose }: RealityGapsSheetProps) {
  const { t } = usePrefs();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const groups: [string, RealityGap[]][] = [
    [t('Starters'), gaps.filter((g) => g.row.isStarter)],
    [t('Rotation'), gaps.filter((g) => !g.row.isStarter)],
  ];

  const row = (key: string, teamId: string, name: string, detail: ReactNode, action: ReactNode) => (
    <li key={key} className="flex items-center gap-3 px-3 py-2 bg-white border border-slate-200 rounded-lg">
      <span className="font-mono text-[11px] font-bold bg-slate-900 text-white rounded px-1.5 py-1 shrink-0">{teamId}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-900 truncate">{name}</span>
        <span className="block text-[11px] text-slate-500 leading-snug">{detail}</span>
      </span>
      {action}
    </li>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reality-gaps-title"
      onClick={onClose}
    >
      <div
        className="bg-slate-50 border-t sm:border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg max-h-[85vh] flex flex-col pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="reality-gaps-title" className="font-display text-base font-bold text-slate-900">
              {t('What’s missing for 100%')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {gaps.length === 1
                ? t('Real {season} · 1 pending', { season: seasonText })
                : t('Real {season} · {n} pending', { season: seasonText, n: gaps.length })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close')}
            className="inline-flex items-center justify-center min-w-11 min-h-11 -mr-2 -mt-2 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-4 sm:px-5 py-3 space-y-4">
          {gaps.length === 0 && (
            <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
              <Check className="w-4 h-4" />
              {t('Every tracked real player is on his real team.')}
            </p>
          )}
          {groups.map(([title, list]) =>
            list.length === 0 ? null : (
              <section key={title}>
                <h3 className="text-[11px] font-semibold tracking-wide text-slate-500 mb-1.5">
                  {title} · {list.length}
                </h3>
                <ul className="space-y-1.5">
                  {list.map((gap) =>
                    row(
                      `${gap.teamId}-${gap.row.row[0]}`,
                      gap.teamId,
                      gap.row.player?.name ?? gap.row.row[0],
                      <GapDetail gap={gap} />,
                      <GapActionButton gap={gap} handlers={handlers} onDone={onClose} />
                    )
                  )}
                </ul>
              </section>
            )
          )}
          {leftMidSeason.length > 0 && (
            <section>
              <h3 className="text-[11px] font-semibold tracking-wide text-slate-500 mb-1.5">
                {t('Already counted (left mid-season)')}
              </h3>
              <ul className="space-y-1.5">
                {leftMidSeason.map(({ teamId, row: r }) =>
                  row(
                    `${teamId}-${r.row[0]}`,
                    teamId,
                    r.player?.name ?? r.row[0],
                    <>
                      {t('{g} games with {team}', { g: r.row[2], team: teamId })} ·{' '}
                      {r.liveTeamId === RETIRED_LOCATION
                        ? t('retired')
                        : r.liveTeamId
                          ? t('now with {team}', { team: r.liveTeamId })
                          : t('free agent')}
                    </>,
                    <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-label={t('Counted')} />
                  )
                )}
              </ul>
            </section>
          )}
          <p className="text-[11px] text-slate-500 leading-relaxed pb-2">
            {t('“Move to” releases the player from his team and signs him with the real one. Both moves go to the Log, where you can undo them.')}
          </p>
        </div>
      </div>
    </div>
  );
}
