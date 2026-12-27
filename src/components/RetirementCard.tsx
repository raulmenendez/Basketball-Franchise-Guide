import { teamFullName } from '../teamLook';
import {
  HistoricalRetirement,
  Player,
  TradeDecisionStatus,
} from '../types/nba';
import { resolvePlayer } from '../utils/rosterEngine';
import { KIND_LABEL, MoreHeading, MoveCard, useMoveSides } from './MoveCard';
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
  const { t, lang, tier } = usePrefs();

  const player = resolvePlayer(retirement.playerId, customPlayers);
  const sides = useMoveSides(retirement.season);
  const displayTeamId = liveTeamId ?? retirement.teamId;

  return (
    <MoveCard
      date={retirement.date}
      displayDate={retirement.displayDate}
      sides={sides.retirement(displayTeamId)}
      status={status}
      onDecide={(s) => onSetDecision(retirement.id, s)}
      kind={KIND_LABEL[lang].retirement}
      tag={{ text: tier(retirement.tier), level: retirement.tier === 'Legend' ? 2 : retirement.tier === 'All-Star' ? 1 : 0 }}
      info={
        // In your save he is on another team
        displayTeamId !== retirement.teamId ? `${t('Last real team:')} ${teamFullName(retirement.teamId, retirement.season)}` : undefined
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
    />
  );
}
