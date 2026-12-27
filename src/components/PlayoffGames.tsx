import { AlertTriangle, ChevronRight, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import type { BoxScore } from '../utils/boxScoreOcr';
import { Game, useGameDaySaved } from '../utils/gameDay';
import { allSeries, Bracket, gamesBetween, homeCourt, homePattern, mySeeds, NotedGame, playoffGames, savedPlayoffs, SeasonPlayoffs, Series, usePlayoffs, withGame } from '../utils/playoffs';
import { WL } from '../utils/standings';
import { Crest, useSeriesText } from './Playoffs';
import type { SeasonTeam } from './StandingsView';

/**
 * The games of the playoffs one by one: the ones of other teams, read from «Box Score» or typed,
 * and yours, from Game Day. The score of each series follows from them.
 */

/** A game being checked or typed. */
interface Draft {
  away: string;
  home: string;
  n: string;
  score: [string, string];
}

const gameOf = (d: Draft): NotedGame | null => {
  const [x, y] = [Number(d.score[0]), Number(d.score[1])];
  return d.away && d.home && d.away !== d.home && d.n && x > 0 && y > 0 && x !== y ? { away: d.away, home: d.home, n: Number(d.n), score: [x, y] } : null;
};

const digits = (v: string) => v.replace(/\D/g, '').slice(0, 3);
const NUMBERS = [1, 2, 3, 4, 5, 6, 7];

/** Visitors above and home team below, as the game shows them, with what was read ready to correct. */
function DraftFields({ d, season, teams, check, onChange }: { d: Draft; season: SeasonId; teams?: SeasonTeam[]; check?: [boolean, boolean]; onChange: (d: Draft) => void }) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  return (
    <>
      {([0, 1] as const).map((k) => {
        const id = k ? d.home : d.away;
        return (
          <div key={k} className="flex items-center gap-2 py-1">
            <span className={`relative flex min-w-0 flex-1 items-center gap-2 rounded-lg ${teams ? 'hover:bg-slate-50' : ''}`}>
              <Crest id={id || undefined} season={season} size={28} />
              <span className="min-w-0">
                <b className="block truncate text-[14px] leading-tight text-slate-900">{id ? text.name(id) : t('Choose')}</b>
                <span className="block text-[12px] leading-tight text-slate-500">{t(k ? 'Home' : 'Away')}</span>
              </span>
              {teams && (
                <select
                  value={id}
                  onChange={(e) => onChange({ ...d, [k ? 'home' : 'away']: e.target.value })}
                  aria-label={t(k ? 'Home team' : 'Visiting team')}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                >
                  {!id && <option value="">–</option>}
                  {[...teams]
                    .sort((a, b) => text.name(a.id).localeCompare(text.name(b.id)))
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {text.name(x.id)}
                      </option>
                    ))}
                </select>
              )}
            </span>
            <input
              inputMode="numeric"
              autoComplete="off"
              value={d.score[k]}
              onChange={(e) => onChange({ ...d, score: k ? [d.score[0], digits(e.target.value)] : [digits(e.target.value), d.score[1]] })}
              aria-label={t('Points of {team}', { team: id ? text.name(id) : t(k ? 'Home team' : 'Visiting team') })}
              className={`h-11 w-16 shrink-0 rounded-lg border bg-white text-center text-[16px] font-bold tabular-nums text-slate-900 outline-none focus:border-brand-orange ${
                check?.[k] ? 'border-amber-500' : 'border-slate-300'
              }`}
            />
          </div>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* From photos                                                          */
/* ------------------------------------------------------------------ */

interface ReviewGame {
  d: Draft;
  sure: [boolean, boolean];
}

/** The games read from «Box Score», to check before saving them. */
export function useBoxScoreReview(season: SeasonId, teams: SeasonTeam[], rows: Record<string, WL> | undefined) {
  const { t } = usePrefs();
  const { teamId: myTeam } = useMyTeam();
  const { saved, save } = usePlayoffs(ERA.id, season);
  const [read, setRead] = useState<ReviewGame[]>([]);

  const add = (b: BoxScore) =>
    setRead((prev) => {
      const next: ReviewGame = {
        d: { away: b.away ?? '', home: b.home ?? '', n: b.game ? String(b.game) : '', score: [String(b.score[0] ?? ''), String(b.score[1] ?? '')] },
        sure: b.sure,
      };
      // Each game has a tab for each team: two photos of the same one are a single game.
      const at = prev.findIndex(({ d }) => d.away === next.d.away && d.home === next.d.home && (d.n === next.d.n || !d.n || !next.d.n));
      if (at < 0) return [...prev, next];
      const old = prev[at];
      const side = (k: 0 | 1) => (next.sure[k] || (!old.sure[k] && next.d.score[k]) ? next : old);
      const both: ReviewGame = {
        d: { ...old.d, n: old.d.n || next.d.n, score: [side(0).d.score[0], side(1).d.score[1]] },
        sure: [side(0).sure[0], side(1).sure[1]],
      };
      return prev.map((x, i) => (i === at ? both : x));
    });

  const list = read.map((r, i) => {
    const { d, sure } = r;
    const own = Boolean(myTeam && (d.away === myTeam || d.home === myTeam));
    const game = gameOf(d);
    const unsure: [boolean, boolean] = [!sure[0] || !d.score[0], !sure[1] || !d.score[1]];
    const tied = Boolean(d.score[0] && d.score[0] === d.score[1]);
    const before = game && gamesBetween(saved, game.away, game.home).find((g) => g.n === game.n);
    const check = own
      ? null
      : !d.away || !d.home || d.away === d.home
        ? t('Check the teams')
        : !d.n
          ? t('Choose which game of the series it is. Regular-season games are not saved yet.')
          : unsure.some(Boolean) || tied
            ? t('Check the score')
            : null;
    return { i, d, own, game, check, unsure: tied ? ([true, true] as [boolean, boolean]) : unsure, before: before || undefined };
  });

  /** A number typed by hand is no longer in doubt. */
  const change = (i: number, d: Draft) =>
    setRead((prev) =>
      prev.map((r, j) => (j === i ? { d, sure: [r.sure[0] || d.score[0] !== r.d.score[0], r.sure[1] || d.score[1] !== r.d.score[1]] } : r)),
    );
  const remove = (i: number) => setRead((prev) => prev.filter((_, j) => j !== i));
  const toSave = list.flatMap((r) => (r.game && !r.own ? [r.game] : []));

  const apply = () => {
    // Read now: the bracket of these same photos may have just been saved.
    const now = savedPlayoffs(ERA.id, season);
    save({ ...(now.seeds ? {} : { seeds: mySeeds({ season, teams, rows, saved: now }), auto: true }), games: toSave.reduce(withGame, now.games ?? []) });
  };
  return { has: read.length > 0, list, toSave, doubtful: list.filter((r) => r.check).length, add, change, remove, apply, season, teams };
}

export function BoxScoreRows({ review }: { review: ReturnType<typeof useBoxScoreReview> }) {
  const { t } = usePrefs();
  return (
    <ul>
      {review.list.map((r) => (
        <li key={r.i} className="border-t border-slate-100 py-2 first:border-t-0 dark:border-slate-200">
          <div className="flex items-center gap-2">
            <select
              value={r.d.n}
              onChange={(e) => review.change(r.i, { ...r.d, n: e.target.value })}
              aria-label={t('Game of the series')}
              className={`h-10 cursor-pointer rounded-lg border bg-white px-2 text-[13px] font-semibold text-slate-900 ${r.d.n ? 'border-slate-200' : 'border-amber-500'}`}
            >
              {!r.d.n && <option value="">{t('Which game?')}</option>}
              {NUMBERS.map((n) => (
                <option key={n} value={n}>
                  {t('Game {n}', { n })}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => review.remove(r.i)}
              aria-label={t('Remove')}
              className="ml-auto inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <DraftFields d={r.d} season={review.season} teams={review.teams} check={r.unsure} onChange={(d) => review.change(r.i, d)} />
          {r.own ? (
            <p className="pt-0.5 text-[12px] text-slate-600">{t('It is your game: note it in Game Day. It is not saved from here.')}</p>
          ) : r.check ? (
            <p className="flex items-start gap-1 pt-0.5 text-[12px] font-semibold text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
              {r.check}
            </p>
          ) : (
            r.before &&
            r.game &&
            (r.before.home !== r.game.home || r.before.score.join() !== r.game.score.join()) && (
              <p className="pt-0.5 text-[12px] text-slate-500">
                {t('You had {x}-{y}', r.before.away === r.game.away ? { x: r.before.score[0], y: r.before.score[1] } : { x: r.before.score[1], y: r.before.score[0] })}
              </p>
            )
          )}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Every result                                                         */
/* ------------------------------------------------------------------ */

/** Your games of a series, as the ones of the others. */
const myGames = (games: Record<string, Game>, myTeam: string, rival: string, season: SeasonId): NotedGame[] =>
  playoffGames(games, rival, season)
    .filter(([, g]) => g.result)
    .flatMap(([, g], i) =>
      g.score ? [{ n: i + 1, away: g.away ? myTeam : rival, home: g.away ? rival : myTeam, score: (g.away ? g.score : [g.score[1], g.score[0]]) as [number, number] }] : [],
    );

function GameLine({ g, season }: { g: NotedGame; season: SeasonId }) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  const { getLook } = useTeamLook();
  const side = (k: 0 | 1) => {
    const id = k ? g.home : g.away;
    const won = g.score[k] > g.score[1 - k];
    return (
      <span className={`flex min-w-0 items-center gap-1 ${k ? 'flex-row-reverse text-right' : ''} ${won ? 'font-bold text-slate-900' : 'text-slate-500'}`}>
        <span className="min-w-0 truncate max-[374px]:hidden">{text.name(id)}</span>
        <span className="min-[375px]:hidden">{getLook(id, season)?.abbr ?? id}</span>
        <span className="shrink-0 text-[14.5px] tabular-nums">{g.score[k]}</span>
      </span>
    );
  };
  return (
    <span className="grid min-w-0 max-w-md flex-1 grid-cols-[1fr_auto_1fr] items-center gap-1.5 text-[13px]">
      {side(0)}
      <span className="text-[12px] text-slate-400" aria-label={t('at')}>
        @
      </span>
      {side(1)}
    </span>
  );
}

/** Every result noted of the playoffs, by round and series, the latest round first. */
export function PlayoffResults({ bracket, season, saved, games, myTeam, onOpen }: { bracket: Bracket; season: SeasonId; saved: SeasonPlayoffs; games: Record<string, Game>; myTeam: string | null; onOpen: (s: Series) => void }) {
  const { t } = usePrefs();
  const text = useSeriesText(season);
  const { groups, others } = useMemo(() => {
    const series = allSeries(bracket)
      .filter((s) => s.a && s.b)
      .map((s) => {
        const mine = s.a === myTeam || s.b === myTeam;
        return { s, list: mine ? myGames(games, myTeam!, s.a === myTeam ? s.b! : s.a!, season) : gamesBetween(saved, s.a!, s.b!) };
      })
      .filter(({ s, list }) => list.length || s.x + s.y > 0);
    const shown = new Set(series.flatMap(({ list }) => list));
    return {
      groups: [4, 3, 2, 1].map((round) => ({ round, list: series.filter(({ s }) => s.round === round) })).filter((g) => g.list.length),
      others: (saved.games ?? []).filter((g) => !shown.has(g)),
    };
  }, [bracket, season, saved, games, myTeam]);
  const row = (g: NotedGame) => (
    <li key={`${g.away}${g.home}${g.n}`} className="flex min-h-8 items-center gap-2">
      <span className="w-[56px] shrink-0 text-[12.5px] text-slate-500">{t('Game {n}', { n: g.n })}</span>
      <GameLine g={g} season={season} />
    </li>
  );
  return (
    <section className="mt-2.5 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 sm:px-4">
      <h2 className="text-[14.5px] font-bold text-slate-900">{t('Playoff results')}</h2>
      {!groups.length && !others.length && (
        <p className="text-[12.5px] leading-snug text-slate-500">{t('Read a photo of the «Box Score» of each game and its result will be here. One photo per game is enough.')}</p>
      )}
      {groups.map(({ round, list }) => (
        <div key={round}>
          <h3 className="pt-2 font-condensed text-[12px] font-bold uppercase tracking-wider text-slate-500">
            {t(round === 4 ? 'Finals' : round === 3 ? 'Conference finals' : round === 2 ? 'Semifinals' : 'First round')}
          </h3>
          {list.map(({ s, list: played }) => (
            <div key={s.key} className="border-t border-slate-100 py-1 first-of-type:border-t-0 dark:border-slate-200">
              <button type="button" aria-label={text.line(s)} onClick={() => onOpen(s)} className="flex min-h-10 w-full cursor-pointer items-center gap-1.5 text-left">
                <Crest id={s.y > s.x ? s.b : s.a} season={season} size={22} />
                <Crest id={s.y > s.x ? s.a : s.b} season={season} size={22} />
                <b className="min-w-0 flex-1 truncate text-[13.5px] text-slate-900">{s.x + s.y ? text.line(s) : `${text.name(s.a)} – ${text.name(s.b)}`}</b>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
              {played.length > 0 && <ul>{played.map(row)}</ul>}
              {played.some((g) => g.n > s.x + s.y) && !s.winner && (
                <p className="pb-1 text-[12px] leading-snug text-slate-500">{t('Game {n} is missing: the ones after it do not count in the series yet.', { n: s.x + s.y + 1 })}</p>
              )}
            </div>
          ))}
        </div>
      ))}
      {others.length > 0 && (
        <div>
          <h3 className="pt-2 font-condensed text-[12px] font-bold uppercase tracking-wider text-slate-500">{t('Of teams that do not meet in your bracket')}</h3>
          <ul>{others.map(row)}</ul>
        </div>
      )}
    </section>
  );
}

/** The games of a series between other teams, to note, correct or delete them. */
export function SeriesGames({ s, bracket, season, rows, games, onSave }: { s: Series; bracket: Bracket; season: SeasonId; rows?: Record<string, WL>; games: NotedGame[]; onSave: (all: NotedGame[]) => void }) {
  const { t } = usePrefs();
  const list = gamesBetween({ games }, s.a!, s.b!);
  const [draft, setDraft] = useState<Draft | null>(null);
  const max = s.need * 2 - 1;
  const free = NUMBERS.slice(0, max).filter((n) => !list.some((g) => g.n === n));
  const start = () => {
    const n = free.find((x) => x > s.x + s.y) ?? free[0];
    const host = homeCourt(s, bracket, season, rows) ?? s.a!;
    const guest = host === s.a ? s.b! : s.a!;
    const atHost = homePattern(season, s.round)[n - 1];
    setDraft({ away: atHost ? guest : host, home: atHost ? host : guest, n: String(n), score: ['', ''] });
  };
  const game = draft && gameOf(draft);
  const editing = draft && list.find((g) => String(g.n) === draft.n);
  return (
    <section className="mt-4 border-t border-slate-200 pt-3">
      <h3 className="text-[14px] font-bold text-slate-900">{t('Games')}</h3>
      <p className="text-[12.5px] leading-snug text-slate-500">{t('With its games noted, the score of the series counts by itself.')}</p>
      <ul>
        {list.map((g) => (
          <li key={g.n} className="border-t border-slate-100 first:border-t-0 dark:border-slate-200">
            <button
              type="button"
              aria-expanded={draft?.n === String(g.n)}
              onClick={() => setDraft(draft?.n === String(g.n) ? null : { away: g.away, home: g.home, n: String(g.n), score: [String(g.score[0]), String(g.score[1])] })}
              className="flex min-h-11 w-full cursor-pointer items-center gap-2 text-left"
            >
              <span className="w-[56px] shrink-0 text-[12.5px] text-slate-500">{t('Game {n}', { n: g.n })}</span>
              <GameLine g={g} season={season} />
            </button>
          </li>
        ))}
      </ul>
      {draft ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (game) (onSave(withGame(games, game)), setDraft(null));
          }}
          className="mt-1 rounded-xl bg-slate-50 p-3"
        >
          <div className="flex items-center gap-2 pb-1">
            {editing ? (
              <b className="text-[13px] text-slate-900">{t('Game {n}', { n: draft.n })}</b>
            ) : (
              <select
                value={draft.n}
                onChange={(e) => setDraft({ ...draft, n: e.target.value })}
                aria-label={t('Game of the series')}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2 text-[13px] font-semibold text-slate-900"
              >
                {free.map((n) => (
                  <option key={n} value={n}>
                    {t('Game {n}', { n })}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setDraft({ ...draft, away: draft.home, home: draft.away, score: [draft.score[1], draft.score[0]] })}
              className="ml-auto min-h-10 cursor-pointer text-[13px] font-semibold text-slate-700 underline"
            >
              {t('Swap home and away')}
            </button>
          </div>
          <DraftFields d={draft} season={season} onChange={setDraft} />
          <div className="mt-2 flex gap-2">
            {editing ? (
              <button
                type="button"
                onClick={() => (onSave(games.filter((g) => g !== editing)), setDraft(null))}
                className="h-11 cursor-pointer rounded-lg border border-slate-200 px-3 text-sm font-semibold text-red-700"
              >
                {t('Delete')}
              </button>
            ) : (
              <button type="button" onClick={() => setDraft(null)} className="h-11 cursor-pointer rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-800">
                {t('Cancel')}
              </button>
            )}
            <button type="submit" disabled={!game} className="h-11 flex-1 cursor-pointer rounded-lg bg-brand-orange text-sm font-bold text-[#fff] disabled:cursor-default disabled:opacity-40">
              {t('Save')}
            </button>
          </div>
        </form>
      ) : (
        free.length > 0 && (
          <button type="button" onClick={start} className="min-h-10 cursor-pointer text-[13px] font-semibold text-slate-700 underline">
            {t('Note a game')}
          </button>
        )
      )}
    </section>
  );
}
