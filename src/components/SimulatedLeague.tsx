import { usePrefs } from '../i18n/PreferencesContext';
import { SeasonId } from '../types/nba';
import { SimPowerLine } from '../utils/realLeague';
import { PowerFoldButton, usePowerFold } from './PowerFold';
import { OTHER_PLACE, useTableTeam } from './RealLeague';
import TableArt, { TableDiff } from './TableArt';

/** Clasificación → Tu partida: the power ranking of your save, like its real NBA twin. */

/** Power ranking of your save, with each team's place in the real one. */
export function SimPowerPanel({
  ranked,
  season,
  myTeam,
  realPlaces,
}: {
  ranked: SimPowerLine[];
  season: SeasonId;
  myTeam: string | null;
  realPlaces: Record<string, number>;
}) {
  const { t } = usePrefs();
  const team = useTableTeam(season);
  const hasOvr = ranked.some((r) => r.ovr);
  const hasWl = ranked.some((r) => r.wl);
  const showReal = Object.keys(realPlaces).length > 0;
  const fold = usePowerFold(ranked.map((r) => r.id), myTeam);
  if (!ranked.length)
    return <p className="text-[13px] text-slate-500 px-1 py-2">{t('Read a photo of your standings to see the power ranking of your save.')}</p>;
  return (
    <>
      <TableArt
        teamHead={t('Team')}
        me={myTeam}
        foot={<PowerFoldButton {...fold} />}
        cols={[
          ...(hasOvr && hasWl ? [{ head: t('W-L'), wide: true }] : []),
          ...(showReal ? [{ head: t('Real') }, { head: '±', title: t(OTHER_PLACE) }] : []),
          hasOvr ? { head: t('Average'), title: t('Average OVR of the starting five') } : { head: t('W-L') },
        ]}
        rows={ranked.flatMap((r, i) => {
          if (!fold.shows(r.id, i)) return [];
          const real = realPlaces[r.id];
          const wl = r.wl ? `${r.wl.w}-${r.wl.l}` : '–';
          return {
            team: team(r.id),
            place: i + 1,
            sub: hasOvr && hasWl ? wl : undefined,
            cells: [
              ...(hasOvr && hasWl ? [wl] : []),
              ...(showReal ? [real ? `${real}.º` : '–', real ? <TableDiff d={real - (i + 1)} /> : ''] : []),
              hasOvr ? (r.ovr ? Math.round(r.ovr) : '–') : wl,
            ],
          };
        })}
      />
      <p className="mt-2 px-0.5 text-[12px] leading-snug text-slate-500">
        {t(
          hasOvr && hasWl
            ? 'The app’s own ranking: your standings’ W-L plus the average OVR of each starting five.'
            : hasWl
              ? 'The app’s own ranking: your standings’ W-L (this season has no OVR data).'
              : 'The app’s own ranking: average OVR of each starting five, until you read your standings.',
        )}{' '}
        {showReal && t('«Real»: place in the real power ranking.')}
      </p>
    </>
  );
}
