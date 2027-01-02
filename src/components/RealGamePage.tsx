import { ChevronLeft, ExternalLink, Pencil, PlayCircle } from 'lucide-react';
import { ReactNode, useMemo, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { useBigLogo, useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import type { Game, RealGame } from '../utils/gameDay';
import { Mark, markNames, playerNamed, realGameInfo, RealGameSide, realHeadline, SeasonLeader, Stat, STATS, surname } from '../utils/realGame';
import type { RealResult } from '../utils/realLeague';
import { ERA, PLAYERS_DATABASE } from '../data/era';
import { jerseyFor } from '../data/jerseys';
import { DuelColors, DuelFacts, DuelMarks, DuelPoster, DuelResult, DuelTeams, type PosterSide } from './DuelArt';
import { GameEditor, initials, JerseyArt, ScoreSheet, useMatchupColors } from './GameDay';
import { RosterBox, RosterHead } from './RosterArt';
import GameHeader, { GameHeaderSide } from './GameHeader';
import { shortHeadline } from '../utils/gameHeadline';
import { boxScoreUrl, highlightsUrl, streakLabel, useDayLabel } from './RealLeague';

/**
 * A real game, like a Game Day of the real NBA: score, each team's leaders, how both are left and
 * who leads them this season. Wikipedia has no full box score, so that one is a web search.
 */
const STAT_SHORT: Record<Stat, string> = { pts: 'Pts', reb: 'Reb', ast: 'Ast' };
const STAT_LINE: Record<Stat, [string, string]> = { pts: ['{pts} pts', 'pts'], reb: ['{n} reb', 'n'], ast: ['{n} ast', 'n'] };

const Part = ({ title, children, foot }: { title: string; children: ReactNode; foot?: string }) => (
  <section aria-label={title}>
    <RosterHead title={title} />
    <RosterBox>{children}</RosterBox>
    {foot && <p className="du-foot">{foot}</p>}
  </section>
);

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
  const better = (a: number, b: number) => (a === b ? undefined : a > b ? ('a' as const) : ('b' as const));
  const streakValue = (s: string) => (s ? (s[0] === 'W' ? 1 : -1) * Number(s.slice(1)) : 0);
  const share = (r: { w: number; l: number }) => (r.w + r.l ? r.w / (r.w + r.l) : 0);
  const hasLeaders = STATS.some((s) => away.leaders[s] || home.leaders[s]);
  const hasSeason = STATS.some((s) => away.season[s] && home.season[s]);
  const lead = (l?: SeasonLeader) => l && { name: surname(l.name), value: l.games };
  const markOf = (m?: Mark) => m && { name: markNames(m), value: m.value };

  const { ca, cb } = useMatchupColors(game.away, game.home);
  const names = { a: nameOf(game.away), b: nameOf(game.home) };
  /** The top scorer of a team in large, with the rest he led. */
  const figure = (s: RealGameSide, atHome: boolean): PosterSide | undefined => {
    const pts = s.leaders.pts;
    if (!pts) return undefined;
    const [name] = pts.names;
    const player = playerNamed(PLAYERS_DATABASE, name, s.id);
    const full = player?.name ?? name;
    const led = STATS.filter((k) => k === 'pts' || (pts.names.length === 1 && s.leaders[k]?.names.some((n) => surname(n) === surname(name))));
    return {
      name: markNames(pts),
      over: pts.names.length === 1 && surname(full) !== full ? full.slice(0, full.length - surname(full).length).trim() : undefined,
      line: led.map((k) => t(STAT_LINE[k][0], { [STAT_LINE[k][1]]: s.leaders[k]!.value })).join(' · '),
      art: <JerseyArt label={jerseyFor(ERA.id, full, s.id, season) || player?.jersey?.trim() || initials(full)} teamId={s.id} season={season} home={atHome} size={92} />,
    };
  };
  const stars = [figure(away, false), figure(home, true)] as const;
  const poster = stars[0] && stars[1] ? ([stars[0], stars[1]] as const) : null;
  const leaderRows = STATS.filter((k) => (k !== 'pts' || !poster) && (away.leaders[k] || home.leaders[k])).map((k) => ({ label: STAT_SHORT[k], a: markOf(away.leaders[k]), b: markOf(home.leaders[k]) }));

  // Your save's version of this same game: same day and same rival.
  const rival = myTeam === game.away ? game.home : myTeam === game.home ? game.away : null;
  const mine = rival && allGames[game.day]?.rival === rival ? allGames[game.day] : null;
  const realWon = myTeam === game.away ? game.awayPts > game.homePts : game.homePts > game.awayPts;
  const same = mine?.result && (mine.result === 'W') === realWon;

  const link = 'flex-1 min-w-0 min-h-11 px-1.5 inline-flex items-center justify-center gap-1.5 rounded-[9px] text-[15px] max-[379px]:text-[14px] leading-tight font-semibold text-center';
  return (
    <div className="max-w-3xl">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 min-h-11 pr-3 text-base text-slate-700 hover:text-slate-900 cursor-pointer">
        <ChevronLeft className="w-5 h-5" aria-hidden />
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
          <a href={boxScoreUrl(nameOf(game.away), nameOf(game.home), game.day)} target="_blank" rel="noopener noreferrer" className={`${link} ui-go`}>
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

      <DuelColors a={ca} b={cb}>
        <div className="mt-5 grid gap-5 grid-cols-[minmax(0,1fr)] sm:grid-cols-2 items-start">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
            {hasLeaders && (
              <Part title={t('Game leaders')}>
                {poster ? <DuelPoster a={poster[0]} b={poster[1]} mid={`${away.leaders.pts!.value}-${home.leaders.pts!.value}`} /> : <DuelTeams {...names} />}
                <DuelMarks items={leaderRows} />
              </Part>
            )}
            {rival && (
              <Part title={t('Your save')}>
                <DuelResult
                  title={mine?.result ? `${t(mine.result === 'W' ? 'Won' : 'Lost')}${mine.score ? ` ${mine.score[0]}-${mine.score[1]}` : ''}` : undefined}
                  text={t(mine?.result ? (same ? 'Same as in real life' : 'Different from real life') : mine ? 'You have not noted this game yet.' : 'Your calendar does not have this game on that day.')}
                  action={mine ? { label: t(mine.result ? 'Edit' : 'Note result'), icon: <Pencil size={17} aria-hidden="true" />, onClick: () => setScoreDay(game.day) } : undefined}
                />
              </Part>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
            <Part title={t('Both teams after the game')}>
              <DuelTeams {...names} />
              <DuelFacts
                items={[
                  { label: t('Record'), a: wl(away), b: wl(home), best: better(share(away.line.wl), share(home.line.wl)) },
                  { label: t('Last 10 games'), a: `${away.line.last10.w}-${away.line.last10.l}`, b: `${home.line.last10.w}-${home.line.last10.l}`, best: better(share(away.line.last10), share(home.line.last10)) },
                  { label: t('Streak'), a: streakLabel(away.line.streak, t), b: streakLabel(home.line.streak, t), best: better(streakValue(away.line.streak), streakValue(home.line.streak)) },
                  { label: t('Points scored'), a: number(away.pointsFor, 1), b: number(home.pointsFor, 1), best: better(away.pointsFor, home.pointsFor) },
                  { label: t('Points allowed'), a: number(away.pointsAgainst, 1), b: number(home.pointsAgainst, 1), best: better(home.pointsAgainst, away.pointsAgainst) },
                ]}
              />
            </Part>
            {hasSeason && (
              <Part
                title={t('Season leaders')}
                foot={t('Games in which each player had his team’s best mark ({a} and {b} played), and the most points in one game.', { a: away.played, b: home.played })}
              >
                <DuelMarks
                  items={[
                    ...STATS.map((k) => ({ label: STAT_SHORT[k], a: lead(away.season[k]), b: lead(home.season[k]) })),
                    { label: t('Top'), a: markOf(away.high), b: markOf(home.high) },
                  ]}
                />
              </Part>
            )}
          </div>
        </div>
      </DuelColors>
      {hasLeaders && <p className="mt-4 px-1 text-[13px] leading-snug text-slate-600">{t('Source: Wikipedia game logs (CC BY-SA 4.0)')}</p>}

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
