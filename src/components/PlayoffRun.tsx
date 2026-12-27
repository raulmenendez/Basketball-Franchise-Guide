import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { SeasonId } from '../types/nba';
import { Bracket, conferenceOf, PlayIn, PlayInGame, PlayoffRun, Series } from '../utils/playoffs';
import { openBracket } from '../utils/standings';
import { bracketSeeds, BracketPanel, Crest, useSeriesText } from './Playoffs';
import { useTableTeam } from './RealLeague';
import { ResultsGrid, ResultTile } from './ResultsArt';
import '../otherSeries.css';
import '../teamHero.css';

/** Pieces of the Agenda during the playoffs: your way through the rounds, your series and the others. */

const HEAD = 'font-condensed text-[15px] font-bold leading-tight text-slate-900';
const PRIMARY = 'w-full min-h-11 rounded-lg bg-brand-navy px-3 text-[13.5px] font-bold text-[#fff] cursor-pointer';
const SECONDARY = 'w-full min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-[13.5px] font-semibold text-slate-900 cursor-pointer hover:border-slate-400';

/** Your rounds, for the line over the week: which ones you have reached and the score of the current one. */
export function playoffSteps(run: PlayoffRun) {
  const at = run.series!.round - 1;
  return ['First round', 'Semifinal', run.conf === 'E' ? 'East Final' : 'West Final', 'Finals'].map((label, i) => ({
    label,
    current: i === at,
    reached: i <= at,
    lost: i === at && run.stage === 'out',
    // Without a rival yet there is no series to count.
    score: run.rival ? `${run.score[0]}-${run.score[1]}` : '?',
  }));
}

/**
 * Your series game by game: what is played, today's and the ones to come. The whole strip opens the
 * series (`onOpen`), or each game with a day opens its preview (`onPick`).
 */
