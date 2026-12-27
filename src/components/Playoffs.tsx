import { ChevronDown, ChevronRight, ListOrdered, Minus, Plus, X } from 'lucide-react';
import { CSSProperties, ReactNode, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import '../teamCrest.css';
import { SeasonId } from '../types/nba';
import { playoffsStart, postseasonEnd } from '../utils/agenda';
import { useGameDaySaved } from '../utils/gameDay';
import {
  allSeries,
  Bracket,
  buildBracket,
  conferenceRows,
  Conf,
  conferenceOf,
  CONFS,
  finalSeeds,
  hasPlayIn,
  homeCourt,
  homePattern,
  myBracket,
  mySeeds,
  nextGameDay,
  NotedGame,
  playedScore,
  PlayIn,
  playInGames,
  playoffGames,
  seedOrder,
  seedsBehind,
  standingsSeeds,
  strayScores,
  Series,
  seriesOfTeam,
  usePlayoffs,
  useRealBracket,
  winsNeeded,
  withSeriesScore,
} from '../utils/playoffs';
import { WL } from '../utils/standings';
import { PlayoffResults, SeriesGames } from './PlayoffGames';
import type { SeasonTeam } from './StandingsView';

const ACCENT = 'var(--color-brand-orange)';

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

interface CrestProps {
  id?: string;
  season: SeasonId;
  size: number;
  real?: boolean;
  dim?: boolean;
  mine?: boolean;
}

/** Team badge at any size; a dashed box while the team is not known. */
export function Crest({ id, season, size, real, dim, mine }: CrestProps) {
  const { getLook } = useTeamLook();
  const look = id ? getLook(id, season, real) : null;
  const box = { width: size, height: size };
  if (!look)
    return (
      <span
        style={box}
        className="inline-flex shrink-0 items-center justify-center rounded-[5px] border-[1.5px] border-dashed border-slate-300 bg-slate-100 text-xs text-slate-400"
      >
        ?
      </span>
    );
  const dimmed = dim ? 'opacity-45 grayscale-[.6]' : '';
  // Without a frame there is nothing to outline: in light your team is told by its coloured line.
  if (look.logo)
    return (
      <span className={`crest-logo crest-fit ${mine ? 'crest-mine' : ''} ${dimmed}`} style={{ '--crest': `${size}px`, '--crest-line': look.secondary } as CSSProperties}>
        <img src={look.logo} alt="" draggable={false} />
      </span>
    );
  return (
    <span
      style={{
        ...box,
        fontSize: Math.round(size * 0.35),
        backgroundColor: look.primary,
        boxShadow: `inset 0 -2px 0 ${look.secondary}`,
        ...(mine ? { outline: `2.5px solid ${ACCENT}`, outlineOffset: 1.5 } : {}),
      }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[5px] font-mono font-semibold leading-none tracking-tight text-[#fff] select-none ${dimmed}`}
    >
      {look.abbr}
    </span>
  );
}

export function useSeriesText(season: SeasonId, real?: boolean) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const name = (id?: string) => (id ? (getLook(id, season, real)?.name ?? id) : t('To be decided'));
  const title = (s: Series) =>
    s.round === 4
      ? t('Finals')
      : t(
          s.round === 1
            ? s.conf === 'E'
              ? 'First round · East'
              : 'First round · West'
            : s.round === 2
              ? s.conf === 'E'
                ? 'East semifinal'
                : 'West semifinal'
              : s.conf === 'E'
                ? 'East final'
                : 'West final',
        );
  /** "Thunder 2-1 Spurs", with the team given (or the one ahead) first. */
  const line = (s: Series, first?: string) => {
    const flip = first ? first === s.b : s.y > s.x;
    return flip ? `${name(s.b)} ${s.y}-${s.x} ${name(s.a)}` : `${name(s.a)} ${s.x}-${s.y} ${name(s.b)}`;
  };
  return { name, title, line };
}

/* ------------------------------------------------------------------ */
/* The bracket, drawn                                                   */
/* ------------------------------------------------------------------ */

interface DrawProps {
  bracket: Bracket;
  season: SeasonId;
  width: number;
  myTeam: string | null;
  real?: boolean;
  onOpen: (s: Series) => void;
}

const isIn = (s: Series, team: string | null) => Boolean(team && (s.a === team || s.b === team));
const lost = (s: Series, id?: string) => Boolean(s.winner && s.winner !== id);

/** Line of the bracket: grey, darker once the series is decided, in your color along your way. */
const stroke = (mine: boolean, done: boolean) =>
  mine ? { stroke: ACCENT, strokeWidth: 3 } : { stroke: done ? 'var(--color-slate-500)' : 'var(--color-slate-300)', strokeWidth: 1.5 };

/** Phones: West at the top going down, East at the bottom going up, the Finals in the middle. */
function VerticalBracket({ bracket, season, width: W, myTeam, real, onOpen }: DrawProps) {
  const { t } = usePrefs();
  const text = useSeriesText(season, real);
  const col = W / 8;
  const size = Math.min(34, Math.floor(col) - 7);
  const row = 62;
  const middle = 26;
  const half = 20 + row * 3 + size;
  const lines: ReactNode[] = [];
  const nodes: ReactNode[] = [];
  const final = bracket.final;

  const draw = (c: Conf) => {
    const top = c === 'W';
    const y0 = top ? 20 : half + middle + row * 3;
    const yOf = (r: number) => y0 + (top ? 1 : -1) * r * row;
    bracket.rounds[c].forEach((list, r) => {
      const n = 8 >> r;
      const y = yOf(r);
      const from = top ? y + size : y;
      const to = top ? yOf(r + 1) : yOf(r + 1) + size;
      const mid = (from + to) / 2;
      list.forEach((s, i) => {
        const cx = ((i + 0.5) * W) / (n / 2);
        ([s.a, s.b] as const).forEach((id, k) => {
          const x = ((i * 2 + k + 0.5) * W) / n;
          const mine = Boolean(id && id === myTeam);
          lines.push(<path key={`${s.key}${k}`} d={`M${x} ${from}V${mid}H${cx}`} fill="none" {...stroke(mine, Boolean(id && s.winner === id))} />);
          nodes.push(
            <span key={`${s.key}${k}`} className="absolute" style={{ left: x - size / 2, top: y }}>
              <Crest id={id} season={season} size={size} real={real} dim={lost(s, id)} mine={mine} />
            </span>,
          );
          if (r === 0)
            nodes.push(
              <span
                key={`${s.key}${k}n`}
                className="absolute w-6 text-center text-[11px] leading-none text-slate-500 tabular-nums"
                style={{ left: x - 12, top: top ? y - 16 : y + size + 6 }}
              >
                {[1, 8, 4, 5, 3, 6, 2, 7][i * 2 + k]}
              </span>,
            );
        });
        lines.push(<path key={`${s.key}w`} d={`M${cx} ${mid}V${to}`} fill="none" {...stroke(Boolean(s.winner && s.winner === myTeam), Boolean(s.winner))} />);
        nodes.push(<Pill key={`${s.key}p`} s={s} x={cx} y={mid} mine={isIn(s, myTeam)} />);
        if (s.a && s.b) {
          const span = W / n + size + 6;
          nodes.push(
            <SeriesButton
              key={`${s.key}b`}
              label={`${text.title(s)}: ${text.line(s)}`}
              onClick={() => onOpen(s)}
              style={{ left: cx - span / 2, top: top ? y - 3 : mid - 11, width: span, height: mid - from > 0 ? size + mid - from + 14 : size + from - mid + 14 }}
            />,
          );
        }
      });
    });
    // The conference champion.
    const id = top ? final.a : final.b;
    nodes.push(
      <span key={`${c}champion`} className="absolute" style={{ left: W / 2 - size / 2, top: yOf(3) }}>
        <Crest id={id} season={season} size={size} real={real} dim={lost(final, id)} mine={Boolean(id && id === myTeam)} />
      </span>,
    );
  };
  // Your team's lines go on top of the others.
  draw('W');
  draw('E');
  const cy = half + middle / 2;
  return (
    <div className="relative" style={{ width: W, height: half * 2 + middle }}>
      <svg width={W} height={half * 2 + middle} className="absolute inset-0" aria-hidden="true">
        {lines}
      </svg>
      {nodes}
      <Pill s={final} x={W / 2} y={cy} mine={isIn(final, myTeam)} />
      {final.a && final.b && (
        <SeriesButton
          label={`${t('Finals')}: ${text.line(final)}`}
          onClick={() => onOpen(final)}
          style={{ left: W / 2 - 26, top: cy - 13 - size, width: 52, height: size * 2 + 26 }}
        />
      )}
      <span className="absolute left-0 text-[13px] font-bold text-slate-900" style={{ top: cy - 32 }}>
        {t('West')} <span className="font-normal text-slate-500">↑</span>
      </span>
      <span className="absolute left-0 text-[13px] font-bold text-slate-900" style={{ top: cy + 12 }}>
        {t('East')} <span className="font-normal text-slate-500">↓</span>
      </span>
      <span className="absolute right-0 max-w-[36%] text-right text-[13px] leading-tight" style={{ top: cy - 16 }}>
        <b className="text-slate-900">🏆 {t('Finals')}</b>
        {final.winner && <span className="block text-[12px] text-slate-600">{text.name(final.winner)}</span>}
      </span>
    </div>
  );
}

function Pill({ s, x, y, mine }: { s: Series; x: number; y: number; mine: boolean }) {
  if (!s.a || !s.b || s.x + s.y === 0) return null;
  const live = !s.winner;
  return (
    <span
      className={`absolute h-5 w-[38px] rounded-full border text-center text-[12px] font-bold leading-[18px] tabular-nums ${
        !live
          ? 'border-slate-300 bg-white text-slate-600'
          : mine
            ? 'border-brand-orange bg-brand-orange text-[#fff]'
            : 'border-slate-900 bg-slate-900 text-white'
      }`}
      style={{ left: x - 19, top: y - 10 }}
    >
      {s.x}-{s.y}
    </span>
  );
}

function SeriesButton({ label, onClick, style }: { label: string; onClick: () => void; style: React.CSSProperties }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      style={style}
      className="absolute cursor-pointer rounded-lg hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-brand-orange"
    />
  );
}

/** Tablet and PC: West on the left, East on the right, the Finals in the middle. */
function WideBracket({ bracket, season, width: W, myTeam, real, onOpen }: DrawProps) {
  const { t } = usePrefs();
  const text = useSeriesText(season, real);
  const { getLook } = useTeamLook();
  const cw = W / 7;
  const bw = cw - 14;
  const top = 30;
  const H = 470;
  const short = bw < 112;
  const yOf = (r: number, i: number) => top + ((i + 0.5) * (H - top)) / (4 >> Math.min(r, 2));
  const lines: ReactNode[] = [];
  const boxes: ReactNode[] = [];

  const box = (s: Series, column: number, y: number) => {
    const rowOf = (id: string | undefined, wins: number) => (
      <span className={`flex h-[33px] items-center gap-1.5 px-1.5 text-[12.5px] ${lost(s, id) ? 'text-slate-400' : 'text-slate-900'} ${id && id === myTeam ? 'font-bold' : 'font-medium'}`}>
        <Crest id={id} season={season} size={24} real={real} dim={lost(s, id)} />
        <span className="min-w-0 flex-1 truncate text-left">{id ? (short || (bw < 145 && text.name(id).length > 10) ? getLook(id, season, real)?.abbr : text.name(id)) : '–'}</span>
        <b className="text-[15px] tabular-nums">{s.a && s.b ? wins : ''}</b>
      </span>
    );
    boxes.push(
      <button
        key={s.key}
        type="button"
        disabled={!s.a || !s.b}
        onClick={() => onOpen(s)}
        aria-label={s.a && s.b ? `${text.title(s)}: ${text.line(s)}` : text.title(s)}
        style={{ left: column * cw + 7, top: y - 34, width: bw }}
        className={`absolute h-[68px] overflow-hidden rounded-[10px] border bg-white ${
          isIn(s, myTeam) ? 'border-brand-orange ring-1 ring-brand-orange' : 'border-slate-200'
        } ${s.a && s.b ? 'cursor-pointer hover:border-slate-400' : ''}`}
      >
        {rowOf(s.a, s.x)}
        {rowOf(s.b, s.y)}
      </button>,
    );
  };
  for (const c of CONFS) {
    const left = c === 'W';
    bracket.rounds[c].forEach((list, r) =>
      list.forEach((s, i) => {
        const column = left ? r : 6 - r;
        const y = yOf(r, i);
        box(s, column, y);
        const y2 = r < 2 ? yOf(r + 1, i >> 1) : y;
        const x1 = left ? column * cw + 7 + bw : column * cw + 7;
        const x2 = left ? x1 + 14 : x1 - 14;
        const mine = s.winner ? s.winner === myTeam : isIn(s, myTeam);
        lines.push(<path key={s.key} d={`M${x1} ${y}H${(x1 + x2) / 2}V${y2}H${x2}`} fill="none" {...stroke(mine, Boolean(s.winner))} />);
      }),
    );
  }
  const middle = yOf(2, 0);
  box(bracket.final, 3, middle);
  const heads = ['First round', 'Semifinals', 'West final', 'Finals', 'East final', 'Semifinals', 'First round'];
  return (
    <div className="relative" style={{ width: W, height: H }}>
      <svg width={W} height={H} className="absolute inset-0" aria-hidden="true">
        {lines}
      </svg>
      {heads.map((h, i) => (
        <span key={i} className="absolute top-0 truncate text-center text-[12px] font-semibold text-slate-500" style={{ left: i * cw, width: cw }}>
          {t(h)}
        </span>
      ))}
      <span className="absolute text-center" style={{ left: 3 * cw, width: cw, top: middle - 88 }}>
        <span className="block text-[28px] leading-none">🏆</span>
        {bracket.final.winner && <b className="block truncate pt-1 text-[13px] text-slate-900">{text.name(bracket.final.winner)}</b>}
      </span>
      {boxes}
    </div>
  );
}

/** `bare`: without its own frame, inside another card. */
export function BracketPanel({ bare, ...props }: Omit<DrawProps, 'width'> & { bare?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const o = new ResizeObserver(update);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return (
    <section className={bare ? 'pb-1 pt-1.5' : 'rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-4'}>
      <div ref={ref} className="overflow-hidden">
        {width > 0 && (width < 600 ? <VerticalBracket {...props} width={Math.min(width, 460)} /> : <WideBracket {...props} width={width} />)}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The view                                                             */
/* ------------------------------------------------------------------ */

interface ViewProps {
  season: SeasonId;
  teams: SeasonTeam[];
  /** W-L of your save. */
  rows?: Record<string, WL>;
  /** Real W-L so far, for a season whose playoffs have not been played. */
  realRows?: Record<string, WL>;
  /** Day your save is on. */
  agendaDay: string | null;
}

/** The real bracket of the season; while it is being played, the one the standings would give today. */
export function RealPlayoffs({ season, teams, realRows }: ViewProps) {
  const { t } = usePrefs();
  const { teamId: myTeam } = useMyTeam();
  const real = useRealBracket(season);
  const [open, setOpen] = useState<string | null>(null);
  const today = useMemo(() => {
    if (!realRows) return null;
    const n = hasPlayIn(season) ? 6 : 8;
    const seeds = (c: Conf) => seedOrder(conferenceRows(teams, realRows, c), season).slice(0, n);
    return buildBracket({ W: seeds('W'), E: seeds('E') }, season, () => undefined);
  }, [realRows, season, teams]);
  const bracket = real ?? today;
  if (!bracket) return <p className="px-1 text-[13px] text-slate-500">{t('The real playoffs of this season are not available.')}</p>;
  const shown = open ? allSeries(bracket).find((s) => s.key === open) : undefined;
  return (
    <>
      <BracketPanel bracket={bracket} season={season} myTeam={myTeam} real onOpen={(s) => setOpen(s.key)} />
      <p className="mt-2 px-1 text-[12.5px] leading-snug text-slate-500">
        {!real && `${t('If the real season ended today.')} `}
        <FormatText season={season} />
        {real && ` ${t('Source: Wikipedia (CC BY-SA 4.0)')}`}
      </p>
      {shown && (
        <Sheet title={<SeriesTitle s={shown} season={season} real />} onClose={() => setOpen(null)}>
          <Scoreboard s={shown} bracket={bracket} season={season} real />
        </Sheet>
      )}
    </>
  );
}

function FormatText({ season }: { season: SeasonId }) {
  const { t } = usePrefs();
  return (
    <>
      {t(winsNeeded(season, 1) === 3 ? 'First round best of 5, the rest best of 7.' : 'All the series are best of 7.')}
      {hasPlayIn(season) && ` ${t('The 7th and 8th seeds come from the play-in.')}`}
    </>
  );
}

const SeriesTitle = ({ s, season, real }: { s: Series; season: SeasonId; real?: boolean }) => <>{useSeriesText(season, real).title(s)}</>;

/** Your save's bracket: seeds from its standings, your series from Game Day, the others by score. */
export function MyPlayoffs({ season, teams, rows, agendaDay }: ViewProps) {
  const { t, lang } = usePrefs();
  const { teamId: myTeam } = useMyTeam();
  const { saved, save, clear } = usePlayoffs(ERA.id, season);
  const { games } = useGameDaySaved(ERA.id, myTeam ?? '').saved;
  const real = useRealBracket(season);
  const text = useSeriesText(season);
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const count = hasPlayIn(season) ? 10 : 8;

  const seeds = useMemo(() => mySeeds({ season, teams, rows, saved }), [season, teams, rows, saved]);
  const bracket = useMemo(() => myBracket({ season, teams, rows, saved, games, myTeam }), [season, teams, rows, saved, games, myTeam]);
  const mine = seriesOfTeam(bracket, myTeam);
  const known = seeds.W.some(Boolean) || seeds.E.some(Boolean);
  const incomplete = CONFS.some((c) => Array.from({ length: count }, (_, i) => seeds[c][i]).some((id) => !id));
  const shown = open ? allSeries(bracket).find((s) => s.key === open && s.a && s.b) : undefined;
  const started = Boolean(saved.series || saved.playIn || saved.games?.length);
  // Noting a result keeps the seeds, but the bracket goes on following the standings unless you corrected them.
  const noted = { seeds, auto: saved.seeds ? saved.auto : true };
  const now = useMemo(() => standingsSeeds({ season, teams, rows, saved }), [season, teams, rows, saved]);
  const correct = (s: Record<Conf, string[]>) => save({ seeds: s, auto: false, seen: now });
  // The standings changed after the seeds were set.
  const behind = seedsBehind({ season, teams, rows, saved });
  const following = { ...saved, seeds: now, auto: true, seen: undefined };
  const wouldStray = behind.length ? strayScores(myBracket({ season, teams, rows, saved: following, games, myTeam }), saved).length : 0;
  const stray = strayScores(bracket, saved);
  const moved = behind.flatMap((c) => now[c].flatMap((id, i) => (id && seeds[c][i] !== id ? [`${text.name(id)} ${i + 1}.${lang === 'es' ? 'º' : ''}`] : [])));

  // Series won by the same team, in the same round, as in real life.
  const done = allSeries(bracket).filter((s) => s.winner);
  const same = real ? done.filter((s) => allSeries(real).some((r) => r.round === s.round && r.winner === s.winner)).length : 0;

  if (!known)
    return (
      <>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-[13.5px] leading-snug text-slate-700">
          <p className="mb-1.5 font-semibold text-slate-900">{t('The bracket comes from your standings')}</p>
          <p>{t('Read a photo of the bracket or of your standings, or type each conference by seed yourself.')}</p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-3 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-800 hover:border-slate-400"
          >
            <ListOrdered className="h-4 w-4" />
            {t('Type the seeds')}
          </button>
        </div>
        {editing && <SeedsSheet season={season} teams={teams} seeds={seeds} count={count} onSave={correct} onClose={() => setEditing(false)} />}
      </>
    );

  return (
    <>
      {behind.length > 0 && (
        <div role="status" className="mb-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-[13px] leading-snug text-slate-800 dark:bg-amber-500/10">
          <p className="font-bold text-slate-900">{t('Your standings have changed and the bracket has not')}</p>
          <p className="mt-0.5">{t('In your standings now: {teams}.', { teams: moved.join(', ') })}</p>
          {wouldStray > stray.length && (
            <p className="mt-0.5">
              {wouldStray - stray.length === 1
                ? t('1 score you typed is of a pairing that changes and will stop counting.')
                : t('{n} scores you typed are of pairings that change and will stop counting.', { n: wouldStray - stray.length })}
            </p>
          )}
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => save({ seeds: now, auto: true, seen: undefined })} className="h-10 flex-1 cursor-pointer rounded-[10px] bg-brand-orange px-3 text-[13px] font-bold text-[#fff]">
              {t('Update the bracket')}
            </button>
            <button type="button" onClick={() => save({ seen: now })} className="h-10 cursor-pointer rounded-[10px] border border-slate-300 bg-white px-3 text-[13px] font-semibold text-slate-800">
              {t('Leave it')}
            </button>
          </div>
        </div>
      )}
      <BracketPanel bracket={bracket} season={season} myTeam={myTeam} onOpen={(s) => setOpen(s.key)} />

      {mine && (
        <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3 py-2.5">
          <Crest id={myTeam!} season={season} size={32} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14.5px] font-bold text-slate-900">{mine.a && mine.b ? text.line(mine, myTeam!) : text.name(myTeam!)}</div>
            <div className="text-[12.5px] text-slate-500">
              {text.title(mine)}
              {mine.winner && ` · ${mine.winner !== myTeam ? t('Eliminated') : mine.round === 4 ? `🏆 ${t('Champions')}` : t('Through to the next round')}`}
              {!mine.winner && !(mine.a && mine.b) && ` · ${t('Waiting for a rival')}`}
            </div>
          </div>
          {mine.a && mine.b && (
            <button
              type="button"
              onClick={() => setOpen(mine.key)}
              className={`h-10 shrink-0 cursor-pointer rounded-[10px] px-3.5 text-[13px] font-bold ${
                mine.winner ? 'border border-slate-200 text-slate-800' : 'bg-brand-orange text-[#fff]'
              }`}
            >
              {mine.winner ? t('View') : t('Note result')}
            </button>
          )}
        </div>
      )}

      {hasPlayIn(season) && <PlayInCard key={season} season={season} seeds={seeds} playIn={saved.playIn} myTeam={myTeam} onPick={(p) => save({ ...noted, playIn: p })} />}

      <PlayoffResults bracket={bracket} season={season} saved={saved} games={games} myTeam={myTeam} onOpen={(s) => setOpen(s.key)} />

      <p className="mt-2.5 px-1 text-[12.5px] leading-snug text-slate-500">
        {(!saved.seeds || saved.auto) && `${t('The bracket follows your standings, also if you correct them later.')} `}
        {stray.length > 0 &&
          `${t('Not counted, because those teams no longer meet: {list}.', { list: stray.map((v) => `${text.name(v.a)} ${v.x}-${v.y} ${text.name(v.b)}`).join(', ') })} `}
        {incomplete && `${t('Some teams are missing: complete your standings or correct the seeds.')} `}
        <FormatText season={season} /> {t('Tap a series to note it, or read a photo of the whole bracket.')}
      </p>
      {real && done.length > 0 && (
        <p className="mt-1.5 px-1 text-[12.5px] leading-snug text-slate-700">
          {t('Like real life: {n} of {total} series won by the same team in the same round.', { n: same, total: done.length })}
        </p>
      )}
      <div className="mt-1 flex flex-wrap gap-x-4 px-1 text-[12.5px]">
        <button type="button" onClick={() => setEditing(true)} className="min-h-10 cursor-pointer font-semibold text-slate-700 underline">
          {t('Correct the seeds')}
        </button>
      </div>

      {shown && (
        <SeriesSheet
          key={shown.key}
          s={shown}
          bracket={bracket}
          season={season}
          myTeam={myTeam}
          rows={rows}
          agendaDay={agendaDay}
          typed={Boolean(saved.series?.[shown.key])}
          onScore={(x, y) => save(withSeriesScore(saved, seeds, shown, x, y))}
          games={saved.games ?? []}
          onGames={(all) => save({ ...noted, games: all })}
          onClose={() => setOpen(null)}
        />
      )}
      {editing && (
        <SeedsSheet
          season={season}
          teams={teams}
          seeds={seeds}
          count={count}
          onSave={correct}
          onReset={saved.seeds || started ? clear : undefined}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Play-in                                                              */
/* ------------------------------------------------------------------ */

/** The play-in games; once every place is won, folded to who got in until you tap it. */
function PlayInCard({
  season,
  seeds,
  playIn,
  myTeam,
  onPick,
}: {
  season: SeasonId;
  seeds: Record<Conf, string[]>;
  playIn?: Partial<Record<Conf, PlayIn>>;
  myTeam: string | null;
  onPick: (p: Partial<Record<Conf, PlayIn>>) => void;
}) {
  const { t, lang } = usePrefs();
  const text = useSeriesText(season);
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const through = { W: finalSeeds(seeds.W, playIn?.W, season).slice(6), E: finalSeeds(seeds.E, playIn?.E, season).slice(6) };
  const done = CONFS.every((c) => through[c].every(Boolean));
  const shown = open || !done;
  const labels = { high: '7–8', low: '9–10', last: t('For the 8th') };
  return (
    <section className="mt-2.5 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 sm:px-4">
      <h2 className="text-[14.5px] font-bold text-slate-900">
        {done ? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls={bodyId}
            className="-my-1.5 flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left"
          >
            {t('Play-in')}
            <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        ) : (
          t('Play-in')
        )}
      </h2>
      {!shown && (
        <ul className="grid gap-x-8 gap-y-1 text-[13px] sm:grid-cols-2">
          {CONFS.map((c) => (
            <li key={c} className="flex min-w-0 items-center gap-2">
              <span className="w-[46px] shrink-0 font-condensed text-[12px] font-bold uppercase tracking-wider text-slate-500">{t(conferenceOf(c))}</span>
              {through[c].map((id, i) => (
                <span key={id} className="flex min-w-0 flex-1 items-center gap-1.5 text-slate-700">
                  <Crest id={id} season={season} size={22} />
                  <span className={`truncate ${id === myTeam ? 'font-extrabold' : 'font-semibold'}`}>
                    {i + 7}.{lang === 'es' && 'º'} {text.name(id)}
                  </span>
                </span>
              ))}
            </li>
          ))}
        </ul>
      )}
      <div id={bodyId} hidden={!shown}>
        <p className="text-[12.5px] text-slate-500">{t('Tap the winner of each game.')}</p>
        <div className="mt-1 grid gap-x-8 sm:grid-cols-2">
          {CONFS.map((c) => (
            <div key={c}>
              <h3 className="pt-2 font-condensed text-[12px] font-bold uppercase tracking-wider text-slate-500">{t(conferenceOf(c))}</h3>
              {playInGames(seeds[c], playIn?.[c]).map((g) => (
                <div key={g.key} className="flex items-center gap-2 py-1">
                  <span className="w-[54px] shrink-0 text-[12.5px] text-slate-600">{labels[g.key]}</span>
                  {[g.a, g.b].map((id, k) => {
                    const won = Boolean(id && g.winner === id);
                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={!g.a || !g.b}
                        aria-pressed={won}
                        aria-label={text.name(id)}
                        onClick={() => {
                          // Noting the last winner does not fold it under your finger: you may want to correct it.
                          setOpen(true);
                          onPick({ ...playIn, [c]: { ...playIn?.[c], [g.key]: won ? undefined : id } });
                        }}
                        className={`flex h-10 min-w-0 flex-1 items-center gap-1.5 rounded-lg border px-1.5 text-[13px] font-semibold ${
                          won ? 'border-emerald-600 bg-emerald-50 text-slate-900' : 'border-slate-200 text-slate-700'
                        } ${g.a && g.b ? 'cursor-pointer' : 'opacity-60'}`}
                      >
                        <Crest id={id} season={season} size={26} dim={Boolean(g.winner && !won)} />
                        <span className={`truncate ${id && id === myTeam ? 'font-extrabold' : ''}`}>{id ? text.name(id) : '–'}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sheets                                                               */
/* ------------------------------------------------------------------ */

export function Sheet({ title, onClose, children, footer }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const { t } = usePrefs();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[55] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 cursor-default bg-[#050a14]/55" aria-label={t('Close')} onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:max-w-md sm:rounded-2xl">
        <div className="px-4 pt-2">
          <div className="mx-auto mb-2 h-1 w-10 rounded bg-slate-300 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold leading-snug text-slate-900">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="-mr-1 inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              aria-label={t('Close')}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className={`overflow-y-auto px-4 ${footer ? 'pb-3' : 'pb-[calc(1rem+env(safe-area-inset-bottom))]'}`}>{children}</div>
        {footer && <div className="border-t border-slate-100 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2.5 dark:border-slate-200">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Both teams with the score between them. */
function Scoreboard({ s, bracket, season, real, first }: { s: Series; bracket: Bracket; season: SeasonId; real?: boolean; first?: string }) {
  const { t } = usePrefs();
  const text = useSeriesText(season, real);
  const flip = first === s.b;
  const [l, r] = flip ? [s.b!, s.a!] : [s.a!, s.b!];
  const [x, y] = flip ? [s.y, s.x] : [s.x, s.y];
  const side = (id: string) => (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <Crest id={id} season={season} size={44} real={real} dim={lost(s, id)} />
      <b className="max-w-full truncate text-[14px] text-slate-900">{text.name(id)}</b>
      <span className="text-[12px] text-slate-500">{t('Seed {n}', { n: bracket.seedOf[id] })}</span>
    </div>
  );
  return (
    <div className="py-2">
      <div className="flex items-center">
        {side(l)}
        <span className="shrink-0 px-2 font-condensed text-[40px] font-bold leading-none tabular-nums text-slate-900">
          {x}–{y}
        </span>
        {side(r)}
      </div>
      <p className="pt-1.5 text-center text-[12.5px] text-slate-500">
        {s.winner ? t('{team} win the series', { team: text.name(s.winner) }) : t('Best of {n}', { n: s.need * 2 - 1 })}
      </p>
    </div>
  );
}

export function SeriesSheet({
  s,
  bracket,
  season,
  myTeam,
  rows,
  agendaDay,
  typed,
  noting,
  onScore,
  games: others,
  onGames,
  onDay,
  onClose,
}: {
  s: Series;
  bracket: Bracket;
  season: SeasonId;
  myTeam: string | null;
  rows?: Record<string, WL>;
  agendaDay: string | null;
  /** The score was typed, not worked out from your games. */
  typed: boolean;
  /** Opens with the next game ready to type. */
  noting?: boolean;
  onScore: (x: number, y: number) => void;
  /** Games noted between other teams, and how to change them. */
  games?: NotedGame[];
  onGames?: (all: NotedGame[]) => void;
  /** Day of a game just noted. */
  onDay?: (day: string) => void;
  onClose: () => void;
}) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  const mine = isIn(s, myTeam);
  const rival = s.a === myTeam ? s.b! : s.a!;
  const { games } = useGameDaySaved(ERA.id, mine ? myTeam! : '').saved;
  const noted = mine ? playedScore(playoffGames(games, rival, season), s.need) : [0, 0];
  const byHand = typed && s.x + s.y > noted[0] + noted[1];
  const [scoreOnly, setScoreOnly] = useState(!mine || byHand);
  return (
    <Sheet title={text.title(s)} onClose={onClose}>
      <Scoreboard s={s} bracket={bracket} season={season} first={mine ? myTeam! : undefined} />
      {scoreOnly ? (
        <>
          <ScoreEditor key={`${s.x}-${s.y}`} s={s} season={season} first={mine ? myTeam! : undefined} onSave={(x, y) => (onScore(x, y), onClose())} />
          {!mine && others && onGames && <SeriesGames s={s} bracket={bracket} season={season} rows={rows} games={others} onSave={onGames} />}
          {mine && (
            <button
              type="button"
              onClick={() => {
                if (byHand) onScore(0, 0);
                setScoreOnly(false);
              }}
              className="min-h-10 cursor-pointer text-[13px] font-semibold text-slate-700 underline"
            >
              {t(byHand ? 'Forget this score and note it game by game' : 'Note it game by game')}
            </button>
          )}
        </>
      ) : (
        <>
          <GameList s={s} bracket={bracket} season={season} myTeam={myTeam!} rival={rival} rows={rows} agendaDay={agendaDay} noting={noting} onNoted={(day) => (onScore(0, 0), onDay?.(day))} />
          <button type="button" onClick={() => setScoreOnly(true)} className="mt-1 min-h-10 cursor-pointer text-[13px] font-semibold text-slate-700 underline">
            {t('Only the score of the series')}
          </button>
        </>
      )}
    </Sheet>
  );
}

/** Score of a series without its games: one win at a time, or straight to how it ended. */
function ScoreEditor({ s, season, first, onSave }: { s: Series; season: SeasonId; first?: string; onSave: (x: number, y: number) => void }) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  const [x, setX] = useState(s.x);
  const [y, setY] = useState(s.y);
  const need = s.need;
  const teams = [
    { id: s.a!, value: x, set: setX, other: y },
    { id: s.b!, value: y, set: setY, other: x },
  ];
  if (first === s.b) teams.reverse();
  const round = 'inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 text-slate-900 cursor-pointer disabled:opacity-30 disabled:cursor-default';
  const winner = x >= need ? s.a! : y >= need ? s.b! : null;
  return (
    <div>
      {teams.map((m) => (
        <div key={m.id} className="border-t border-slate-100 py-2.5 dark:border-slate-200">
          <div className="flex items-center gap-2">
            <Crest id={m.id} season={season} size={28} />
            <b className="min-w-0 flex-1 truncate text-[14px] text-slate-900">{text.name(m.id)}</b>
            <button type="button" className={round} disabled={m.value === 0} aria-label={t('One win less for {team}', { team: text.name(m.id) })} onClick={() => m.set(m.value - 1)}>
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-7 text-center font-condensed text-[28px] font-bold tabular-nums text-slate-900">{m.value}</span>
            <button
              type="button"
              className={round}
              disabled={m.value >= need || (m.value === need - 1 && m.other >= need)}
              aria-label={t('One win more for {team}', { team: text.name(m.id) })}
              onClick={() => m.set(m.value + 1)}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="w-14 shrink-0 text-[12px] text-slate-500">{t('They win')}</span>
            {Array.from({ length: need }, (_, i) => {
              const on = m.value === need && m.other === i;
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${text.name(m.id)} ${need}-${i}`}
                  onClick={() => {
                    const other = teams.find((o) => o.id !== m.id)!;
                    m.set(need);
                    other.set(i);
                  }}
                  className={`h-10 flex-1 cursor-pointer rounded-lg border text-[14px] font-bold tabular-nums ${
                    on ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-800'
                  }`}
                >
                  {need}-{i}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onSave(x, y)} className="mt-1 h-12 w-full cursor-pointer rounded-xl bg-brand-orange px-3 text-[14.5px] font-bold text-[#fff]">
        {winner ? t('Save: {team} win the series', { team: text.name(winner) }) : t('Save')}
      </button>
    </div>
  );
}

/** Your series: each game with where it is played and its score, kept in Game Day. */
function GameList({
  s,
  bracket,
  season,
  myTeam,
  rival,
  rows,
  agendaDay,
  noting,
  onNoted,
}: {
  s: Series;
  bracket: Bracket;
  season: SeasonId;
  myTeam: string;
  rival: string;
  rows?: Record<string, WL>;
  agendaDay: string | null;
  noting?: boolean;
  /** A game was noted: the seeds are noted with it. */
  onNoted: (day: string) => void;
}) {
  const { t, lang } = usePrefs();
  const { saved, setGame } = useGameDaySaved(ERA.id, myTeam);
  const all = playoffGames(saved.games, rival, season);
  const played = all.filter(([, g]) => g.result);
  const planned = all.filter(([, g]) => !g.result);
  const host = homeCourt(s, bracket, season, rows);
  const pattern = homePattern(season, s.round);
  const [editing, setEditing] = useState<number | null>(noting && !s.winner ? played.length : null);
  const over = Boolean(s.winner);
  const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short' }).replace('.', '');
  return (
    <ol>
      {pattern.map((hostsHome, i) => {
        const entry = played[i] as (typeof played)[number] | undefined;
        if (!entry && over) return null;
        const next = i === played.length;
        // Game Day says where it was played; before that, the format of the season.
        const home = entry ? !entry[1].away : host === undefined ? undefined : hostsHome === (host === myTeam);
        const sure = i < s.need + Math.min(s.x, s.y);
        return (
          <li key={i} className="border-t border-slate-100 dark:border-slate-200">
            <div className="flex min-h-12 items-center gap-2 text-[14px]">
              <b className="shrink-0 text-slate-900">{t('Game {n}', { n: i + 1 })}</b>
              <span className="min-w-0 flex-1 truncate text-[13px] text-slate-500">
                {home === undefined ? '' : t(home ? 'Home' : 'Away')}
                {entry && ` · ${fmt(entry[0])}`}
              </span>
              {entry ? (
                <button
                  type="button"
                  onClick={() => setEditing(editing === i ? null : i)}
                  className={`min-h-10 cursor-pointer font-bold tabular-nums underline decoration-dotted underline-offset-4 ${
                    entry[1].result === 'W' ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {t(entry[1].result === 'W' ? 'W' : 'L')} {entry[1].score ? `${entry[1].score[0]}-${entry[1].score[1]}` : ''}
                </button>
              ) : next ? (
                editing !== i && (
                  <button type="button" onClick={() => setEditing(i)} className="inline-flex h-10 cursor-pointer items-center gap-0.5 rounded-[10px] bg-brand-orange pl-3.5 pr-2 text-[13px] font-bold text-[#fff]">
                    {t('Note result')}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )
              ) : (
                <span className="text-[13px] text-slate-500">{t(sure ? 'To be played' : 'If needed')}</span>
              )}
            </div>
            {editing === i && (entry || next) && (
              <GameForm
                key={entry?.[0] ?? 'new'}
                season={season}
                rival={rival}
                day={entry?.[0] ?? planned[0]?.[0] ?? nextGameDay(saved.games, season, agendaDay)}
                score={entry?.[1].score}
                home={home ?? !planned[0]?.[1].away}
                taken={(d) => Boolean(saved.games[d]) && d !== entry?.[0] && !planned.some(([p]) => p === d)}
                onDelete={entry && (() => (setGame(entry[0], null), setEditing(null)))}
                onSave={(day, atHome, score) => {
                  if (entry && entry[0] !== day) setGame(entry[0], null);
                  setGame(day, { rival, ...(atHome ? {} : { away: true }), result: score[0] > score[1] ? 'W' : 'L', score });
                  onNoted(day);
                  setEditing(null);
                }}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function GameForm({
  season,
  rival,
  day: firstDay,
  score,
  home: firstHome,
  taken,
  onSave,
  onDelete,
}: {
  season: SeasonId;
  rival: string;
  day: string;
  score?: [number, number];
  home: boolean;
  /** There is another game that day. */
  taken: (day: string) => boolean;
  onSave: (day: string, home: boolean, score: [number, number]) => void;
  onDelete?: () => void;
}) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  const [day, setDay] = useState(firstDay);
  const [home, setHome] = useState(firstHome);
  const [us, setUs] = useState(score ? String(score[0]) : '');
  const [them, setThem] = useState(score ? String(score[1]) : '');
  const from = playoffsStart(season);
  const to = postseasonEnd(season);
  const dayOk = day >= from && day <= to && !taken(day);
  const valid = us !== '' && them !== '' && us !== them && dayOk;
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 3);
  const field = 'h-11 w-full rounded-lg border border-slate-300 bg-white text-center text-[16px] font-bold tabular-nums text-slate-900 outline-none focus:border-brand-orange';
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSave(day, home, [Number(us), Number(them)]);
      }}
      className="mb-3 rounded-xl bg-slate-50 p-3"
    >
      <div className="grid grid-cols-2 gap-2">
        <label className="min-w-0 text-[12px] text-slate-600">
          {t('Your points')}
          <input autoFocus inputMode="numeric" autoComplete="off" className={field} value={us} onChange={(e) => setUs(digits(e.target.value))} />
        </label>
        <label className="min-w-0 text-[12px] text-slate-600">
          <span className="block truncate">{text.name(rival)}</span>
          <input inputMode="numeric" autoComplete="off" className={field} value={them} onChange={(e) => setThem(digits(e.target.value))} />
        </label>
        <label className="min-w-0 text-[12px] text-slate-600">
          {t('Day')}
          <input type="date" min={from} max={to} value={day} onChange={(e) => setDay(e.target.value)} className={`${field} px-1 text-[14px]!`} />
        </label>
        <label className="min-w-0 text-[12px] text-slate-600">
          {t('Where')}
          <select value={home ? 'h' : 'a'} onChange={(e) => setHome(e.target.value === 'h')} className={`${field} text-[14px]!`}>
            <option value="h">{t('Home')}</option>
            <option value="a">{t('Away')}</option>
          </select>
        </label>
      </div>
      {!dayOk && <p className="mt-1.5 text-[12px] font-semibold text-red-700">{t(taken(day) ? 'You already have another game that day.' : 'That day is not in the playoffs.')}</p>}
      <div className="mt-2.5 flex gap-2">
        {onDelete && (
          <button type="button" onClick={onDelete} className="h-11 cursor-pointer rounded-lg border border-slate-200 px-3 text-sm font-semibold text-red-700">
            {t('Delete')}
          </button>
        )}
        <button type="submit" disabled={!valid} className="h-11 flex-1 cursor-pointer rounded-lg bg-brand-orange text-sm font-bold text-[#fff] disabled:cursor-default disabled:opacity-40">
          {t('Save')}
        </button>
      </div>
    </form>
  );
}

/** The seeds of both conferences, to correct a tie the standings cannot break or to type them. */
function SeedsSheet({
  season,
  teams,
  seeds,
  count,
  onSave,
  onReset,
  onClose,
}: {
  season: SeasonId;
  teams: SeasonTeam[];
  seeds: Record<Conf, string[]>;
  count: number;
  onSave: (s: Record<Conf, string[]>) => void;
  /** Forgets seeds, play-in and scores: the bracket follows the standings again. */
  onReset?: () => void;
  onClose: () => void;
}) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  const { teamId: myTeam } = useMyTeam();
  const [conf, setConf] = useState<Conf>(teams.find((x) => x.id === myTeam)?.conference === 'East' ? 'E' : 'W');
  const [asking, setAsking] = useState(false);
  const full = (c: Conf) => Array.from({ length: count }, (_, i) => seeds[c][i] ?? '');
  const [value, setValue] = useState<Record<Conf, string[]>>({ W: full('W'), E: full('E') });
  const list = teams.filter((x) => x.conference === conferenceOf(conf)).sort((a, b) => text.name(a.id).localeCompare(text.name(b.id)));
  // Choosing a team that already has a seed swaps the two.
  const pick = (i: number, id: string) =>
    setValue((v) => {
      const next = [...v[conf]];
      const at = id ? next.indexOf(id) : -1;
      if (at >= 0) next[at] = next[i];
      next[i] = id;
      return { ...v, [conf]: next };
    });
  return (
    <Sheet
      title={t('Playoff seeds')}
      onClose={onClose}
      footer={
        asking ? (
          <div>
            <p className="mb-2 text-[13px] text-slate-700">{t('The play-in and the scores you typed will be erased. Your Game Day games stay.')}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAsking(false)} className="h-11 flex-1 cursor-pointer rounded-xl border border-slate-200 text-sm font-semibold text-slate-800">
                {t('Cancel')}
              </button>
              <button type="button" onClick={() => (onReset?.(), onClose())} className="h-11 flex-1 cursor-pointer rounded-xl bg-[#dc2626] text-sm font-bold text-[#fff]">
                {t('Start the bracket over')}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            {onReset && (
              <button type="button" onClick={() => setAsking(true)} className="h-11 cursor-pointer rounded-xl border border-slate-200 px-3 text-sm font-semibold text-red-700">
                {t('Start over')}
              </button>
            )}
            <button type="button" onClick={() => (onSave(value), onClose())} className="h-11 flex-1 cursor-pointer rounded-xl bg-brand-orange text-sm font-bold text-[#fff]">
              {t('Save')}
            </button>
          </div>
        )
      }
    >
      <p className="text-[12.5px] leading-snug text-slate-500">{t('If two teams are level, put them in the order your save shows.')}</p>
      <div role="tablist" className="my-2.5 flex rounded-xl bg-slate-100 p-1">
        {CONFS.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={conf === c}
            onClick={() => setConf(c)}
            className={`h-9 flex-1 cursor-pointer rounded-lg text-[13px] font-semibold ${conf === c ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
          >
            {t(conferenceOf(c))}
          </button>
        ))}
      </div>
      {value[conf].map((id, i) => (
        <label key={i} className="flex items-center gap-2 py-1">
          <span className="w-5 shrink-0 text-right text-[13px] text-slate-500 tabular-nums">{i + 1}</span>
          <Crest id={id || undefined} season={season} size={28} />
          <select
            value={id}
            onChange={(e) => pick(i, e.target.value)}
            aria-label={t('Seed {n}', { n: i + 1 })}
            className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-[14px] font-medium text-slate-900"
          >
            <option value="">–</option>
            {list.map((x) => (
              <option key={x.id} value={x.id}>
                {text.name(x.id)}
              </option>
            ))}
          </select>
        </label>
      ))}
    </Sheet>
  );
}
