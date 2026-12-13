import { resolveIdentity, teamFullName } from '../teamLook';
import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { PLAYER_MAP } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { HistoricalTrade, TradeDecisionStatus, TradeSignificance } from '../types/nba';
import { MoreHeading, MoveCard, MoveTag, SummerTag, isSummerDate } from './MoveCard';

interface TradeCardProps {
  trade: HistoricalTrade;
  status: TradeDecisionStatus;
  onSetDecision: (tradeId: string, status: TradeDecisionStatus) => void;
  onCustomizeTrade: (trade: HistoricalTrade) => void;
}

const LEVEL: Record<TradeSignificance, 0 | 1 | 2> = { Blockbuster: 2, Major: 1, Notable: 0 };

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
  const { t, significance, pick, tradeTitle } = usePrefs();
  const [stepsDone, setStepsDone] = useState<boolean[]>([false, false, false]);

  const steps = [
    t('In MyNBA, open MyNBA Settings > Trade and make sure Trade Override is On (or control every team involved).'),
    t('Go to Front Office > Propose Trade and select {teams}.', { teams: trade.teamsInvolved.join(' / ') }),
    t('Check the 15-man roster minimums before confirming, then tap Mark Executed here to update your live roster ledger.'),
  ];

  return (
    <MoveCard
      date={trade.date}
      displayDate={trade.displayDate}
      // Left edge in the colour of the team the headline player goes to.
      edgeColor={resolveIdentity(headlineTeamId(trade), trade.season)?.primary}
      status={status}
      onDecide={(s) => onSetDecision(trade.id, s)}
      tags={
        <>
          <MoveTag level={LEVEL[trade.significance]}>{significance(trade.significance)}</MoveTag>
          {isSummerDate(trade.date) && <SummerTag />}
        </>
      }
      title={tradeTitle(trade.title)}
      more={
        <>
          <p>{trade.historicalImpact}</p>
          <MoreHeading>{t('NBA 2K MyNBA Manual Steps')}</MoreHeading>
          <p>{trade.nba2kExecutionNote}</p>
          <ol className="space-y-1.5">
            {steps.map((step, i) => (
              <li key={i}>
                <label className="flex items-start gap-2.5 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stepsDone[i]}
                    onChange={() => setStepsDone((prev) => prev.map((v, j) => (j === i ? !v : v)))}
                    className="mt-0.5 w-4.5 h-4.5 shrink-0 accent-[#e8772e] cursor-pointer"
                  />
                  <span className={stepsDone[i] ? 'line-through text-slate-400' : ''}>
                    <span className="font-mono text-xs text-slate-500 mr-1">{i + 1}.</span>
                    {step}
                  </span>
                </label>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => onCustomizeTrade(trade)}
            className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900 font-medium cursor-pointer hover:border-slate-400"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {t('Edit & Apply')}
          </button>
        </>
      }
    >
      {/* Who gets what: one row per receiving team */}
      <ul className="mt-2 rounded-lg border border-slate-200 divide-y divide-dashed divide-slate-200">
        {trade.legs.map((leg) => {
          const players = leg.playersIn.map((id) => PLAYER_MAP[id]?.name ?? id);
          const picks = leg.picksIn.map(pick);
          return (
            <li key={leg.receivingTeamId} className="flex items-start gap-2 px-2 py-1.5 text-[13px] leading-snug">
              <span
                className="w-11 shrink-0 inline-flex items-center gap-1.5 pt-px font-mono text-[11.5px] font-semibold text-slate-900"
                title={teamFullName(leg.receivingTeamId, trade.season)}
              >
                <i
                  className="block w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: resolveIdentity(leg.receivingTeamId, trade.season)?.primary }}
                  aria-hidden="true"
                />
                {leg.receivingTeamId}
              </span>
              <span className="min-w-0 text-slate-600">
                {t('receive')}{' '}
                {players.length > 0 && <span className="font-semibold text-slate-900">{players.join(', ')}</span>}
                {picks.length > 0 && (
                  <span className="text-xs text-slate-500">
                    {players.length > 0 ? ' + ' : ''}
                    {picks.join(', ')}
                  </span>
                )}
                {players.length === 0 && picks.length === 0 && (
                  <span className="text-xs text-slate-500">{t('Cash / Cap Relief')}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </MoveCard>
  );
}
