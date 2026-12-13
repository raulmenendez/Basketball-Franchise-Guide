import { resolveIdentity, teamFullName } from '../teamLook';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { useState } from 'react';
import { TEAM_MAP } from '../data/era';
import {
  HistoricalRetirement,
  Player,
  TradeDecisionStatus,
} from '../types/nba';
import { resolvePlayer } from '../utils/rosterEngine';
import { TeamCrest } from './TeamCrest';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefs } from '../i18n/PreferencesContext';

interface RetirementCardProps {
  retirement: HistoricalRetirement;
  status: TradeDecisionStatus;
  liveTeamId?: string;
  customPlayers?: Player[];
  onSetDecision: (retirementId: string, status: TradeDecisionStatus) => void;
}

export function RetirementCard({
  retirement,
  status,
  liveTeamId,
  customPlayers,
  onSetDecision,
}: RetirementCardProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(!isMobile);
  const [guideExpanded, setGuideExpanded] = useState(false);
  const { t, tier, formatEventDate, seasonShort } = usePrefs();

  const player = resolvePlayer(retirement.playerId, customPlayers);
  const historicalTeam = TEAM_MAP[retirement.teamId];
  const displayTeamId = liveTeamId ?? retirement.teamId;
  const displayTeam = TEAM_MAP[displayTeamId];

  const statusConfig = {
    pending: {
      label: 'Pending Decision',
      colorClass: 'bg-amber-50 text-amber-700 ring-amber-300',
      Icon: CircleDashed,
    },
    executed: {
      label: 'Retired in MyNBA',
      colorClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
      Icon: CheckCircle2,
    },
    skipped: {
      label: 'Skipped (Stayed Active)',
      colorClass: 'bg-slate-100 text-slate-500 ring-slate-200 line-through decoration-1',
      Icon: SkipForward,
    },
  }[status];

  const StatusIcon = statusConfig.Icon;

  return (
    <article
      className={`bg-white border rounded-xl transition-colors ${
        status === 'executed'
          ? 'border-emerald-200'
          : status === 'skipped'
            ? 'border-slate-200 opacity-80'
            : 'border-slate-200'
      }`}
      // Top edge in the colour of the team he retires with.
      style={{ borderTop: `4px solid ${resolveIdentity(displayTeamId, retirement.season)?.primary ?? 'transparent'}` }}
    >
      <div className="p-3.5 sm:p-6">
        {/* Top Metadata Row — Zero-Pill unboxed text with typographic separators */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                retirement.tier === 'Legend'
                  ? 'bg-red-700 text-white'
                  : retirement.tier === 'All-Star'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              {tier(retirement.tier)}
            </span>
            <span className="font-mono tabular-nums font-medium text-slate-700">
              {formatEventDate(retirement.date, retirement.displayDate)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{seasonShort(retirement.season)}</span>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full ring-1 text-[11px] font-semibold ${statusConfig.colorClass}`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{t(statusConfig.label)}</span>
          </div>
        </div>

        {/* Player & Franchise Header */}
        <div className="flex items-start gap-3.5">
          <TeamCrest teamId={displayTeamId} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug">
                {player ? player.name : retirement.playerId}
              </h3>
              {player && (
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {player.pos}{player.jersey ? ` · #${player.jersey}` : ''}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                {t('Historical final team:')}{' '}
                <span className="font-medium text-slate-700">
                  {historicalTeam
                    ? teamFullName(historicalTeam.id, retirement.season)
                    : retirement.teamId}
                </span>
              </span>
              {liveTeamId && liveTeamId !== retirement.teamId && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 font-medium">
                    {t('Currently on {team} in live league', {
                      team: displayTeam ? `${displayTeam.city} ${displayTeam.name}` : liveTeamId,
                    })}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Historical Context */}
        <p className={`mt-3 text-sm text-slate-600 leading-relaxed max-w-3xl ${open ? '' : 'line-clamp-2'}`}>
          {retirement.summary}
        </p>

        {/* NBA 2K Execution Guide Expandable */}
        {open && guideExpanded && (
          <div className="mt-5 pt-4 border-t border-slate-100 text-sm text-slate-700 space-y-2">
            <div className="font-display text-xs font-semibold text-slate-900 tracking-wide">
              {t('NBA 2K MyNBA Retirement Steps')}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {retirement.nba2kExecutionNote}
            </p>
            <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1.5 pt-1">
              <li>
                {t('During the offseason or mid-season in MyNBA, check League History / Retirements to see if the CPU retired {player} automatically.', {
                  player: player ? player.name : retirement.playerId,
                })}
              </li>
              <li>
                {t('If still active in 2K, open Roster > Edit Player > Vitals to raise age/retirement likelihood before the offseason, or release them to Free Agency.')}
              </li>
              <li>
                {t('Tap Mark Retired here to remove them from your Live Simulated roster (you can undo anytime for comebacks).')}
              </li>
            </ol>
          </div>
        )}

        {/* Action Row */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          {open ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setGuideExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 min-h-11 sm:min-h-8 py-1.5 cursor-pointer"
              >
                {guideExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{t('2K Execution Guide')}</span>
              </button>
              {isMobile && (
                <button type="button" onClick={() => setOpen(false)} className="text-xs font-medium text-slate-500 hover:text-slate-900 min-h-11 cursor-pointer">
                  {t('Hide details')}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 min-h-11 py-1.5 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>{t('Show details')}</span>
            </button>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {status !== 'skipped' ? (
              <button
                type="button"
                onClick={() => onSetDecision(retirement.id, 'skipped')}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>{t('Skip')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSetDecision(retirement.id, 'pending')}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('Restore Pending')}</span>
              </button>
            )}

            {status !== 'executed' ? (
              <button
                type="button"
                onClick={() => onSetDecision(retirement.id, 'executed')}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-11 sm:min-h-9 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('Mark Retired')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSetDecision(retirement.id, 'pending')}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-medium text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('Undo Retired')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
