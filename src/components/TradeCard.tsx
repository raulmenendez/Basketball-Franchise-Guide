import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { HistoricalTrade, TradeDecisionStatus, TradeSignificance } from '../types/nba';
import { KIND_LABEL, MoreHeading, MoveCard, useMoveSides } from './MoveCard';

interface TradeCardProps {
  trade: HistoricalTrade;
  status: TradeDecisionStatus;
  onSetDecision: (tradeId: string, status: TradeDecisionStatus) => void;
  onCustomizeTrade: (trade: HistoricalTrade) => void;
}

const LEVEL: Record<TradeSignificance, 0 | 1 | 2> = { Blockbuster: 2, Major: 1, Notable: 0 };

export function TradeCard({ trade, status, onSetDecision, onCustomizeTrade }: TradeCardProps) {
  const { t, lang, significance, tradeTitle } = usePrefs();
  const sides = useMoveSides(trade.season);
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
      sides={sides.trade(trade)}
      status={status}
      onDecide={(s) => onSetDecision(trade.id, s)}
      kind={KIND_LABEL[lang].trade}
      tag={{ text: significance(trade.significance), level: LEVEL[trade.significance] }}
      title={tradeTitle(trade.title)}
      titleHidden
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
                    className="mt-0.5 w-4.5 h-4.5 shrink-0 accent-brand-orange cursor-pointer"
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
    />
  );
}
