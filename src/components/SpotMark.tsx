import { usePrefs } from '../i18n/PreferencesContext';
import { SeasonId } from '../types/nba';
import { divisionSeed, hasPlayIn, Spot } from '../utils/playoffs';

/** Who would be in the playoffs if the season ended now: marks for the standings tables of both leagues. */

const CHIP = {
  in: 'bg-[#047857] text-[#fff] font-bold',
  playIn: 'bg-[#fbbf24] text-[#13233f] font-bold',
  out: 'text-slate-500 font-medium',
};

/** The place column: green when straight into the playoffs, amber in the play-in, plain when out. */
export function SpotPlace({ place, spot }: { place: number; spot?: Spot }) {
  const { t } = usePrefs();
  const kind = spot?.spot;
  const label = kind && t(kind === 'in' ? 'Playoffs' : 'Play-in');
  return (
    <td className="py-1.5 text-center">
      <span className={`inline-flex items-center justify-center w-5 h-5 min-[360px]:w-6 min-[360px]:h-6 rounded-md text-[12px] ${CHIP[kind ?? 'out']}`} title={label}>
        {place}
        {label && <span className="sr-only"> · {label}</span>}
      </span>
    </td>
  );
}

/** «Div»: leads its division, when that improved the seed. */
export function DivisionTag({ spot }: { spot?: Spot }) {
  const { t } = usePrefs();
  if (!spot?.leader) return null;
  return (
    <span className="shrink-0 rounded border border-slate-300 px-1 text-[10px] font-bold leading-[15px] text-slate-600" title={t('Division leader')}>
      Div
      <span className="sr-only"> · {t('Division leader')}</span>
    </span>
  );
}

/** What the marks mean that season. */
export function SpotLegend({ season }: { season: SeasonId }) {
  const { t } = usePrefs();
  const div = divisionSeed(season);
  const swatch = (kind: 'in' | 'playIn') => <i aria-hidden className={`inline-block w-3 h-3 rounded-[4px] ${CHIP[kind]}`} />;
  return (
    <div className="mt-2 px-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-600">
      <span className="inline-flex items-center gap-1.5">
        {swatch('in')}
        {t('Playoffs')}
      </span>
      {hasPlayIn(season) && (
        <span className="inline-flex items-center gap-1.5">
          {swatch('playIn')}
          {t('Play-in (7th to 10th)')}
        </span>
      )}
      {div && (
        <span className="inline-flex items-center gap-1.5">
          <DivisionTag spot={{ leader: true }} />
          {t('Division leader: top {n} seed for sure', { n: div })}
        </span>
      )}
    </div>
  );
}
