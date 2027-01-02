import { Sun } from 'lucide-react';
import { type ReactNode } from 'react';
import { PLAYER_MAP } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { HistoricalSigning, HistoricalTrade, SeasonId, TradeDecisionStatus } from '../types/nba';
import MoveArt, { type MoveArtProps, type MoveSide } from './MoveArt';
import { useTableTeam } from './RealLeague';

export const KIND_LABEL = {
  en: { trade: 'Trade', signing: 'Signing', retirement: 'Retirement' },
  es: { trade: 'Traspaso', signing: 'Fichaje', retirement: 'Retirada' },
} as const;

/** displayDate like «Nov 1, 1991»: the exact day is known. */
const EXACT_DAY = /^[A-Z][a-z]{2} \d{1,2}, \d{4}$/;

/** The day of a move, or only its month when the day is not known. */
export function moveDay(date: string, displayDate: string | undefined, lang: string) {
  const exact = EXACT_DAY.test((displayDate ?? '').trim());
  const part = (o: Intl.DateTimeFormatOptions) => new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', o).replace('.', '');
  return { exact, text: exact ? part({ day: 'numeric', month: 'short' }) : `≈ ${part({ month: 'short' })}` };
}

/** June–September: offseason moves made before the season tips off. */
function isSummerDate(date: string) {
  const month = Number(date.slice(5, 7));
  return month >= 6 && month <= 9;
}

/** Team that receives the player named first in the trade's title. */
function headlineTeamId(trade: HistoricalTrade): string {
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

/** The halves of each kind of move, for the Agenda and for the sections. */
export function useMoveSides(season: SeasonId) {
  const { t, pick } = usePrefs();
  const team = useTableTeam(season);
  return {
    /** Each team with what it gets, the one with the player of the headline first. */
    trade: (trade: HistoricalTrade): MoveSide[] => {
      const head = headlineTeamId(trade);
      const named = (leg: HistoricalTrade['legs'][number]) => {
        // The player of the headline goes in large, not just the first of the list.
        const at = (n: string) => (trade.title.includes(n) ? trade.title.indexOf(n) : Infinity);
        const players = leg.playersIn.map((id) => PLAYER_MAP[id]?.name ?? id);
        const star = players.reduce((a, b) => (at(b) < at(a) ? b : a), players[0]);
        return players.length ? [star, ...players.filter((n) => n !== star)] : [];
      };
      return [...trade.legs]
        .sort((a, b) => Number(b.receivingTeamId === head) - Number(a.receivingTeamId === head))
        .map((leg) => {
          const club = team(leg.receivingTeamId);
          const [star, ...others] = named(leg);
          const picks = leg.picksIn.map(pick);
          // Only picks: they are too long to go in large, so all of them go below.
          if (!star) return { team: club, over: club.name, name: t(picks.length > 1 ? 'Draft picks' : picks.length ? 'Draft pick' : 'Cash / Cap Relief'), rest: picks.join(', ') || undefined };
          const rest = [...others, ...picks].join(', ');
          return { team: club, over: club.name, name: star, rest: rest && `+ ${rest}` };
        });
    },
    /** From where he is to the team he signs with. */
    signing: (signing: HistoricalSigning, fromId = signing.fromTeamId): MoveSide[] => {
      const from = fromId ? team(fromId) : undefined;
      const to = team(signing.toTeamId);
      return [
        { team: from, over: t('Coming from'), name: from?.name ?? (signing.kind === 'international' ? t('Overseas') : t('Free agent')) },
        { team: to, over: t('Signs with'), name: to.name },
      ];
    },
    retirement: (teamId: string): MoveSide[] => [{ team: team(teamId), over: t('Retires with'), name: team(teamId).name }],
  };
}

interface MoveCardProps extends Omit<MoveArtProps, 'date' | 'what' | 'labels' | 'onDone' | 'onSkip' | 'onRestore'> {
  date: string;
  displayDate?: string;
  /** The Agenda is of one season: there the year goes without saying. */
  year?: boolean;
  /** What it is: trade, signing… */
  kind: ReactNode;
  /** Off for the ones still to come in the Agenda */
  actionable?: boolean;
  onDecide: (status: TradeDecisionStatus) => void;
}

/** The card of a move in the Agenda, Trades, Signings and Retirements: MoveArt with the dates and texts of this app. */
export function MoveCard({ date, displayDate, year = true, kind, actionable = true, onDecide, status, ...art }: MoveCardProps) {
  const { t, lang } = usePrefs();
  const { exact, text: day } = moveDay(date, displayDate, lang);
  return (
    <MoveArt
      {...art}
      status={status}
      date={day}
      what={
        <>
          {year && `${date.slice(0, 4)} · `}
          {kind}
          {isSummerDate(date) && <> · <Sun className="inline w-3 h-3 -mt-0.5" aria-hidden="true" /> {t('Summer')}</>}
          {!exact && !year && ` · ${t('no exact day')}`}
        </>
      }
      onDone={actionable ? () => onDecide('executed') : undefined}
      onSkip={actionable ? () => onDecide('skipped') : undefined}
      onRestore={() => onDecide('pending')}
      labels={{ done: t('Done in MyNBA'), doneShort: t('Done'), skip: t('Skip'), skipped: lang === 'es' ? 'Omitido' : 'Skipped', restore: t('Restore Pending'), showMore: t('Show details'), hideMore: t('Hide details') }}
    />
  );
}

/** Small heading inside the ⋯ panel. */
export function MoreHeading({ children }: { children: ReactNode }) {
  return <div className="font-display text-[11px] font-semibold text-slate-900 tracking-wide uppercase">{children}</div>;
}
