import { Check, ChevronUp, MoreHorizontal, RotateCcw, Sun } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { TradeDecisionStatus } from '../types/nba';

/** displayDate like «Nov 1, 1991»: the exact day is known. */
const EXACT_DAY = /^[A-Z][a-z]{2} \d{1,2}, \d{4}$/;

/** June–September: offseason moves made before the season tips off. */
export function isSummerDate(date: string) {
  const month = Number(date.slice(5, 7));
  return month >= 6 && month <= 9;
}

/** Red / navy / grey importance label shared by trades, signings and retirements. */
export function MoveTag({ level, children }: { level: 0 | 1 | 2; children: ReactNode }) {
  const style = level === 2 ? 'bg-red-700 text-white' : level === 1 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700';
  return <span className={`px-1.5 py-px rounded text-[10px] font-bold uppercase tracking-wider ${style}`}>{children}</span>;
}

export function SummerTag() {
  const { t } = usePrefs();
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-px rounded bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-700/20 text-[10px] font-bold uppercase tracking-wider">
      <Sun className="w-3 h-3" aria-hidden="true" />
      {t('Summer')}
    </span>
  );
}

interface MoveCardProps {
  date: string;
  displayDate?: string;
  /** Colour of the left edge: the team the move ends up at. */
  edgeColor?: string;
  status: TradeDecisionStatus;
  onDecide: (status: TradeDecisionStatus) => void;
  /** Labels on the first line (importance, summer, kind…). */
  tags: ReactNode;
  title: ReactNode;
  /** Short line right under the title (position, number…). */
  subtitle?: ReactNode;
  /** Always-visible box: who gets what, from → to… */
  children?: ReactNode;
  /** Shown under ⋯: context, 2K steps, edit. */
  more: ReactNode;
}

/**
 * The compact card used in Trades, Signings and Retirements, built like the
 * Agenda cards: date on the left, coloured left edge, «Done in MyNBA» + «Skip»
 * and a ⋯ button for the rest.
 */
export function MoveCard({ date, displayDate, edgeColor, status, onDecide, tags, title, subtitle, children, more }: MoveCardProps) {
  const { t, lang } = usePrefs();
  const [moreOpen, setMoreOpen] = useState(false);

  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const iso = date.slice(0, 10);
  const when = new Date(`${iso}T12:00:00`);
  const exact = EXACT_DAY.test((displayDate ?? '').trim());
  const decided = status !== 'pending';

  return (
    <article
      className={`flex gap-2.5 bg-white border border-slate-200 border-l-4 rounded-xl p-2.5 sm:p-3 transition-opacity ${
        status === 'skipped' ? 'opacity-75' : ''
      }`}
      style={edgeColor ? { borderLeftColor: edgeColor } : undefined}
    >
      <div className="w-11 shrink-0 text-center pt-0.5" aria-hidden="true">
        <div className="font-condensed text-lg font-bold leading-none text-slate-900">
          {exact ? when.toLocaleDateString(locale, { day: 'numeric' }) : '≈'}
        </div>
        <div className="text-[11px] font-semibold uppercase text-slate-500 mt-0.5">
          {when.toLocaleDateString(locale, { month: 'short' }).replace('.', '')}
        </div>
        <div className="font-mono text-[10px] text-slate-400 mt-0.5">{iso.slice(0, 4)}</div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {tags}
          {status === 'executed' && (
            <span className="ml-auto inline-flex items-center gap-1 text-[11.5px] font-semibold text-emerald-700">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {t('Done')}
            </span>
          )}
          {status === 'skipped' && (
            <span className="ml-auto text-[11.5px] font-semibold text-slate-500">{lang === 'es' ? 'Omitido' : 'Skipped'}</span>
          )}
        </div>

        <h3 className="font-display text-[14.5px] sm:text-base font-semibold leading-snug text-slate-900 mt-1 text-balance">
          {title}
          {subtitle && <span className="ml-2 font-mono text-xs font-normal text-slate-500 tabular-nums">{subtitle}</span>}
        </h3>

        {children}

        {moreOpen && (
          <div className="mt-2 rounded-lg bg-slate-50 border border-slate-200 p-2.5 space-y-2.5 text-[13px] text-slate-600 leading-relaxed">
            {more}
          </div>
        )}

        <div className="flex gap-1.5 mt-2">
          {decided ? (
            <button
              type="button"
              onClick={() => onDecide('pending')}
              className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900 text-[13px] font-medium cursor-pointer hover:border-slate-400"
            >
              <RotateCcw className="w-4 h-4" />
              {t('Restore Pending')}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onDecide('executed')}
                className="flex-1 sm:flex-none sm:px-4 inline-flex items-center justify-center gap-1.5 min-h-9 rounded-lg bg-brand-navy text-white dark:bg-brand-cream dark:text-brand-navy text-[13px] font-semibold cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {t('Done in MyNBA')}
              </button>
              <button
                type="button"
                onClick={() => onDecide('skipped')}
                className="min-h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900 text-[13px] font-medium cursor-pointer hover:border-slate-400"
              >
                {t('Skip')}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            aria-label={moreOpen ? t('Hide details') : t('Show details')}
            title={moreOpen ? t('Hide details') : t('Show details')}
            className={`${decided ? 'ml-auto ' : ''}min-h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 cursor-pointer hover:border-slate-400`}
          >
            {moreOpen ? <ChevronUp className="w-4 h-4" /> : <MoreHorizontal className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}

/** Small heading inside the ⋯ panel. */
export function MoreHeading({ children }: { children: ReactNode }) {
  return <div className="font-display text-[11px] font-semibold text-slate-900 tracking-wide uppercase">{children}</div>;
}
