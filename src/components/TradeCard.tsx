import { resolveIdentity, teamFullName } from '../teamLook';
import {
  ArrowLeftRight,
  Sun,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import { Fragment, useState } from 'react';
import { PLAYER_MAP } from '../data/era';
import { TEAM_MAP } from '../data/era';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefs } from '../i18n/PreferencesContext';
import { HistoricalTrade, TradeDecisionStatus, TradeSignificance } from '../types/nba';
import { TeamCrest } from './TeamCrest';

interface TradeCardProps {
  trade: HistoricalTrade;
  status: TradeDecisionStatus;
  onSetDecision: (tradeId: string, status: TradeDecisionStatus) => void;
  onCustomizeTrade: (trade: HistoricalTrade) => void;
}

const STATUS_STYLE: Record<
  TradeDecisionStatus,
  { label: string; chip: string; Icon: typeof CheckCircle2 }
> = {
  pending: {
    label: 'Pending Decision',
    chip: 'bg-amber-50 text-amber-700 ring-amber-300',
    Icon: CircleDashed,
  },
  executed: {
    label: 'Executed in MyNBA',
    chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Icon: CheckCircle2,
  },
  skipped: {
    label: 'Skipped (Alt Timeline)',
    chip: 'bg-slate-100 text-slate-500 ring-slate-200 line-through decoration-1',
    Icon: SkipForward,
  },
};

const SIGNIFICANCE_STYLE: Record<TradeSignificance, string> = {
  Blockbuster: 'bg-red-700 text-white',
  Major: 'bg-slate-900 text-white',
  Notable: 'bg-slate-100 text-slate-700',
};

/** June–September: offseason moves made before the season tips off. */
function isSummerDate(date: string) {
  const month = Number(date.slice(5, 7));
  return month >= 6 && month <= 9;
}

/** Team that receives the player named first in the trade's title. */
export function headlineTeamId(trade: HistoricalTrade): string {
  let best: { team: string; at: number } | null = null;
  for (const leg of trade.legs) {
    for (const id of leg.playersIn) {
      const name = PLAYER_MAP[id]?.name;
      if (!name) continue;
      const at = trade.title.indexOf(name);
      if (at >= 0 && (!best || at < best.at)) best = { team: leg.receivingTeamId, at };
    }
  }
  return best?.team ?? trade.legs[0]?.receivingTeamId ?? trade.teamsInvolved[0];
}

