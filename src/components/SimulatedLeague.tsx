import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import { SimPowerLine } from '../utils/realLeague';
import { PowerFoldButton, usePowerFold } from './PowerFold';
import { TeamCrest } from './TeamCrest';

/** Clasificación → Tu partida: the power ranking of your save, like its real NBA twin. */

const th = 'py-1.5 px-1 text-right font-semibold';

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
  const { getLook } = useTeamLook();
  const hasOvr = ranked.some((r) => r.ovr);
  const hasWl = ranked.some((r) => r.wl);
  const showReal = Object.keys(realPlaces).length > 0;
  const fold = usePowerFold(ranked.map((r) => r.id), myTeam);
  // On the narrowest phones the W-L gives way (the Table tab has it).
  const wlClass = hasOvr && showReal ? 'max-[359px]:hidden' : '';
  if (!ranked.length)
    return <p className="text-[13px] text-slate-500 px-1 py-2">{t('Read a photo of your standings to see the power ranking of your save.')}</p>;
  return (
    <>
      <table className="w-full text-[13px] sm:text-sm tabular-nums">
        <thead>
          <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
            <th className="w-6 py-1.5 text-center font-semibold">#</th>
            <th className="py-1.5 pl-1 text-left font-semibold">{t('Team')}</th>
            {hasWl && <th className={`${th} ${wlClass}`}>{t('W-L')}</th>}
            {hasOvr && (
              <th className={th} title={t('Average OVR of the starting five')}>
                {t('Average')}
              </th>
            )}
            {showReal && (
              <>
                <th className={th}>{t('Real')}</th>
                <th className={`${th} pr-0.5`}>±</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {ranked.map((r, i) => {
            if (!fold.shows(r.id, i)) return null;
            const mine = r.id === myTeam;
            const look = getLook(r.id, season);
            const real = realPlaces[r.id];
            const d = real ? real - (i + 1) : 0;
            return (
              <tr
                key={r.id}
                className={`border-t border-slate-100 dark:border-slate-200 ${mine ? 'bg-amber-50 dark:bg-amber-500/10 font-bold' : ''}`}
              >
                <td className="py-1.5 text-center text-slate-500 font-medium">{i + 1}</td>
                <td className="py-1.5 pl-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <TeamCrest teamId={r.id} size="sm" season={season} />
                    <span className={`truncate ${mine ? 'text-slate-900' : 'text-slate-800'}`}>
                      <span className="hidden sm:inline">{look?.city} </span>
                      {look?.name ?? r.id}
                    </span>
                  </span>
                </td>
                {hasWl && <td className={`py-1.5 px-1 text-right text-slate-900 whitespace-nowrap ${wlClass}`}>{r.wl ? `${r.wl.w}-${r.wl.l}` : '–'}</td>}
                {hasOvr && <td className="py-1.5 px-1 text-right text-slate-600">{r.ovr ? Math.round(r.ovr) : '–'}</td>}
                {showReal && (
                  <>
                    <td className="py-1.5 px-1 text-right text-slate-500 font-normal whitespace-nowrap">{real ? `${real}.º` : '–'}</td>
                    <td
                      className={`py-1.5 pl-1 pr-0.5 text-right font-bold ${
                        d > 0 ? 'text-emerald-700 dark:text-emerald-400' : d < 0 ? 'text-red-700 dark:text-red-400' : 'text-slate-400 font-normal'
                      }`}
                      title={t('Places better (+) or worse (−) in your league than in the real power ranking')}
                    >
                      {!real ? '' : d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '='}
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <PowerFoldButton {...fold} />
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
