import { ChevronDown, ChevronRight } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import { Bracket, conferenceOf, PlayIn, PlayInGame, PlayoffRun, Series } from '../utils/playoffs';
import { openBracket } from '../utils/standings';
import { BracketPanel, Crest, useSeriesText } from './Playoffs';

/** Pieces of the Agenda during the playoffs: your way through the rounds, your series and the others. */

const HEAD = 'font-condensed text-[15px] font-bold leading-tight text-slate-900';
const PRIMARY = 'w-full min-h-11 rounded-lg bg-brand-navy px-3 text-[13.5px] font-bold text-[#fff] cursor-pointer';
const SECONDARY = 'w-full min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-[13.5px] font-semibold text-slate-900 cursor-pointer hover:border-slate-400';

/** Your rounds on a line, on the dark card with the day: the score of each series and its rival. */
export function PlayoffPath({ run, season }: { run: PlayoffRun; season: SeasonId }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const labels = ['First round', 'Semifinal', run.conf === 'E' ? 'East Final' : 'West Final', 'Finals'];
  const at = run.series!.round - 1;
  const steps = labels.map((label, i) => {
    const s = run.path[i];
    const mine = s && (i === at ? run.score : s.winner === s.a ? [s.x, s.y] : [s.y, s.x]);
    const lost = i === at && run.stage === 'out';
    const rival = s && s.a && s.b ? (i === at ? run.rival : s.winner === s.a ? s.b : s.a) : undefined;
    return {
      label,
      lost,
      now: i === at && !lost,
      reached: i <= at,
      score: mine && rival ? `${mine[0]}-${mine[1]}` : run.stage === 'out' ? '–' : '?',
      rival: rival ? (getLook(rival, season)?.name ?? rival) : i === at ? t('To be decided') : '',
    };
  });
  return (
    <div className="relative mt-4">
      <div className="absolute left-[12.5%] right-[12.5%] top-[13px] h-[3px] rounded bg-[#fff]/20" aria-hidden="true" />
      <div className="absolute left-[12.5%] top-[13px] h-[3px] rounded bg-brand-orange" style={{ width: `${at * 25}%` }} aria-hidden="true" />
      <ol className="relative grid grid-cols-4">
        {steps.map((s) => (
          <li key={s.label} aria-current={s.now ? 'step' : undefined} className="min-w-0 text-center">
            <span
              className={`mx-auto flex h-[29px] w-max min-w-11 items-center justify-center rounded-full border-2 px-2 font-condensed text-[16px] font-bold leading-none tabular-nums ${
                s.lost
                  ? 'border-[#64748b] bg-[#475569] text-[#fff]'
                  : s.reached
                    ? 'border-brand-orange bg-brand-orange text-[#fff]'
                    : 'border-[#4b5563] bg-[#1f2937] text-[#94a3b8]'
              } ${s.now ? 'shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand-orange)_35%,transparent)]' : ''}`}
            >
              {s.score}
            </span>
            <span className={`mt-1.5 block truncate text-[11.5px] font-semibold leading-tight ${s.reached ? 'text-[#fff]' : 'text-[#94a3b8]'}`}>{t(s.label)}</span>
            <span className="block truncate text-[11px] leading-tight text-[#94a3b8]">{s.rival || '\u00a0'}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Your series game by game: what is played, today's and the ones to come. The whole strip opens the
 * series (`onOpen`), or each game with a day opens its preview (`onPick`).
 */
export function SeriesStrip({ run, season, nextLabel, onOpen, onPick, selected, action }: {
  run: PlayoffRun;
  season: SeasonId;
  nextLabel?: string;
  onOpen?: () => void;
  onPick?: (day: string) => void;
  /** Day of the game shown, with `onPick`. */
  selected?: string | null;
  /** Button at the end of the title line. */
  action?: ReactNode;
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
      <b className="block whitespace-nowrap font-condensed text-[13px] font-bold tabular-nums text-slate-900 min-[360px]:text-[15.5px]">{c.text}</b>
      <span className="block text-[11px] text-slate-500">{c.where || '\u00a0'}</span>
    </>
  );
  return (
    <div className="px-3 pb-2.5 pt-2.5">
      <div className={`mb-1.5 flex justify-between gap-2 ${action ? 'items-center' : 'items-baseline'}`}>
        <h4 className={`${HEAD} ${action ? 'min-w-0 truncate' : ''}`}>{title}</h4>
        <span className={`text-[12px] text-slate-500 ${action ? 'flex-1 whitespace-nowrap max-[359px]:hidden' : ''}`}>{t('Best of {n}', { n: s.need * 2 - 1 })}</span>
        {action}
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

function SeriesRow({ s, season, onOpen }: { s: Series; season: SeasonId; onOpen: (s: Series) => void }) {
  const text = useSeriesText(season);
  const side = (id: string, right?: boolean) => (
    <span className={`flex min-w-0 items-center gap-1.5 ${right ? 'flex-row-reverse' : ''} ${s.winner && s.winner !== id ? 'text-slate-400' : 'text-slate-900'}`}>
      <Crest id={id} season={season} size={26} dim={Boolean(s.winner && s.winner !== id)} />
      <span className="truncate text-[13px] font-medium min-[360px]:text-[14px]">{text.name(id)}</span>
    </span>
  );
  return (
    <li className="border-t border-slate-100 first:border-t-0 dark:border-slate-200">
      <button
        type="button"
        onClick={() => onOpen(s)}
        aria-label={`${text.title(s)}: ${text.line(s)}`}
        className="grid min-h-11 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2"
      >
        {side(s.a!)}
        <b className="font-condensed text-[19px] tabular-nums text-slate-900">
          {s.x}-{s.y}
        </b>
        {side(s.b!, true)}
      </button>
    </li>
  );
}

const Card = ({ children, label }: { children: ReactNode; label?: string }) => (
  <section className="mt-2.5 rounded-2xl border border-slate-200 bg-white px-3 py-2.5" aria-label={label}>
    {children}
  </section>
);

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
  const groups = [
    { label: run.stage === 'waiting' ? 'Your next rival comes out of here: note who goes through' : 'Your next rival comes out of here', list: next },
    ...(['E', 'W'] as const).map((c) => ({ label: `In the ${conferenceOf(c)}`, list: rest(c) })),
    { label: 'Finals', list: round === 4 && !playing && bracket.final.a && bracket.final.b && run.stage === 'out' && run.series?.round !== 4 ? [bracket.final] : [] },
  ].filter((g) => g.list.length);
  return (
    <Card label={t('Other series')}>
      {groups.map((g, i) => (
        <div key={g.label} className={i ? 'mt-2.5' : ''}>
          <h4 className={HEAD}>{t(g.label)}</h4>
          <ul>
            {g.list.map((s) => (
              <SeriesRow key={s.key} s={s} season={season} onOpen={onOpen} />
            ))}
          </ul>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setWhole(!whole)}
        aria-expanded={whole}
        className={`flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 text-left ${groups.length ? 'mt-1.5 border-t border-slate-100 pt-1 dark:border-slate-200' : '-my-1'}`}
      >
        <span className={HEAD}>{t('Whole bracket')}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${whole ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {whole && <BracketPanel bare bracket={bracket} season={season} myTeam={myTeam} onOpen={onOpen} />}
    </Card>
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
