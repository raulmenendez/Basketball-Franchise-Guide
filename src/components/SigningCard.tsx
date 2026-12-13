import { resolveIdentity, teamFullName } from '../teamLook';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { TEAM_MAP, TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { HistoricalSigning, LeagueLedgerState, Player, TradeDecisionStatus, TradeSignificance } from '../types/nba';
import { isTeamActiveInSeason, resolvePlayer } from '../utils/rosterEngine';
import { TeamCrest } from './TeamCrest';
import { MoreHeading, MoveCard, MoveTag } from './MoveCard';

interface SigningCardProps {
  signing: HistoricalSigning;
  status: TradeDecisionStatus;
  state: LeagueLedgerState;
  liveTeamId?: string;
  customPlayers?: Player[];
  onSetDecision: (signingId: string, status: TradeDecisionStatus) => void;
  onSignElsewhere: (playerId: string, teamId: string, basedOnSigningId: string) => void;
}

const LEVEL: Record<TradeSignificance, 0 | 1 | 2> = { Blockbuster: 2, Major: 1, Notable: 0 };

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
  const { t, significance } = usePrefs();
  const [editing, setEditing] = useState(false);
  const [altTeam, setAltTeam] = useState('');

  const player = resolvePlayer(signing.playerId, customPlayers);
  const toTeam = TEAM_MAP[signing.toTeamId];
  // Where the player is now in the live league (may differ from history).
  const fromId = liveTeamId && liveTeamId !== signing.toTeamId ? liveTeamId : signing.fromTeamId;
  const fromTeam = fromId ? TEAM_MAP[fromId] : undefined;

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
          <span className="text-[13px] text-slate-600 truncate">{teamLabel(fromTeam.id)}</span>
        </>
      ) : (
        <span className="text-[13px] text-slate-500 italic truncate pr-0.5">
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
    <MoveCard
      date={signing.date}
      displayDate={signing.displayDate}
      edgeColor={toTeam ? resolveIdentity(toTeam.id, signing.season)?.primary : undefined}
      status={status}
      onDecide={(s) => onSetDecision(signing.id, s)}
      tags={
        <>
          <MoveTag level={LEVEL[signing.significance]}>{significance(signing.significance)}</MoveTag>
          <span className="text-[11.5px] font-semibold text-slate-500">{t(KIND_LABEL[signing.kind])}</span>
        </>
      }
      title={player ? player.name : signing.playerId}
      subtitle={player ? `${player.pos}${player.jersey ? ` · #${player.jersey}` : ''}` : undefined}
      more={
        <>
          <p>{signing.summary}</p>
          <MoreHeading>{t('NBA 2K MyNBA Signing Steps')}</MoreHeading>
          <p>{signing.nba2kExecutionNote}</p>
          <ol className="list-decimal list-inside text-xs space-y-1.5">
            <li>{t('If the player is still under contract, release him first from his team (Roster > Release Player).')}</li>
            <li>{t('With every team under your control, open Free Agency > Sign Free Agent for {team} and offer a contract he accepts.', { team: signing.toTeamId })}</li>
            <li>{t('Tap Mark Signed here to move him in your live rosters.')}</li>
          </ol>
          {editing ? (
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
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
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900 font-medium cursor-pointer hover:border-slate-400"
            >
              <SlidersHorizontal className="w-4 h-4" />
              {t('Edit & Apply')}
            </button>
          )}
        </>
      }
    >
      {/* From → To */}
      <div className="mt-2 rounded-lg border border-slate-200 px-2 py-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <div className="flex flex-nowrap items-center gap-2 min-w-0">
          {fromBox}
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
          <div className="flex items-center gap-2 min-w-0" title={toTeam ? teamFullName(toTeam.id, signing.season) : undefined}>
            <TeamCrest teamId={signing.toTeamId} size="sm" season={signing.season} />
            <span className="text-[13px] font-semibold text-slate-900 truncate">
              {toTeam ? teamLabel(toTeam.id) : signing.toTeamId}
            </span>
          </div>
        </div>
        {signing.contract && (
          <div className="sm:ml-auto font-mono text-[11px] text-slate-500">{t(signing.contract)}</div>
        )}
      </div>
    </MoveCard>
  );
}
