import { ChevronDown, Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { ERA, TEAMS } from '../data/era';
import { useFold } from '../hooks/useFold';
import { useSeasonView } from '../hooks/useSeasonView';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import type { LeagueLedgerState } from '../types/nba';
import { postseasonStart } from '../utils/agenda';
import { boardAfter, boardBefore, type BoardNews } from '../utils/board';
import { starOf, useInjuries } from '../utils/gameDay';
import { gamePreview, gameReport, type NextGame, type TeamStory } from '../utils/gameNews';
import { seriesOfGame, seriesPreview, seriesReport } from '../utils/seriesNews';
import { progress, rowsAfter } from '../utils/progress';
import { isTeamActiveInSeason, teamAlignment } from '../utils/rosterEngine';
import type { SpecialGame } from '../utils/specialGame';
import { useStandings, useTeamStandings } from '../utils/standings';
import { storyAfter, storyBefore, type StoryNews } from '../utils/storylines';
import { MoodBar } from './Board';
import { MIN_RANKED, useDateFmt, useSpecialGame, type useMatchup } from './GameDay';
import { TeamCrest } from './TeamCrest';

const TITLE = 'font-condensed text-[20px] font-bold leading-[1.15] text-slate-900';
const TEXT = 'text-[15px] leading-[1.55] text-slate-800 text-pretty';

/** The last results of a team, oldest first. */
function Last({ list, real }: { list: ('W' | 'L')[]; real?: boolean }) {
  const { t } = usePrefs();
  if (!list.length) return null;
  return (
    <div className="my-2 flex flex-wrap items-center gap-1 text-[13px] text-slate-500">
      <span className="mr-1">{t(real ? 'Last {n} in real life' : 'Last {n}', { n: list.length })}</span>
      {list.map((r, i) => (
        <span key={i} className={`grid h-6 min-w-[26px] place-items-center rounded-md px-1 text-[12px] font-bold text-[#fff] ${r === 'W' ? 'bg-[#15803d]' : 'bg-[#b91c1c]'}`} title={t(r === 'W' ? 'Win' : 'Loss')}>
          <span aria-hidden="true">{t(r)}</span>
          <span className="sr-only">{t(r === 'W' ? 'Win' : 'Loss')}</span>
        </span>
      ))}
    </div>
  );
}

/** Your next games in a row of cards: day, rival, home or away and its W-L. */
function NextGames({ list }: { list: NextGame[] }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const fmt = useDateFmt();
  return (
    <ul className="mt-3 grid grid-cols-1 gap-x-6 @min-[600px]:grid-cols-2">
      {list.map((g) => (
        <li key={g.day} className="flex min-h-11 items-center gap-2.5 border-t border-slate-100 py-1.5 text-[14px]">
          <span className="w-[74px] shrink-0 text-slate-500 first-letter:uppercase">{fmt(g.day, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          <TeamCrest teamId={g.team} size="sm" />
          <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">{getLook(g.team)?.name ?? g.team}</span>
          {g.wl && <span className="tabular-nums text-slate-600">{g.wl}</span>}
          <span className={`w-14 shrink-0 text-right text-[13px] font-semibold ${g.away ? 'text-brand-ink' : 'text-slate-600'}`}>{t(g.away ? 'Away' : 'Home')}</span>
        </li>
      ))}
    </ul>
  );
}

/** A block of the news; `wide` takes the whole row. */
function Block({ head, wide, children }: { head: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`mt-4 border-t border-slate-200 pt-4 ${wide ? '@min-[600px]:col-span-2' : ''}`}>
      <div className="mb-1.5 flex items-center gap-2.5">{head}</div>
      {children}
    </div>
  );
}

function Side({ story }: { story: TeamStory }) {
  return (
    <Block head={<><TeamCrest teamId={story.team} size="sm" /><h3 className={TITLE}>{story.title}</h3></>}>
      <Last list={story.last} real={story.real} />
      {story.text && <p className={TEXT}>{story.text}</p>}
    </Block>
  );
}

/** What makes the game more than another one, ahead of the rest of the news. */
function SpecialPart({ special }: { special?: SpecialGame }) {
  const { t } = usePrefs();
  if (!special) return null;
  return (
    <div className="mt-4 rounded-xl bg-[color-mix(in_srgb,#f5b301_16%,transparent)] px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#8a5a00] dark:text-[#f5b301]">
        <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
        {t('Special game')}
      </p>
      <h3 className={`${TITLE} mt-0.5 mb-1`}>{special.title}</h3>
      {special.text && <p className={TEXT}>{special.text}</p>}
    </div>
  );
}

interface SeasonNews {
  story?: StoryNews;
  board?: BoardNews;
}
/** What the game means for your season: the story it belongs to and what the board has at stake. */
function SeasonParts({ news }: { news?: SeasonNews }) {
  if (!news?.story && !news?.board) return null;
  const label = 'mb-0.5 text-[13px] text-slate-500';
  return (
    <>
      {news.story && (
        <div className="mt-4 border-t border-slate-200 pt-4">
          <p className={label}>{news.story.label}</p>
          <h3 className={TITLE}>{news.story.title}</h3>
          <p className={`mt-1 ${TEXT}`}>{news.story.text}</p>
        </div>
      )}
      {news.board && (
        <div className="mt-4 border-t border-slate-200 pt-4">
          <p className={label}>{news.board.label}</p>
          <h3 className={TITLE}>{news.board.title}</h3>
          {news.board.mood && <MoodBar mood={news.board.mood} />}
          <p className={`mt-1 ${TEXT}`}>{news.board.text}</p>
        </div>
      )}
    </>
  );
}

/** A piece of news about a game. It stays folded on this device if you fold it. */
function NewsCard({ title, foldKey, lead, special, news, children, note }: { special?: SpecialGame; news?: SeasonNews; title: string; foldKey: string; lead: string; children: ReactNode; note?: string }) {
  const { t } = usePrefs();
  const [open, toggle] = useFold(foldKey);
  return (
    <section className={`@container mb-3 rounded-2xl border border-slate-200 bg-white px-3.5 ${open ? 'pb-3.5' : ''}`} aria-label={title}>
      <button type="button" onClick={toggle} aria-expanded={open} className="flex min-h-11 w-full cursor-pointer items-center gap-2 text-left">
        <h2 className="flex-1 font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">{title}</h2>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-slate-700">
          {t(open ? 'Fold' : 'Open')}
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
      </button>
      {open && (
        <>
          <p className="text-[17px] font-semibold leading-[1.45] text-slate-900 text-pretty">{lead}</p>
          <SpecialPart special={special} />
          <SeasonParts news={news} />
          <div className="@min-[600px]:grid @min-[600px]:grid-cols-2 @min-[600px]:gap-x-6">{children}</div>
          {note && <p className="mt-3.5 text-[12.5px] leading-snug text-slate-500">{note}</p>}
        </>
      )}
    </section>
  );
}

/** The game in focus told as news: the preview until it is played, then the report. */
export function GameNews({ m, state }: { m: ReturnType<typeof useMatchup>; state: LeagueLedgerState }) {
  const { t, lang } = usePrefs();
  const { getLook } = useTeamLook();
  const fmt = useDateFmt();
  const { injured } = useInjuries(ERA.id);
  const standings = useTeamStandings(ERA.id, m.season);
  const saved = useStandings(ERA.id, m.season);
  const special = useSpecialGame(m);
  const view = useSeasonView(m, state);
  const { myTeam, rival, focus: day, game, season } = m;
  if (!myTeam || !rival || !day || !game) return null;
  // Its number in your regular season: the playoffs have their own news.
  const n = view ? view.games.findIndex(([d]) => d === day) : -1;
  const goal = view?.goal && n >= view.goal.from ? view.goal : undefined;
  const news: SeasonNews | undefined = !view || n < 0 ? undefined
    : game.result ? { story: storyAfter(view, n + 1), board: goal && boardAfter(view, goal, n + 1) }
    // Of a game further ahead nothing can be said yet.
    : n <= view.done ? { story: storyBefore(view, n), board: goal && boardBefore(view, goal, n) } : undefined;

  /** Teams of its conference with a W-L (0 when it has none itself). */
  const sizeOf = (id: string) => (standings[id] ? Object.values(standings).filter((s) => s.conference === standings[id].conference).length : 0);
  const ranked = (id: string) => sizeOf(id) >= MIN_RANKED;
  const base = {
    t,
    lang,
    nameOf: (id: string) => getLook(id, season)?.name ?? id,
    date: (d: string) => fmt(d, { day: 'numeric', month: 'short' }),
    era: ERA.id,
    season,
    day,
    game,
    myTeam,
    games: m.games,
  };

  const teams = TEAMS.filter((x) => isTeamActiveInSeason(x.id, season)).map((x) => ({ id: x.id, ...teamAlignment(x, season) }));

  // In the playoffs the news is the series.
  const { full, rows } = m.playoffs;
  const series = seriesOfGame(full, myTeam, rival, day, season);

  if (game.result) {
    const realGame = m.realSchedule?.[myTeam]?.find((g) => g[0] === day && g[1] === rival);
    // Today's standings only go with your last game; an earlier one, with those read before you played another.
    const regular = m.games.filter(([d]) => d < postseasonStart(season));
    const latest = !regular.some(([d, g]) => d > day && g.result);
    const then = latest ? undefined : rowsAfter(saved, myTeam, regular.filter(([d]) => d <= day).length);
    const moves = latest ? progress(base, saved, teams, saved?.rows, season, m.day) : then && progress(base, saved, teams, then.rows, season, then.day);
    const input = { ...base, moves, record: standings[myTeam]?.wl ?? m.record, place: ranked(myTeam) ? standings[myTeam] : undefined, size: sizeOf(myTeam), standings, ranked, realGame, seriesTold: special?.series };
    const report = gameReport({ ...input, series: series && seriesReport(input, full, series, rows) });
    const narrow = report.parts.filter((p) => !p.last && !p.next);
    return (
      <NewsCard title={t('The report')} foldKey="ui-game-day-report-open" lead={report.lead} special={special} news={news}>
        {report.parts.map((p) => (
          <Block key={p.title} wide={Boolean(p.last || p.next) || (narrow.length % 2 === 1 && p === narrow[narrow.length - 1])} head={<h3 className={TITLE}>{p.title}</h3>}>
            {p.last && <Last list={p.last} />}
            <p className={TEXT}>{p.text}</p>
            {p.next && <NextGames list={p.next} />}
          </Block>
        ))}
      </NewsCard>
    );
  }

  // The play-in, or a bracket not known yet: there is no series to tell.
  if (day >= postseasonStart(season) && !series) return null;
  const hurt = (team: string) =>
    (m.rosters[team]?.activePlayers ?? [])
      .filter((e) => injured[e.player.id]?.team === team)
      .sort((a, b) => Number(Boolean(b.player.isStarter)) - Number(Boolean(a.player.isStarter)))
      .map((e) => e.player.name);
  const input = {
    ...base,
    today: m.day,
    moves: progress(base, saved, teams, saved?.rows, season, m.day),
    standings,
    ranked,
    realSchedule: m.realSchedule,
    stars: { mine: starOf(m.mine), theirs: starOf(m.theirs) },
    hurt: { mine: hurt(myTeam), theirs: hurt(rival) },
  };
  const preview = series ? seriesPreview(input, full, series, rows) : gamePreview(input);
  return (
    <NewsCard
      title={t('The preview')}
      foldKey="ui-game-day-story-open"
      lead={preview.lead}
      special={special}
      news={news}
      note={preview.missing ? t('With a photo of your standings, the preview tells how the rival is doing in your save.') : undefined}
    >
      <Side story={preview.me} />
      <Side story={preview.rival} />
      {preview.history && (
        <Block wide head={<h3 className={TITLE}>{preview.history.title}</h3>}>
          <p className={TEXT}>{preview.history.text}</p>
        </Block>
      )}
      {preview.next && (
        <Block wide head={<h3 className={TITLE}>{preview.next.title}</h3>}>
          <p className={TEXT}>{preview.next.text}</p>
        </Block>
      )}
    </NewsCard>
  );
}
