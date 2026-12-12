import { resolveIdentity, teamFullName } from '../teamLook';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  PenLine,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import { TEAM_MAP, TEAMS } from '../data/era';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePrefs } from '../i18n/PreferencesContext';
import { HistoricalSigning, LeagueLedgerState, Player, TradeDecisionStatus, TradeSignificance } from '../types/nba';
import { isTeamActiveInSeason, resolvePlayer } from '../utils/rosterEngine';
import { TeamCrest } from './TeamCrest';

interface SigningCardProps {
  signing: HistoricalSigning;
  status: TradeDecisionStatus;
  state: LeagueLedgerState;
  liveTeamId?: string;
  customPlayers?: Player[];
  onSetDecision: (signingId: string, status: TradeDecisionStatus) => void;
  onSignElsewhere: (playerId: string, teamId: string, basedOnSigningId: string) => void;
}

const STATUS_STYLE: Record<TradeDecisionStatus, { label: string; chip: string; Icon: typeof CheckCircle2 }> = {
  pending: { label: 'Pending Decision', chip: 'bg-amber-50 text-amber-700 ring-amber-300', Icon: CircleDashed },
  executed: { label: 'Signed in MyNBA', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Icon: CheckCircle2 },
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

const KIND_LABEL: Record<HistoricalSigning['kind'], string> = {
  'free-agent': 'Free agent',
  waiver: 'Released & signed',
  comeback: 'Comeback',
  international: 'From overseas',
};

export function SigningCard({
  signing,
  status,
  state,
  liveTeamId,
  customPlayers,
  onSetDecision,
  onSignElsewhere,
}: SigningCardProps) {
  const { t, formatEventDate, seasonShort, significance } = usePrefs();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(!isMobile);
  const [guideExpanded, setGuideExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [altTeam, setAltTeam] = useState('');

  const player = resolvePlayer(signing.playerId, customPlayers);
  const toTeam = TEAM_MAP[signing.toTeamId];
  // Where the player is now in the live league (may differ from history).
  const fromId = liveTeamId && liveTeamId !== signing.toTeamId ? liveTeamId : signing.fromTeamId;
  const fromTeam = fromId ? TEAM_MAP[fromId] : undefined;
  const statusStyle = STATUS_STYLE[status];
  const StatusIcon = statusStyle.Icon;

  const otherTeams = TEAMS.filter(
    (tm) => tm.id !== signing.toTeamId && isTeamActiveInSeason(tm.id, signing.season)
  ).sort((a, b) => a.city.localeCompare(b.city));

  // On phones only the nickname ("Lakers") is shown so origin → destination fits on one line.
  const teamLabel = (teamId: string) => {
    const look = resolveIdentity(teamId, signing.season);
    return (
      <>
        <span className="sm:hidden">{look?.name ?? teamId}</span>
        <span className="hidden sm:inline">{teamFullName(teamId, signing.season)}</span>
      </>
    );
  };

  const fromBox = (
    <div className="flex items-center gap-2 min-w-0" title={fromTeam ? teamFullName(fromTeam.id, signing.season) : undefined}>
      {fromTeam ? (
        <>
          <TeamCrest teamId={fromTeam.id} size="sm" season={signing.season} />
          <span className="text-sm text-slate-600 truncate">{teamLabel(fromTeam.id)}</span>
        </>
      ) : (
        <span className="text-sm text-slate-500 italic truncate pr-0.5">
          {signing.kind === 'international' ? (
            t('Overseas')
          ) : (
            <>
              <span className="sm:hidden">{t('Free agent')}</span>
              <span className="hidden sm:inline">{t('Unsigned free agent')}</span>
            </>
          )}
        </span>
      )}
    </div>
  );

  return (
    <article
      className={`bg-white border rounded-xl overflow-hidden transition-colors ${
        status === 'executed' ? 'border-emerald-200' : status === 'skipped' ? 'border-slate-200 opacity-75' : 'border-slate-200'
      }`}
      style={{ borderTop: `4px solid ${toTeam ? resolveIdentity(toTeam.id, signing.season)?.primary : 'transparent'}` }}
    >
      <div className="p-3.5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 sm:mb-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${SIGNIFICANCE_STYLE[signing.significance]}`}>
              {significance(signing.significance)}
            </span>
            <span className="font-mono tabular-nums font-medium text-slate-700">{formatEventDate(signing.date, signing.displayDate)}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono tabular-nums">{seasonShort(signing.season)}</span>
            <span className="inline-flex gap-2 whitespace-nowrap">
              <span aria-hidden="true">·</span>
              <span>{t(KIND_LABEL[signing.kind])}</span>
            </span>
          </div>
          <div className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-1 rounded-full ring-1 text-[11px] font-semibold ${statusStyle.chip}`}>
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{t(statusStyle.label)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 min-w-0">
            <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900 leading-snug">
              {player ? player.name : signing.playerId}
            </h3>
            {player && (
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {player.pos}{player.jersey ? ` · #${player.jersey}` : ''}
              </span>
            )}
          </div>
          {/* On phones the status chip sits beside the name to save a row. */}
          <div className={`sm:hidden shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full ring-1 text-[11px] font-semibold ${statusStyle.chip}`}>
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{t(statusStyle.label)}</span>
          </div>
        </div>

        {/* From → To */}
        <div className="mt-2.5 sm:mt-3 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5 sm:flex sm:items-center sm:gap-3">
          <div className="flex flex-nowrap items-center gap-2 sm:gap-3 min-w-0">
            {fromBox}
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            <div className="flex items-center gap-2 min-w-0" title={toTeam ? teamFullName(toTeam.id, signing.season) : undefined}>
              <TeamCrest teamId={signing.toTeamId} size="sm" season={signing.season} />
              <span className="text-sm font-semibold text-slate-900 truncate">
                {toTeam ? teamLabel(toTeam.id) : signing.toTeamId}
              </span>
            </div>
          </div>
          {signing.contract && (
            <div className="mt-1.5 sm:mt-0 sm:ml-auto font-mono text-[11px] text-slate-500">{t(signing.contract)}</div>
          )}
        </div>

        {open && <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-3xl">{signing.summary}</p>}

        {open && guideExpanded && (
          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2">
            <div className="font-display text-xs font-semibold text-slate-900 tracking-wide uppercase">
              {t('NBA 2K MyNBA Signing Steps')}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{signing.nba2kExecutionNote}</p>
            <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1.5 pt-1">
              <li>{t('If the player is still under contract, release him first from his team (Roster > Release Player).')}</li>
              <li>{t('With every team under your control, open Free Agency > Sign Free Agent for {team} and offer a contract he accepts.', { team: signing.toTeamId })}</li>
              <li>{t('Tap Mark Signed here to move him in your live rosters.')}</li>
            </ol>
          </div>
        )}

        {open && editing && (
          <div className="mt-4 rounded-lg border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <label className="text-xs font-medium text-slate-600 shrink-0" htmlFor={`alt-${signing.id}`}>
              {t('Signed with another team in your save:')}
            </label>
            <select
              id={`alt-${signing.id}`}
              value={altTeam}
              onChange={(e) => setAltTeam(e.target.value)}
              className="flex-1 h-10 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-900"
            >
              <option value="">{t('Choose team…')}</option>
              {otherTeams.map((tm) => (
                <option key={tm.id} value={tm.id}>
                  {tm.city} {tm.name} ({tm.id})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!altTeam || state.signingDecisions?.[signing.id] === 'executed'}
              onClick={() => {
                onSignElsewhere(signing.playerId, altTeam, signing.id);
                setEditing(false);
                setAltTeam('');
              }}
              className="h-10 px-4 rounded-md bg-red-700 hover:bg-red-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
            >
              {t('Apply')}
            </button>
          </div>
        )}

        <div
          className={`mt-3 sm:mt-4 pt-3 border-t border-slate-100 ${
            open ? 'flex flex-wrap gap-2' : 'grid grid-cols-[auto_auto_minmax(0,1fr)] gap-1.5 sm:flex sm:flex-wrap sm:gap-2'
          } items-center justify-between`}
        >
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
                <button type="button" onClick={() => setOpen(false)} className="text-xs font-medium text-slate-500 hover:text-slate-900 min-h-11 cursor-pointer">
                  {t('Hide details')}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={t('Show details')}
              title={t('Show details')}
              className="inline-flex items-center justify-center gap-1.5 w-11 sm:w-auto rounded-md border border-slate-200 sm:border-0 text-xs font-semibold text-slate-700 hover:text-slate-900 min-h-11 py-1.5 cursor-pointer"
            >
              <ChevronDown className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">{t('Show details')}</span>
            </button>
          )}

          <div className={`${open ? 'grid grid-cols-[auto_auto_minmax(0,1fr)] gap-1.5 w-full' : 'contents'} sm:flex sm:flex-wrap items-center sm:gap-2 sm:w-auto`}>
            {open && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-label={t('Edit & Apply')}
              title={t('Edit & Apply')}
              className="inline-flex items-center justify-center gap-1.5 w-11 sm:w-auto px-0 sm:px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t('Edit & Apply')}</span>
            </button>
            )}

            {status !== 'skipped' ? (
              <button
                type="button"
                onClick={() => onSetDecision(signing.id, 'skipped')}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Skip')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSetDecision(signing.id, 'pending')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Restore Pending')}</span>
              </button>
            )}

            {status !== 'executed' ? (
              <button
                type="button"
                onClick={() => onSetDecision(signing.id, 'executed')}
                className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 min-h-11 sm:min-h-9 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Mark Signed')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSetDecision(signing.id, 'pending')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-medium text-emerald-800 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Undo Signed')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
