import { resolveIdentity, teamFullName } from '../teamLook';
import { TEAM_MAP } from '../data/era';
import {
  HistoricalRetirement,
  Player,
  TradeDecisionStatus,
} from '../types/nba';
import { resolvePlayer } from '../utils/rosterEngine';
import { TeamCrest } from './TeamCrest';
import { MoreHeading, MoveCard, MoveTag } from './MoveCard';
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
  const { t, tier } = usePrefs();

  const player = resolvePlayer(retirement.playerId, customPlayers);
  const historicalTeam = TEAM_MAP[retirement.teamId];
  const displayTeamId = liveTeamId ?? retirement.teamId;
  const displayTeam = TEAM_MAP[displayTeamId];

  return (
    <MoveCard
      date={retirement.date}
      displayDate={retirement.displayDate}
      // Left edge in the colour of the team he retires with.
      edgeColor={resolveIdentity(displayTeamId, retirement.season)?.primary}
      status={status}
      onDecide={(s) => onSetDecision(retirement.id, s)}
      tags={
        <MoveTag level={retirement.tier === 'Legend' ? 2 : retirement.tier === 'All-Star' ? 1 : 0}>
          {tier(retirement.tier)}
        </MoveTag>
      }
      title={player ? player.name : retirement.playerId}
      subtitle={player ? `${player.pos}${player.jersey ? ` · #${player.jersey}` : ''}` : undefined}
      more={
        <>
          <p>{retirement.summary}</p>
          <MoreHeading>{t('NBA 2K MyNBA Retirement Steps')}</MoreHeading>
          <p>{retirement.nba2kExecutionNote}</p>
          <ol className="list-decimal list-inside text-xs space-y-1.5">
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
        </>
      }
    >
      <div className="mt-2 rounded-lg border border-slate-200 px-2 py-1.5 flex items-center gap-2 text-[13px] leading-snug">
        <TeamCrest teamId={displayTeamId} size="sm" season={retirement.season} />
        <div className="min-w-0 text-slate-600">
          {t('Historical final team:')}{' '}
          <span className="font-semibold text-slate-900">
            {historicalTeam ? teamFullName(historicalTeam.id, retirement.season) : retirement.teamId}
          </span>
          {liveTeamId && liveTeamId !== retirement.teamId && (
            <span className="block text-xs text-emerald-700 font-medium">
              {t('Currently on {team} in live league', {
                team: displayTeam ? `${displayTeam.city} ${displayTeam.name}` : liveTeamId,
              })}
            </span>
          )}
        </div>
      </div>
    </MoveCard>
  );
}
