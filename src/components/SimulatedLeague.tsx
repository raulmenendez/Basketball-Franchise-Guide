import { Pencil } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import type { Game, RealGame } from '../utils/gameDay';
import { fixturesOn, SimPowerLine } from '../utils/realLeague';
import { WL } from '../utils/standings';
import { GameEditor, ScoreSheet } from './GameDay';
import { PowerFoldButton, usePowerFold } from './PowerFold';
import { DayHeading, DayStrip, FixtureCard, useDayLabel } from './RealLeague';
import { TeamCrest } from './TeamCrest';

/** Clasificación → Tu partida: the power ranking and the games of your save, like their real NBA twins. */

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
                <td className="py-1.5 pl-1">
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

/** Your games by day, played or to play, with the other games of that day when you follow the real schedule. */
export function SimResultsPanel({
  games,
  allGames,
  season,
  myTeam,
  agendaDay,
  schedule,
  records,
  onSave,
}: {
  games: [string, Game][];
  allGames: Record<string, Game>;
  season: SeasonId;
  myTeam: string | null;
  agendaDay: string | null;
  schedule: Record<string, RealGame[]> | null;
  /** W-L of each team in your save. */
  records?: Record<string, WL>;
  onSave: (day: string, game: Game | null) => void;
}) {
  const { t } = usePrefs();
  const label = useDayLabel();
  const { getLook } = useTeamLook();
  const days = useMemo(() => games.map(([d]) => d), [games]);
  // Where your save is: the last game up to your Agenda day, else the last one with a result.
  const home = useMemo(() => {
    const upTo = agendaDay ? days.filter((d) => d <= agendaDay).pop() : games.filter(([, g]) => g.result).pop()?.[0];
    return upTo ?? days[0] ?? null;
  }, [agendaDay, days, games]);
  const [picked, setDay] = useState<string | null>(home);
  useEffect(() => setDay(home), [home]);
  const [scoreDay, setScoreDay] = useState<string | null>(null);
  const [editDay, setEditDay] = useState<string | null>(null);
  const day = picked && allGames[picked] ? picked : home;
  const game = day ? allGames[day] : undefined;
  if (!myTeam) return <p className="text-[13px] text-slate-500 px-1 py-2">{t('Choose your team to see its games here.')}</p>;
  if (!day || !game)
    return <p className="text-[13px] text-slate-500 px-1 py-2">{t('No games yet: add them in the Agenda’s calendar, by photo or by hand.')}</p>;

  const real = schedule?.[myTeam]?.find((g) => g[0] === day && g[1] === game.rival);
  const others = real && schedule ? fixturesOn(schedule, day, true).filter((g) => g.away !== myTeam && g.home !== myTeam) : [];
  const away = game.away ? myTeam : game.rival;
  const homeTeam = game.away ? game.rival : myTeam;
  const side = (id: string, atHome: boolean) => {
    const pts = game.score?.[id === myTeam ? 0 : 1];
    const won = game.result ? (game.result === 'W') === (id === myTeam) : false;
    return (
      <div className={`flex items-center gap-2 ${won || !game.result ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
        <TeamCrest teamId={id} size="sm" season={season} />
        <span className="truncate">
          {atHome && <span className="text-slate-400 font-normal mr-0.5">@</span>}
          {getLook(id, season)?.name ?? id}
        </span>
        <span className="ml-auto tabular-nums">{pts ?? (won ? t('Win') : game.result ? '' : records?.[id] ? `${records[id].w}-${records[id].l}` : '')}</span>
      </div>
    );
  };
  const realWon = real && real[3] !== undefined && real[4] !== undefined ? real[3] > real[4] : null;
  return (
    <>
      <DayStrip days={days} day={day} onPick={setDay} isPlayed={(d) => Boolean(allGames[d]?.result)} />
      <DayHeading
        title={label(day, true)}
        note={t(game.result ? 'Your game' : 'Your game · to be played')}
        back={home && day !== home ? { label: t('Back to your day'), go: () => setDay(home) } : undefined}
      />
      <div className="rounded-xl border border-amber-300 bg-amber-50/60 dark:bg-amber-500/10 px-3 py-2 text-[13.5px]">
        <div className="space-y-1.5">
          {side(away, false)}
          {side(homeTeam, true)}
        </div>
        <div className="mt-2 pt-2 border-t border-amber-200 dark:border-amber-500/30 flex items-center justify-between gap-2">
          <span className="text-[12px] text-slate-600">
            {realWon !== null && (
              <>
                {t('In real life')}:{' '}
                <span className="whitespace-nowrap">
                  {t(realWon ? 'Won' : 'Lost')} {real![3]}-{real![4]}
                </span>
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => setScoreDay(day)}
            className="shrink-0 inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[12.5px] font-semibold text-slate-900 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            {t(game.result ? 'Edit' : 'Note result')}
          </button>
        </div>
      </div>
      {others.length > 0 && (
        <>
          <h3 className="mt-3 mb-1.5 px-0.5 text-[12px] font-semibold uppercase tracking-wider text-slate-500">{t('Other games that day')}</h3>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {others.map((g) => (
              <FixtureCard key={g.away + g.home} game={g} season={season} myTeam={myTeam} records={records} />
            ))}
          </div>
          <p className="mt-2 px-0.5 text-[12px] leading-snug text-slate-500">
            {t('Of the other teams your save only gives the W-L, so their games have no score.')}
          </p>
        </>
      )}
      {scoreDay && (
        <ScoreSheet
          day={scoreDay}
          games={games}
          myTeam={myTeam}
          onSave={onSave}
          onEditGame={(d) => {
            setScoreDay(null);
            setEditDay(d);
          }}
          onClose={() => setScoreDay(null)}
        />
      )}
      {editDay && (
        <GameEditor
          day={editDay}
          game={allGames[editDay]}
          season={season}
          myTeam={myTeam}
          onSave={(g) => {
            onSave(editDay, g);
            setEditDay(null);
          }}
          onClose={() => setEditDay(null)}
        />
      )}
    </>
  );
}