export function SeriesStrip({ run, season, nextLabel, onOpen, onPick, selected }: {
  run: PlayoffRun;
  season: SeasonId;
  nextLabel?: string;
  onOpen?: () => void;
  onPick?: (day: string) => void;
  /** Day of the game shown, with `onPick`. */
  selected?: string | null;
}) {
  const { t } = usePrefs();
  const title = useSeriesText(season).title(run.series!);
  const s = run.series!;
  const total = run.score[0] + run.score[1];
  const over = Boolean(s.winner);
  // Only the score of the series was typed: how many games there were, not how each one went.
  const byHand = total > run.played.length;
  const cells = run.home.slice(0, over ? total : undefined).map((home, i) => {
    const g = byHand ? undefined : run.played[i]?.[1];
    const now = run.next?.n === i + 1;
    const sure = i < s.need + Math.min(s.x, s.y);
    return {
      day: now ? run.next!.day : byHand ? undefined : run.played[i]?.[0],
      tone: g ? (g.result === 'W' ? 'w' : 'l') : now ? 'now' : i < total ? 'past' : sure ? '' : 'maybe',
      text: g ? (g.score ? `${g.score[0]}-${g.score[1]}` : t(g.result === 'W' ? 'W' : 'L')) : now ? nextLabel : i < total ? '✓' : '–',
      where: byHand && i < total ? '' : home === undefined ? '' : t(home ? 'home' : 'away'),
    };
  });
  const TONE: Record<string, string> = {
    w: 'border-transparent bg-emerald-50 [&_b]:text-emerald-700',
    l: 'border-transparent bg-red-50 [&_b]:text-red-700',
    now: 'border-brand-orange ring-1 ring-brand-orange',
    past: 'border-transparent bg-slate-100',
    maybe: 'border-dashed border-slate-300 opacity-70',
    '': 'border-slate-200',
  };
  const grid = {
    className: 'grid w-full gap-[3px] min-[360px]:gap-[5px]',
    style: { gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` },
  };
  const CELL = 'block rounded-[9px] border py-1 text-center leading-tight';
  const body = (c: (typeof cells)[number], i: number) => (
    <>
      <span className="block text-[11px] text-slate-500">{t('G{n}', { n: i + 1 })}</span>
      <b className="block whitespace-nowrap font-condensed text-[12px] font-bold tabular-nums text-slate-900 min-[400px]:text-[13.5px] min-[480px]:text-[15.5px]">{c.text}</b>
      <span className="block text-[11px] text-slate-500">{c.where || '\u00a0'}</span>
    </>
  );
  return (
    <div className="px-3 pb-2.5 pt-2.5">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <h4 className={HEAD}>{title}</h4>
        <span className="text-[12px] text-slate-500">{t('Best of {n}', { n: s.need * 2 - 1 })}</span>
      </div>
      {onPick ? (
        <div role="group" aria-label={t('The series, game by game')} {...grid}>
          {cells.map((c, i) =>
            c.day ? (
              <button
                key={i}
                type="button"
                onClick={() => onPick(c.day!)}
                aria-pressed={c.day === selected}
                className={`${CELL} ${TONE[c.tone]} cursor-pointer ${c.day === selected ? 'outline-2 outline-offset-1 outline-brand-navy' : ''}`}
              >
                {body(c, i)}
              </button>
            ) : (
              <span key={i} className={`${CELL} ${TONE[c.tone]}`}>{body(c, i)}</span>
            )
          )}
        </div>
      ) : (
        <button type="button" onClick={onOpen} aria-label={t('The series, game by game')} {...grid} className={`${grid.className} cursor-pointer`}>
          {cells.map((c, i) => (
            <span key={i} className={`${CELL} ${TONE[c.tone]}`}>{body(c, i)}</span>
          ))}
        </button>
      )}
    </div>
  );
}

/** A series in the colours of both teams, with their seeds; the whole tile opens it. */
function SeriesTile({ s, season, seeds, onOpen }: { s: Series; season: SeasonId; seeds: Record<string, number>; onOpen: (s: Series) => void }) {
  const { t, lang } = usePrefs();
  const text = useSeriesText(season);
  const team = useTableTeam(season);
  const side = (id: string, score: number) => {
    const seed = seeds[id] && (lang === 'es' ? `${seeds[id]}.º` : `#${seeds[id]}`);
    return { team: team(id), score, record: [seed, s.winner === id && t('Through')].filter(Boolean).join(' · ') || undefined };
  };
  return (
    <div className={`os-tile ${s.winner ? 'over' : ''}`}>
      <ResultTile away={side(s.a!, s.x)} home={side(s.b!, s.y)} />
      <button type="button" onClick={() => onOpen(s)} aria-label={`${text.title(s)}: ${text.line(s)}`} />
    </div>
  );
}

/** The other series: where your next rival comes from, the rest of the round and, folded, the whole bracket. */
export function OtherSeries({ run, bracket, season, myTeam, onOpen }: { run: PlayoffRun; bracket: Bracket; season: SeasonId; myTeam: string; onOpen: (s: Series) => void }) {
  const { t } = usePrefs();
  const [whole, setWhole] = useState(false);
  const playing = run.stage === 'playing';
  const next = playing || run.stage === 'waiting' ? run.feeders : [];
  // The round being played: yours, or after going out, the first one with a series left.
  const all = [bracket.rounds.W, bracket.rounds.E].flatMap((r) => r.flat()).concat(bracket.final);
  const round = playing ? run.series!.round : run.stage === 'waiting' ? run.series?.round : all.find((s) => !s.winner && s.a && s.b)?.round;
  const rest = (conf: 'W' | 'E') =>
    // In the first round there would be six more: they are in the bracket.
    round && round > 1 && round < 4 ? bracket.rounds[conf][round - 1].filter((s) => s.a && s.b && s !== run.series && s.key !== run.series?.key && !next.some((n) => n.key === s.key)) : [];
  const seeds = bracketSeeds(bracket);
  const groups = [
    { label: 'Your next rival', note: run.stage === 'waiting' ? 'Note who goes through' : 'Comes out of here', list: next },
    ...(['E', 'W'] as const).map((c) => ({ label: `In the ${conferenceOf(c)}`, note: round === 3 ? 'Conference final' : 'Semifinals', list: rest(c) })),
    { label: 'Finals', note: '', list: round === 4 && !playing && bracket.final.a && bracket.final.b && run.stage === 'out' && run.series?.round !== 4 ? [bracket.final] : [] },
  ].filter((g) => g.list.length);
  return (
    <section aria-label={t('Other series')}>
      {groups.map((g) => (
        <div key={g.label} className={`ld os ${g.list.length > 1 ? 'os-two' : 'os-one'}`}>
          <div className="ld-head">
            <h2>{t(g.label)}</h2>
            {g.note && <small>{t(g.note)}</small>}
          </div>
          <ResultsGrid compact={g.list.length > 1}>
            {g.list.map((s) => (
              <SeriesTile key={s.key} s={s} season={season} seeds={seeds} onOpen={onOpen} />
            ))}
          </ResultsGrid>
        </div>
      ))}
      <div className="mt-2.5 rounded-2xl border border-slate-200 bg-white px-3 py-1">
        <button type="button" onClick={() => setWhole(!whole)} aria-expanded={whole} className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left">
          <span className={HEAD}>{t('Whole bracket')}</span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${whole ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {whole && <BracketPanel bare bracket={bracket} season={season} myTeam={myTeam} onOpen={onOpen} />}
      </div>
    </section>
  );
}

function PlayInRow({ g, season, onPick }: { g: PlayInGame; season: SeasonId; onPick: (key: keyof PlayIn, winner: string) => void }) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  return (
    <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label={`${text.name(g.a)} – ${text.name(g.b)}`}>
      {[g.a!, g.b!].map((id) => (
        <button key={id} type="button" onClick={() => onPick(g.key, id)} className={`${SECONDARY} flex min-h-11 min-w-0 items-center justify-center gap-1.5 px-1.5!`}>
          <Crest id={id} season={season} size={24} />
          <span className="truncate">{t('{team} win', { team: text.name(id) })}</span>
        </button>
      ))}
    </div>
  );
}

/** Your playoffs when there is no game of yours to preview: play-in, waiting, out, champion or no bracket yet. */
export function RunCard({ run, bracket, season, myTeam, onPlayIn, onOpenSeries, onOpenSeasons }: {
  run: PlayoffRun;
  bracket: Bracket;
  season: SeasonId;
  myTeam: string;
  onPlayIn: (key: keyof PlayIn, winner: string) => void;
  onOpenSeries: (s: Series) => void;
  onOpenSeasons?: () => void;
}) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  const me = text.name(myTeam);
  const { stage, series } = run;
  const rival = text.name(run.rival);
  const ended = stage === 'out' || stage === 'champion' || stage === 'missed';
  const [when, head] =
    stage === 'unknown'
      ? [t('Playoffs'), t('Your rival comes from your standings')]
      : stage === 'missed'
        ? [t('Playoffs'), t('{me} miss the playoffs', { me })]
        : stage === 'playIn'
          ? ['Play-in', t('{me} play for their place against {them}', { me, them: text.name(run.playIn!.a === myTeam ? run.playIn!.b : run.playIn!.a) })]
          : stage === 'waiting'
            ? [series ? text.title(series) : 'Play-in', series && series.round > 1 ? t('{me} go through and wait for a rival', { me }) : t('{me} wait for their rival', { me })]
            : stage === 'champion'
              ? [t('Finals'), t('{me}, NBA champions!', { me })]
              : [series ? text.title(series) : 'Play-in', series ? t('{me} fall {l}-{w} to {them}', { me, them: rival, w: run.score[0], l: run.score[1] }) : t('{me} are out in the play-in', { me })];
  return (
    <section className="mt-2.5 overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-label={t('Playoffs')}>
      <div className="px-3.5 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-condensed text-[16px] font-semibold text-slate-500">{when}</span>
          <button type="button" onClick={openBracket} className="inline-flex min-h-10 shrink-0 cursor-pointer items-center text-[13.5px] font-medium text-slate-500 hover:text-slate-900">
            {t('Bracket')}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <h3 className="text-balance pb-2.5 font-condensed text-[27px] font-bold leading-[1.08] text-slate-900">
          {stage === 'champion' && '🏆 '}
          {head}
        </h3>
      </div>
      {series && run.rival && (
        <div className="border-t border-slate-100">
          <SeriesStrip run={run} season={season} onOpen={() => onOpenSeries(series)} />
        </div>
      )}
      <div className="px-3 pb-3">
        {stage === 'unknown' && (
          <>
            <p className="mb-2.5 text-[13px] leading-snug text-slate-600">{t('Complete your standings with the final W-L (a photo is enough) and your first-round series shows up here.')}</p>
            <button type="button" onClick={openBracket} className={PRIMARY}>
              {t('Complete the standings')}
            </button>
          </>
        )}
        {stage === 'playIn' && <PlayInRow g={run.playIn!} season={season} onPick={onPlayIn} />}
        {stage === 'waiting' && (
          <>
            {run.playInFeeders.map((g) => (
              <PlayInRow key={g.key} g={g} season={season} onPick={onPlayIn} />
            ))}
            <p className="mt-1 text-[13px] leading-snug text-slate-600">{t('When you note who goes through, your next game shows up here.')}</p>
          </>
        )}
        {ended && (
          <div className="space-y-2">
            {!bracket.final.winner && (
              <button type="button" onClick={openBracket} className={PRIMARY}>
                {t('Complete the bracket up to the champion')}
              </button>
            )}
            {onOpenSeasons && (
              <button type="button" onClick={onOpenSeasons} className={bracket.final.winner ? PRIMARY : SECONDARY}>
                {t('Close season')}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
