import { ChevronLeft, ExternalLink, Pencil, PlayCircle } from 'lucide-react';
import { ReactNode, useMemo, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { useBigLogo, useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import type { Game, RealGame } from '../utils/gameDay';
import { Mark, RealGameInfo, realGameInfo, RealGameSide, realHeadline, SeasonLeader, Stat, STATS, surname } from '../utils/realGame';
import type { RealResult } from '../utils/realLeague';
import { GameEditor, ScoreSheet } from './GameDay';
import GameHeader, { GameHeaderSide } from './GameHeader';
import { shortHeadline } from '../utils/gameHeadline';
import { boxScoreUrl, highlightsUrl, streakLabel, useDayLabel } from './RealLeague';
import { TeamCrest } from './TeamCrest';

/**
 * A real game, like a Game Day of the real NBA: score, each team's leaders, how both are left and
 * who leads them this season. Wikipedia has no full box score, so that one is a web search.
 */
const STAT_LABEL: Record<Stat, string> = { pts: 'Points', reb: 'Rebounds', ast: 'Assists' };
/** On the narrowest phones, so that a long name fits in one line. */
const STAT_SHORT: Record<Stat, string> = { pts: 'Pts', reb: 'Reb', ast: 'Ast' };

function StatLabel({ stat }: { stat: Stat }) {
  const { t } = usePrefs();
  return (
    <>
      <span className="max-[359px]:hidden">{t(STAT_LABEL[stat])}</span>
      <span className="min-[360px]:hidden">{STAT_SHORT[stat]}</span>
    </>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-slate-200 bg-white px-3.5 sm:px-4 py-3">
      <h2 className="font-condensed text-[13px] font-bold uppercase tracking-wider text-slate-500 mb-2">{title}</h2>
      {children}
    </section>
  );
}

function Teams({ info, season }: { info: RealGameInfo; season: SeasonId }) {
  const { getLook } = useTeamLook();
  const team = (id: string, right: boolean) => (
    <span className={`flex-1 min-w-0 flex items-center gap-2 ${right ? 'flex-row-reverse' : ''}`}>
      <TeamCrest teamId={id} size="sm" season={season} />
      <span className="truncate text-[14px] font-semibold text-slate-900">{getLook(id, season)?.name ?? id}</span>
    </span>
  );
  return (
    <div className="flex items-center gap-2 pb-2">
      {team(info.away.id, false)}
      {team(info.home.id, true)}
    </div>
  );
}

/** Two values around what they measure, the better one in bold. */
function CompareRow({ label, away, home, best }: { label: ReactNode; away: ReactNode; home: ReactNode; best?: 'away' | 'home' }) {
  const tone = (on: boolean) => (on ? 'font-bold text-slate-900' : 'text-slate-600');
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] max-[359px]:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-2 border-t border-slate-100 dark:border-slate-200 text-[14px] max-[359px]:text-[13px] tabular-nums">
      <span className={tone(best === 'away')}>{away}</span>
      <span className="text-[12.5px] text-slate-500 text-center">{label}</span>
      <span className={`text-right ${tone(best === 'home')}`}>{home}</span>
    </div>
  );
}

