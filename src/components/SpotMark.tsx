import { usePrefs } from '../i18n/PreferencesContext';
import { SeasonId } from '../types/nba';
import type { WL } from '../utils/standings';
import { divisionSeed, hasPlayIn, Spot } from '../utils/playoffs';

/** Who would be in the playoffs if the season ended now: marks for the standings tables of both leagues. */

/** What a row of the tables shows for its place in the playoffs. `known`: some team has a place already. */
export function useSpotRow(spots: Record<string, Spot>) {
  const { t } = usePrefs();
  const known = Object.values(spots).some((x) => x.spot);
  return (id: string) => {
    const spot = spots[id];
    return {
      spot: spot?.spot && t(spot.spot === 'in' ? 'Playoffs' : 'Play-in'),
      tag: spot?.spot === 'playIn' ? 'PI' : undefined,
      out: known && !spot?.spot,
      extra: spot?.leader && <DivisionTag spot={spot} />,
    };
  };
}

/** Line below a row, by its position in the conference: the last one straight in and the last one in the play-in. */
export function useCutLine(cuts?: { direct: number; playIn?: number }) {
  const { t } = usePrefs();
  return (i: number, total: number, wl: WL) => {
    if (!cuts || i + 1 >= total) return undefined;
    const name = i + 1 === cuts.direct ? 'Playoff cut' : i + 1 === cuts.playIn ? 'Play-in cut' : null;
    return name ? `${t(name)} · ${wl.w}-${wl.l}` : undefined;
  };
}

/** «Div»: leads its division, when that improved the seed. */
export function DivisionTag({ spot }: { spot?: Spot }) {
  const { t } = usePrefs();
  if (!spot?.leader) return null;
  return (
    <span className="shrink-0 rounded border border-current px-1 text-[10px] font-bold leading-[15px] opacity-75" title={t('Division leader')}>
      Div
      <span className="sr-only"> · {t('Division leader')}</span>
    </span>
  );
}

/** What the marks mean that season. */
export function SpotLegend({ season }: { season: SeasonId }) {
  const { t } = usePrefs();
  const div = divisionSeed(season);
  return (
    <div className="mt-2 px-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-600">
      <span className="inline-flex items-center gap-1.5">
        <i aria-hidden className="stb-key-out" />
        {t('Out of the playoffs')}
      </span>
      {hasPlayIn(season) && (
        <span className="inline-flex items-center gap-1.5">
          <b aria-hidden className="stb-key-tag">PI</b>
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
