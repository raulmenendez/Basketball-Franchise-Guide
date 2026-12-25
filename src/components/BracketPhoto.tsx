import { AlertTriangle, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { resolveIdentity } from '../teamLook';
import { SeasonId } from '../types/nba';
import { BracketReading, codesFor, readBracketPhoto, TeamCodes } from '../utils/bracketOcr';
import { useGameDaySaved } from '../utils/gameDay';
import {
  allSeries,
  buildBracket,
  Conf,
  conferenceOf,
  CONFS,
  finalSeeds,
  myBracket,
  mySeeds,
  Series,
  SeriesScore,
  usePlayoffs,
  winsNeeded,
  withPhoto,
} from '../utils/playoffs';
import { WL } from '../utils/standings';
import { Crest, Sheet, useSeriesText } from './Playoffs';
import type { SeasonTeam } from './StandingsView';

type Score = [string, string];

/** A series of the review, with what there is to say about it. */
export interface BracketRow {
  s: Series;
  score: Score;
  /** Score your bracket has now. */
  before: [number, number] | null;
  changed: boolean;
  /** Something of it was not read, or does not agree with the rest of the photo. */
  check: string | null;
}

/**
 * The bracket read from a photo, to check before saving it. The next rounds follow from the scores,
 * as in your bracket: a score corrected here changes who plays after.
 */
export function useBracketReview(season: SeasonId, teams: SeasonTeam[], rows: Record<string, WL> | undefined) {
  const { t } = usePrefs();
  const { teamId: myTeam } = useMyTeam();
  const { games } = useGameDaySaved(ERA.id, myTeam ?? '').saved;
  const { saved, save } = usePlayoffs(ERA.id, season);
  const text = useSeriesText(season);
  const input = useMemo(() => ({ season, teams, rows, saved, games, myTeam }), [season, teams, rows, saved, games, myTeam]);
  const now = useMemo(() => {
    const seeds = mySeeds(input);
    return {
      seeds: { W: finalSeeds(seeds.W, saved.playIn?.W, season), E: finalSeeds(seeds.E, saved.playIn?.E, season) },
      series: Object.fromEntries(allSeries(myBracket(input)).map((s) => [s.key, s])),
    };
  }, [input, saved, season]);
  const codes = useMemo<TeamCodes[]>(
    () =>
      teams.map((x) => ({
        id: x.id,
        conf: x.conference === 'East' ? 'E' : 'W',
        codes: codesFor([false, true].flatMap((real) => resolveIdentity(x.id, season, real) ?? [])),
      })),
    [teams, season],
  );

  const [read, setRead] = useState<BracketReading | null>(null);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [typed, setTyped] = useState<Record<string, Score>>({});

  const readPhoto = (file: Blob, onProgress?: (p: number) => void) => readBracketPhoto(file, codes, (round) => winsNeeded(season, round), onProgress);
  /** Of several photos, what the last one shows; the rest, from the ones before. */
  const add = (r: BracketReading) =>
    setRead((prev) => {
      if (!prev) return r;
      const seeds = (c: Conf) => r.seeds[c].map((id, i) => id || (r.seeds[c].includes(prev.seeds[c][i]) ? '' : prev.seeds[c][i]));
      return { found: Math.max(prev.found, r.found), seeds: { W: seeds('W'), E: seeds('E') }, series: { ...prev.series, ...r.series } };
    });

  /** First-round teams: picked by hand, read, or the ones your bracket has there. */
  const seeds = useMemo(() => {
    const of = (c: Conf) => {
      const known = Array.from({ length: 8 }, (_, i) => picked[`${c}${i}`] ?? read?.seeds[c][i] ?? '');
      return known.map((id, i) => id || (known.includes(now.seeds[c][i]) ? '' : now.seeds[c][i]));
    };
    return { W: of('W'), E: of('E') };
  }, [read, picked, now]);

  const scoreOf = (key: string, a?: string, b?: string): Score => {
    if (typed[key]) return typed[key];
    const sides = read?.series[key];
    if (sides && (sides[0].wins !== undefined || sides[1].wins !== undefined)) return [String(sides[0].wins ?? ''), String(sides[1].wins ?? '')];
    // The photo shows no score there: the one you had, if they are the same two teams.
    const old = now.series[key];
    return old && old.a === a && old.b === b && old.x + old.y > 0 ? [String(old.x), String(old.y)] : ['', ''];
  };
  const bracket = buildBracket(seeds, season, (key, a, b) => {
    const [x, y] = scoreOf(key, a, b);
    return [Number(x), Number(y)];
  });
  const all = allSeries(bracket);

  /** The team the photo has in the box this series leads to. */
  const through = (s: Series): string | undefined => {
    if (s.round === 4) return undefined;
    const i = Number(s.key.slice(2));
    if (s.round === 3) return read?.series.F?.[s.conf === 'W' ? 0 : 1].teamId;
    return read?.series[`${s.conf}${s.round + 1}${i >> 1}`]?.[i % 2].teamId;
  };

  const list: BracketRow[] = !read
    ? []
    : all
        .filter((s) => s.round === 1 || (s.a && s.b))
        .map((s) => {
          const score = scoreOf(s.key, s.a, s.b);
          const old = now.series[s.key];
          const same = Boolean(old && old.a === s.a && old.b === s.b);
          const before: [number, number] | null = same && old.x + old.y > 0 ? [old.x, old.y] : null;
          const sides = read.series[s.key];
          const next = through(s);
          const half = (score[0] === '') !== (score[1] === '');
          // A name read with a letter wrong only matters when it is not the team you had there.
          const unsure = s.round === 1 && ([0, 1] as const).some((k) => {
            const slot = [1, 8, 4, 5, 3, 6, 2, 7][Number(s.key.slice(2)) * 2 + k] - 1;
            const id = k ? s.b : s.a;
            if (picked[`${s.conf}${slot}`]) return false;
            return !id || ((!sides?.[k].teamId || sides[k].doubtful) && now.seeds[s.conf!][slot] !== id);
          });
          const unread = !typed[s.key] && Boolean(sides?.some((x) => x.wins === null));
          const both = Number(score[0]) >= s.need && Number(score[1]) >= s.need;
          const check = unsure
            ? t('Check the teams')
            : half || unread || both
              ? t('Check the score')
              : next && next !== s.winner && (next === s.a || next === s.b)
                ? t('The photo shows {team} in the next round', { team: text.name(next) })
                : null;
          const changed = !same || String(before?.[0] ?? 0) !== (score[0] || '0') || String(before?.[1] ?? 0) !== (score[1] || '0');
          return { s, score, before, changed, check };
        });

  const doubtful = list.filter((r) => r.check);
  /** Teams that take another seed than in your bracket. */
  const moved = !read || !now.seeds.W.concat(now.seeds.E).some(Boolean) ? [] : CONFS.flatMap((c) => seeds[c].flatMap((id, i) => (id && now.seeds[c][i] !== id ? [`${text.name(id)} (${i + 1})`] : [])));

  const setScore = (s: Series, k: 0 | 1, value: string) =>
    setTyped((prev) => {
      const next: Score = [...scoreOf(s.key, s.a, s.b)];
      next[k] = value;
      if (value !== '' && next[1 - k] === '') next[1 - k] = '0';
      if (value === '') next[1 - k] = '';
      return { ...prev, [s.key]: next };
    });
  /** Puts a team in a first-round place; the one it takes it from gets the team that was there. */
  const pickTeam = (conf: Conf, seed: number, id: string) =>
    setPicked((prev) => {
      const at = seeds[conf].indexOf(id);
      return { ...prev, ...(at >= 0 ? { [`${conf}${at}`]: seeds[conf][seed - 1] } : {}), [`${conf}${seed - 1}`]: id };
    });

  const apply = () => {
    if (!read) return;
    const scores: Record<string, SeriesScore> = {};
    for (const s of all) if (s.a && s.b) scores[s.key] = { a: s.a, b: s.b, x: Math.min(s.x, s.need), y: Math.min(s.y, s.need) };
    save(withPhoto(input, seeds, scores));
  };
  // A series cannot be won by both teams: that one has to be corrected first.
  const valid = list.every((r) => !(r.s.x >= r.s.need && r.s.y >= r.s.need));
  return { has: read !== null, found: read?.found ?? 0, list, doubtful, moved, valid, readPhoto, add, setScore, pickTeam, apply, teams, season, myTeam };
}

export type BracketReview = ReturnType<typeof useBracketReview>;

/** The series read, by conference and round, to correct with a tap. `all`: also those that do not change. */
export function BracketRows({ review, all }: { review: BracketReview; all: boolean }) {
  const { t } = usePrefs();
  const text = useSeriesText(review.season);
  const shown = review.list.filter((r) => all || r.check || r.changed);
  const groups = new Map<string, BracketRow[]>();
  for (const r of shown) {
    const title = text.title(r.s);
    groups.set(title, [...(groups.get(title) ?? []), r]);
  }
  return (
    <>
      {review.moved.length > 0 && (
        <p className="text-[12.5px] leading-snug text-slate-600">{t('New in your bracket, by seed: {teams}.', { teams: review.moved.join(', ') })}</p>
      )}
      {shown.length === 0 && <p className="py-1 text-[13px] text-slate-600">{t('Nothing changes: your bracket is already like the photo.')}</p>}
      {[...groups].map(([title, rows]) => (
        <div key={title}>
          <h3 className="pt-2 font-condensed text-[12px] font-bold uppercase tracking-wider text-slate-500">{title}</h3>
          <ul>
            {rows.map((r) => (
              <Row key={r.s.key} row={r} review={review} />
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

function Row({ row: { s, score, before, changed, check }, review }: { row: BracketRow; review: BracketReview }) {
  const { t } = usePrefs();
  const { season, myTeam, teams } = review;
  const text = useSeriesText(season);
  const place = Number(s.key.slice(2)) * 2;
  const options = Array.from({ length: s.need + 1 }, (_, i) => String(i));
  const side = (k: 0 | 1) => {
    const id = k ? s.b : s.a;
    const seed = [1, 8, 4, 5, 3, 6, 2, 7][place + k];
    const box = `relative flex min-w-0 flex-1 items-center gap-1.5 ${k ? 'flex-row-reverse text-right' : ''}`;
    const inside = (
      <>
        <Crest id={id} season={season} size={26} dim={Boolean(s.winner && s.winner !== id)} />
        <span className={`min-w-0 truncate text-[13px] text-slate-900 ${id && id === myTeam ? 'font-extrabold' : 'font-semibold'}`}>
          {id ? text.name(id) : t('Choose')}
        </span>
      </>
    );
    if (s.round !== 1) return <span className={box}>{inside}</span>;
    return (
      <label className={`${box} cursor-pointer rounded-lg hover:bg-slate-50`}>
        {inside}
        <select
          value={id ?? ''}
          onChange={(e) => review.pickTeam(s.conf!, seed, e.target.value)}
          aria-label={t('Seed {n}', { n: seed })}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {!id && <option value="">–</option>}
          {teams
            .filter((x) => x.conference === conferenceOf(s.conf!))
            .sort((a, b) => text.name(a.id).localeCompare(text.name(b.id)))
            .map((x) => (
              <option key={x.id} value={x.id}>
                {text.name(x.id)}
              </option>
            ))}
        </select>
      </label>
    );
  };
  const wins = (k: 0 | 1) => (
    <select
      value={score[k]}
      disabled={!s.a || !s.b}
      onChange={(e) => review.setScore(s, k, e.target.value)}
      aria-label={t('Wins of {team}', { team: text.name(k ? s.b : s.a) })}
      className={`h-10 w-10 cursor-pointer appearance-none rounded-lg border bg-white text-center text-[16px] font-bold tabular-nums text-slate-900 [text-align-last:center] ${
        check ? 'border-amber-500' : 'border-slate-300'
      }`}
    >
      <option value="">–</option>
      {options.map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </select>
  );
  return (
    <li className="border-t border-slate-100 py-1.5 first:border-t-0 dark:border-slate-200">
      <div className="flex items-center gap-1.5">
        {side(0)}
        {wins(0)}
        {wins(1)}
        {side(1)}
      </div>
      {check ? (
        <p className="flex items-center justify-center gap-1 pt-1 text-[12px] font-semibold text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {check}
        </p>
      ) : (
        changed && before && <p className="pt-0.5 text-center text-[12px] text-slate-500">{t('You had {x}-{y}', { x: before[0], y: before[1] })}</p>
      )}
    </li>
  );
}

/** Photo of the bracket read from Standings → Playoffs. When it is not a bracket, `onOther` takes it. */
export function BracketPhotoSheet({
  season,
  teams,
  rows,
  files,
  onOther,
  onClose,
}: {
  season: SeasonId;
  teams: SeasonTeam[];
  rows?: Record<string, WL>;
  files: File[];
  onOther: (files: File[]) => void;
  onClose: () => void;
}) {
  const { t } = usePrefs();
  const review = useBracketReview(season, teams, rows);
  const [progress, setProgress] = useState<number | null>(0);
  const [failed, setFailed] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const started = useRef(false);
  const alive = useRef(true);
  const latest = useRef({ review, onOther });
  latest.current = { review, onOther };

  useEffect(() => {
    alive.current = true;
    const link = URL.createObjectURL(files[0]);
    setUrl(link);
    if (!started.current) {
      started.current = true;
      void (async () => {
        const other: File[] = [];
        try {
          for (const [i, file] of files.entries()) {
            const read = await latest.current.review.readPhoto(file, (p) => alive.current && setProgress((i + p) / files.length));
            if (!alive.current) return;
            if (read) latest.current.review.add(read);
            else other.push(file);
          }
          if (other.length === files.length) return latest.current.onOther(other);
        } catch {
          if (alive.current) setFailed(true);
        }
        if (alive.current) setProgress(null);
      })();
    }
    return () => {
      alive.current = false;
      URL.revokeObjectURL(link);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reading = progress !== null;
  const hidden = review.list.length - review.list.filter((r) => r.check || r.changed).length;
  return (
    <Sheet
      title={t('Check the bracket')}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="h-11 flex-1 cursor-pointer rounded-xl border border-slate-200 text-sm font-semibold text-slate-800">
            {t('Discard')}
          </button>
          <button
            type="button"
            disabled={reading || !review.has || !review.valid}
            onClick={() => (review.apply(), onClose())}
            className="h-11 flex-[2] cursor-pointer rounded-xl bg-brand-orange text-sm font-bold text-[#fff] disabled:cursor-default disabled:opacity-50"
          >
            {reading ? t('Reading…') : t('Save')}
          </button>
        </div>
      }
    >
      {url && (
        <div className="relative mt-1 h-[120px] overflow-hidden rounded-lg bg-slate-800">
          <img src={url} alt="" className="h-full w-full object-cover" />
          {reading && (
            <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/55 text-[13px] font-semibold text-[#fff]">
              <Loader2 className="h-4 w-4 animate-spin" />
              {Math.round(progress * 100)}%
            </span>
          )}
        </div>
      )}
      {review.has && !reading && (
        <>
          <p className="pb-1 pt-2 text-[12.5px] leading-snug text-slate-500">
            {t('{n} of 16 teams read.', { n: review.found })} {t('Tap a team or a number to correct it.')}
          </p>
          <BracketRows review={review} all={all} />
          {hidden > 0 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="min-h-10 cursor-pointer text-[13px] font-semibold text-slate-700 underline">
              {all ? t('Show fewer') : t('See the {n} series', { n: review.list.length })}
            </button>
          )}
        </>
      )}
      {failed && <p className="mt-2 text-[13px] text-slate-600">{t('Could not read it')}. {t('Check your connection')}.</p>}
      <p className="mt-2 text-[11.5px] leading-snug text-slate-500">
        {t('The photo is read on your device and is neither saved nor sent. The first time, the reader is downloaded (about 7 MB).')}
      </p>
    </Sheet>
  );
}