export function TradeCard({ trade, status, onSetDecision, onCustomizeTrade }: TradeCardProps) {
  const { t, formatEventDate, seasonShort, significance, pick, tradeTitle } = usePrefs();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(!isMobile);
  const [guideExpanded, setGuideExpanded] = useState(false);
  const [stepsDone, setStepsDone] = useState<boolean[]>([false, false, false]);

  const statusStyle = STATUS_STYLE[status];
  const StatusIcon = statusStyle.Icon;
  const twoSided = trade.legs.length === 2;

  const steps = [
    t('In MyNBA, open MyNBA Settings > Trade and make sure Trade Override is On (or control every team involved).'),
    t('Go to Front Office > Propose Trade and select {teams}.', { teams: trade.teamsInvolved.join(' / ') }),
    t('Check the 15-man roster minimums before confirming, then tap Mark Executed here to update your live roster ledger.'),
  ];

  return (
    <article
      className={`bg-white border rounded-xl overflow-hidden transition-colors ${
        status === 'executed'
          ? 'border-emerald-200'
          : status === 'skipped'
            ? 'border-slate-200 opacity-75'
            : 'border-slate-200'
      }`}
      // Top edge in the colour of the team the headline player goes to.
      style={{ borderTop: `4px solid ${resolveIdentity(headlineTeamId(trade), trade.season)?.primary ?? 'transparent'}` }}
    >
      <div className="p-3.5 sm:p-6">
        {/* Meta row */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${SIGNIFICANCE_STYLE[trade.significance]}`}
            >
              {significance(trade.significance)}
            </span>
            <span className="font-mono tabular-nums font-medium text-slate-700">
              {formatEventDate(trade.date, trade.displayDate)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{seasonShort(trade.season)}</span>
            {isSummerDate(trade.date) && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-700/20 text-[10px] font-bold uppercase tracking-wider">
                <Sun className="w-3 h-3" aria-hidden="true" />
                {t('Summer')}
              </span>
            )}
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full ring-1 text-[11px] font-semibold ${statusStyle.chip}`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{t(statusStyle.label)}</span>
          </div>
        </div>

        {/* Title & impact */}
        <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900 leading-snug text-balance">
          {tradeTitle(trade.title)}
        </h3>
        {!open && (
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
            {trade.legs
              .map(
                (leg) =>
                  `${leg.receivingTeamId}: ${
                    [...leg.playersIn.map((id) => PLAYER_MAP[id]?.name ?? id), ...leg.picksIn.map(pick)].join(', ') || '—'
                  }`
              )
              .join('  ⇄  ')}
          </p>
        )}

        {open && (
        <>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed max-w-3xl">
          {trade.historicalImpact}
        </p>

        {/* Trade legs, styled like the in-game trade screen */}
        <div
          className={`mt-4 grid gap-3 ${
            twoSided
              ? 'md:grid-cols-[1fr_auto_1fr] md:items-stretch'
              : trade.legs.length === 3
                ? 'md:grid-cols-3'
                : 'md:grid-cols-2'
          }`}
        >
          {trade.legs.map((leg, legIdx) => {
            const team = TEAM_MAP[leg.receivingTeamId];
            return (
              <Fragment key={leg.receivingTeamId}>
                {twoSided && legIdx === 1 && (
                  <div className="flex items-center justify-center" aria-hidden="true">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-slate-100 text-slate-500">
                      <ArrowLeftRight className="w-4 h-4 rotate-90 md:rotate-0" />
                    </span>
                  </div>
                )}
                <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50/70">
                  <div
                    className="flex items-center gap-2.5 px-3 py-2"
                    style={{
                      backgroundColor: team ? `${resolveIdentity(team.id, trade.season)?.primary}1f` : undefined,
                      borderTop: `4px solid ${team ? resolveIdentity(team.id, trade.season)?.primary : 'transparent'}`,
                    }}
                  >
                    <TeamCrest teamId={leg.receivingTeamId} size="sm" season={trade.season} />
                    <div className="min-w-0 text-sm font-semibold text-slate-900 truncate">
                      {team ? teamFullName(team.id, trade.season) : leg.receivingTeamId}
                    </div>
                    <span className="ml-auto text-[10px] font-semibold uppercase tracking-wider text-slate-500 shrink-0">
                      {t('receive')}
                    </span>
                  </div>

                  <ul className="px-3 py-2.5 space-y-1.5">
                    {leg.playersIn.map((playerId) => {
                      const player = PLAYER_MAP[playerId];
                      if (!player) {
                        return (
                          <li key={playerId} className="text-sm text-slate-700">
                            {playerId}
                          </li>
                        );
                      }
                      return (
                        <li key={playerId} className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="font-medium text-slate-900">{player.name}</span>
                          <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                            {player.pos}{player.jersey ? ` · #${player.jersey}` : ''}
                          </span>
                        </li>
                      );
                    })}

                    {leg.picksIn.map((p, idx) => (
                      <li key={`${leg.receivingTeamId}-pick-${idx}`} className="text-xs text-slate-500">
                        + {pick(p)}
                      </li>
                    ))}

                    {leg.playersIn.length === 0 && leg.picksIn.length === 0 && (
                      <li className="text-xs text-slate-400">{t('Cash / Cap Relief')}</li>
                    )}
                  </ul>
                </div>
              </Fragment>
            );
          })}
        </div>

        {/* NBA 2K execution guide */}
        {guideExpanded && (
          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="font-display text-xs font-semibold text-slate-900 tracking-wide uppercase">
              {t('NBA 2K MyNBA Manual Steps')}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{trade.nba2kExecutionNote}</p>
            <ol className="space-y-2">
              {steps.map((step, i) => (
                <li key={i}>
                  <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stepsDone[i]}
                      onChange={() =>
                        setStepsDone((prev) => prev.map((v, j) => (j === i ? !v : v)))
                      }
                      className="mt-0.5 w-5 h-5 shrink-0 accent-[#e8772e] cursor-pointer"
                    />
                    <span className={stepsDone[i] ? 'line-through text-slate-400' : ''}>
                      <span className="font-mono text-xs text-slate-500 mr-1.5">{i + 1}.</span>
                      {step}
                    </span>
                  </label>
                </li>
              ))}
            </ol>
          </div>
        )}

        </>
        )}

        {/* Actions */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          {open ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setGuideExpanded((prev) => !prev)}
                aria-expanded={guideExpanded}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 min-h-11 sm:min-h-8 py-1.5 cursor-pointer"
              >
                {guideExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{t('2K Execution Guide')}</span>
              </button>
              {isMobile && (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 min-h-11 cursor-pointer"
                >
                  {t('Hide details')}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={false}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 min-h-11 py-1.5 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>{t('Show details')}</span>
            </button>
          )}

          <div className={`grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto`}>
            {open && (
            <button
              type="button"
              onClick={() => onCustomizeTrade(trade)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Edit & Apply')}</span>
            </button>
            )}

            {status !== 'skipped' ? (
              <button
                type="button"
                onClick={() => onSetDecision(trade.id, 'skipped')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Skip')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSetDecision(trade.id, 'pending')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Restore Pending')}</span>
              </button>
            )}

            {status !== 'executed' ? (
              <button
                type="button"
                onClick={() => onSetDecision(trade.id, 'executed')}
                className={`${open ? 'col-span-2 sm:col-span-1 ' : ''}inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-11 sm:min-h-9 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap cursor-pointer`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Mark Executed')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSetDecision(trade.id, 'pending')}
                className={`${open ? 'col-span-2 sm:col-span-1 ' : ''}inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-medium text-emerald-800 whitespace-nowrap cursor-pointer`}
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Undo Executed')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