function LeaderRow({ stat, away, home }: { stat: Stat; away?: Mark; home?: Mark }) {
  const { lang } = usePrefs();
  if (!away && !home) return null;
  const a = away?.value ?? 0;
  const h = home?.value ?? 0;
  const names = (m?: Mark) => (m ? new Intl.ListFormat(lang === 'es' ? 'es' : 'en', { type: 'conjunction' }).format(m.names.map(surname)) : '–');
  const value = (m: Mark | undefined, top: boolean, right: boolean) => (
    <span className={`shrink-0 min-w-7 font-condensed text-[26px] leading-none font-bold tabular-nums ${right ? 'text-right' : ''} ${top ? 'text-slate-900' : 'text-slate-500'}`}>
      {m?.value ?? '–'}
    </span>
  );
  const player = (m: Mark | undefined, top: boolean, right: boolean) => (
    <span className={`flex-1 max-[359px]:flex-auto min-w-0 text-[13.5px] max-[359px]:text-[13px] leading-tight ${right ? 'text-right' : ''} ${top ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>{names(m)}</span>
  );
  const bar = (n: number, top: boolean) => <span style={{ flexGrow: n, flexBasis: 0 }} className={`rounded-full ${top ? 'bg-[#0369a1] dark:bg-sky-400' : 'bg-slate-300 dark:bg-slate-400'}`} />;
  return (
    <div className="py-2.5 border-t border-slate-100 dark:border-slate-200">
      <div className="flex items-center gap-2">
        {value(away, a >= h, false)}
        {player(away, a >= h, false)}
        <span className="shrink-0 text-[12px] text-slate-500"><StatLabel stat={stat} /></span>
        {player(home, h >= a, true)}
        {value(home, h >= a, true)}
      </div>
      <div className="mt-2 flex gap-[3px] h-1.5" aria-hidden>
        {bar(a, a >= h)}
        {bar(h, h >= a)}
      </div>
    </div>
  );
}

export function RealGamePage({
  game,
  schedule,
  season,
  myTeam,
  games,
  allGames,
  onSave,
  onBack,
}: {
  game: RealResult;
  schedule: Record<string, RealGame[]>;
  season: SeasonId;
  myTeam: string | null;
  /** Your save's games, to see or note your result of this same game. */
  games: [string, Game][];
  allGames: Record<string, Game>;
  onSave: (day: string, game: Game | null) => void;
  onBack: () => void;
}) {
  const { t, lang } = usePrefs();
  const { getLook } = useTeamLook();
  const [awayLogo, homeLogo] = [useBigLogo(getLook(game.away, season)).src, useBigLogo(getLook(game.home, season)).src];
  const label = useDayLabel();
  const info = useMemo(() => realGameInfo(schedule, game), [schedule, game]);
  const [scoreDay, setScoreDay] = useState<string | null>(null);
  const [editDay, setEditDay] = useState<string | null>(null);
  const nameOf = (id: string) => getLook(id, season)?.name ?? id;
  const headline = realHeadline(game, info, nameOf);
  const wl = (s: RealGameSide) => `${s.line.wl.w}-${s.line.wl.l}`;
  const side = (s: RealGameSide, home: boolean): GameHeaderSide => {
    const look = getLook(s.id, season);
    return { name: look?.name ?? s.id, abbr: look?.abbr ?? s.id, logo: home ? homeLogo : awayLogo, color: look?.primary ?? '', color2: look?.secondary, home, record: wl(s) };
  };
  const { away, home } = info;
  const number = (n: number, digits = 0) => n.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: 'always' } as Intl.NumberFormatOptions);
  const better = (a: number, b: number) => (a === b ? undefined : a > b ? 'away' : 'home');
  const streakValue = (s: string) => (s ? (s[0] === 'W' ? 1 : -1) * Number(s.slice(1)) : 0);
  const share = (r: { w: number; l: number }) => (r.w + r.l ? r.w / (r.w + r.l) : 0);
  const hasLeaders = STATS.some((s) => away.leaders[s] || home.leaders[s]);
  const hasSeason = STATS.some((s) => away.season[s] && home.season[s]);
  const lead = (l?: SeasonLeader) => (l ? `${surname(l.name)}\u00a0·\u00a0${l.games}` : '–');
  const high = (m?: Mark) => (m ? `${m.names.map(surname).join(' / ')}\u00a0·\u00a0${m.value}` : '–');

  // Your save's version of this same game: same day and same rival.
  const rival = myTeam === game.away ? game.home : myTeam === game.home ? game.away : null;
  const mine = rival && allGames[game.day]?.rival === rival ? allGames[game.day] : null;
  const realWon = myTeam === game.away ? game.awayPts > game.homePts : game.homePts > game.awayPts;
  const same = mine?.result && (mine.result === 'W') === realWon;

  const link = 'flex-1 min-w-0 min-h-11 px-2 inline-flex items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-semibold text-center';
  return (
    <div className="max-w-3xl">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 min-h-10 pr-3 text-[14px] text-slate-600 hover:text-slate-900 cursor-pointer">
        <ChevronLeft className="w-4 h-4" aria-hidden />
        {t('Results')}
      </button>
      <section aria-label={t('Real game')} className="mt-1 rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <GameHeader
          icon={null}
          when={`${t('Real NBA')} · ${label(game.day, true)}`}
          headline={t(shortHeadline(headline.text), headline.vars)}
          me={side(away, false)}
          rival={side(home, true)}
          score={[game.awayPts, game.homePts]}
          facts={
            <>
              {info.arena && (
                <span>
                  {info.arena}
                  {info.attendance ? ` · ${t('{n} spectators', { n: number(info.attendance) })}` : ''}
                </span>
              )}
              <span>
                {t('Season series')}:{' '}
                <b>
                  {info.series.away}-{info.series.home}
                </b>
              </span>
            </>
          }
          labels={{ home: t('Home'), away: t('Visitor'), average: '', averageTitle: '', result: '', editResult: '' }}
        />
        <div className="flex gap-2 px-3 pb-3 pt-1">
          <a href={boxScoreUrl(nameOf(game.away), nameOf(game.home), game.day)} target="_blank" rel="noopener noreferrer" className={`${link} bg-[#0369a1] text-[#fff]`}>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden />
            {t('Find box score')}
            <span className="sr-only"> ({t('opens a Google search')})</span>
          </a>
          <a href={highlightsUrl(nameOf(game.away), nameOf(game.home), game.day)} target="_blank" rel="noopener noreferrer" className={`${link} border border-slate-300 text-slate-800`}>
            <PlayCircle className="w-4 h-4 shrink-0" aria-hidden />
            {t('Highlights')}
            <span className="sr-only"> ({t('opens a Google video search')})</span>
          </a>
        </div>
      </section>

      <div className="mt-3 grid gap-3 grid-cols-[minmax(0,1fr)] sm:grid-cols-2 items-start">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {hasLeaders && (
            <Card title={t('Game leaders')}>
              <Teams info={info} season={season} />
              {STATS.map((s) => (
                <LeaderRow key={s} stat={s} away={away.leaders[s]} home={home.leaders[s]} />
              ))}
            </Card>
          )}
          {rival && (
            <Card title={t('Your save')}>
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 text-[14px] leading-snug text-slate-700">
                  {mine?.result ? (
                    <>
                      <b className="text-slate-900">
                        {t(mine.result === 'W' ? 'Won' : 'Lost')}
                        {mine.score ? ` ${mine.score[0]}-${mine.score[1]}` : ''}
                      </b>
                      <span className={same ? 'text-emerald-700 dark:text-emerald-400' : ''}> · {t(same ? 'same as real life' : 'different from real life')}</span>
                    </>
                  ) : mine ? (
                    t('You have not noted this game yet.')
                  ) : (
                    t('Your calendar does not have this game on that day.')
                  )}
                </p>
                {mine && (
                  <button
                    type="button"
                    onClick={() => setScoreDay(game.day)}
                    className="shrink-0 inline-flex items-center gap-1.5 min-h-11 px-3 rounded-xl border border-slate-300 text-[13.5px] font-semibold text-slate-800 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" aria-hidden />
                    {t(mine.result ? 'Edit' : 'Note result')}
                  </button>
                )}
              </div>
            </Card>
          )}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <Card title={t('Both teams after the game')}>
            <Teams info={info} season={season} />
            <CompareRow label={t('Record')} away={wl(away)} home={wl(home)} best={better(share(away.line.wl), share(home.line.wl))} />
            <CompareRow
              label={t('Last 10 games')}
              away={`${away.line.last10.w}-${away.line.last10.l}`}
              home={`${home.line.last10.w}-${home.line.last10.l}`}
              best={better(share(away.line.last10), share(home.line.last10))}
            />
            <CompareRow label={t('Streak')} away={streakLabel(away.line.streak, t)} home={streakLabel(home.line.streak, t)} best={better(streakValue(away.line.streak), streakValue(home.line.streak))} />
            <CompareRow label={t('Points scored')} away={number(away.pointsFor, 1)} home={number(home.pointsFor, 1)} best={better(away.pointsFor, home.pointsFor)} />
            <CompareRow label={t('Points allowed')} away={number(away.pointsAgainst, 1)} home={number(home.pointsAgainst, 1)} best={better(home.pointsAgainst, away.pointsAgainst)} />
          </Card>
          {hasSeason && (
            <Card title={t('Season leaders')}>
              <Teams info={info} season={season} />
              {STATS.map((s) => (
                <CompareRow key={s} label={<StatLabel stat={s} />} away={lead(away.season[s])} home={lead(home.season[s])} />
              ))}
              <CompareRow label={t('Points high')} away={high(away.high)} home={high(home.high)} />
              <p className="mt-1 text-[12px] leading-snug text-slate-500">
                {t('Games in which each player had his team’s best mark ({a} and {b} played), and the most points in one game.', { a: away.played, b: home.played })}
              </p>
            </Card>
          )}
        </div>
      </div>
      {hasLeaders && <p className="mt-3 px-1 text-[11.5px] leading-snug text-slate-400">{t('Source: Wikipedia game logs (CC BY-SA 4.0)')}</p>}

      {scoreDay && myTeam && (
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
      {editDay && myTeam && (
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
    </div>
  );
}
