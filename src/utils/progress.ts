import type { Conference, Division, SeasonId } from '../types/nba';
import { addDays } from './agenda';
import { placeWord, type Voice, wlText } from './gameNews';
import { hasPlayIn, spotsOf } from './playoffs';
import { conferenceOrder, rowsOf, type SeasonStandings, winPct, type WL } from './standings';

/** How the teams of your save move through the season, from every standings you have read. */

export interface LeagueTeam {
  id: string;
  conference: Conference;
  division: Division;
}

/** How far back a change is still news, and how recent it can be. */
const FROM = 45;
const TO = 6;
/** Games the two stretches of a season need to compare them, the last one and the one before. */
const STRETCH = 6;
const BEFORE = 10;

/** What a team has done since other standings. `up`: for the better; `size`: how much, to choose among teams. */
export interface Change {
  text: string;
  up: boolean;
  size: number;
}

type Rows = Record<string, WL>;
export interface DatedRows {
  day: string;
  rows: Rows;
}

export const gamesOf = (r: WL | undefined) => (r ? r.w + r.l : 0);

/** Every standings you have read this season up to a day, oldest first. */
export const readings = (saved: SeasonStandings | null, upTo = '9999'): DatedRows[] =>
  saved ? [...(saved.before ?? []).map((x) => ({ day: x.day, rows: rowsOf(x) })), ...(saved.day ? [{ day: saved.day, rows: saved.rows }] : [])].filter((x) => x.day <= upTo) : [];

/** The standings right after a game of yours: the ones read when you had played exactly these games. */
export const rowsAfter = (saved: SeasonStandings | null, team: string, games: number): DatedRows | undefined => readings(saved).find((x) => gamesOf(x.rows[team]) === games);

const minus = (a: WL | undefined, b: WL | undefined): WL | undefined => {
  if (!a || !b) return undefined;
  const r = { w: a.w - b.w, l: a.l - b.l };
  return r.w >= 0 && r.l >= 0 && r.w + r.l > 0 ? r : undefined;
};

/** Place of a team in its conference, when every team of it has played enough. */
export function placeIn(teams: LeagueTeam[], rows: Rows, season: SeasonId, id: string, min = BEFORE): { rank: number; size: number; conference: Conference } | undefined {
  const conference = teams.find((x) => x.id === id)?.conference;
  const all = teams.filter((x) => x.conference === conference);
  if (!conference || !all.every((x) => gamesOf(rows[x.id]) >= min)) return undefined;
  const list = conferenceOrder(rows, season)[conference];
  return { rank: list.findIndex((x) => x.id === id) + 1, size: all.length, conference };
}

const ZONES = ['out of the playoff places', 'in the play-in places', 'in a direct playoff place'];
const ZONES_OLD = ['out of the playoff places', '', 'in the playoff places'];

export interface Progress {
  climb: (id: string) => Change | undefined;
  playoffs: (id: string) => Change | undefined;
  pace: (id: string) => Change | undefined;
}

/** `rows`: the standings of `day`; what they are compared with was read before it. */
export function progress(v: Voice, saved: SeasonStandings | null, teams: LeagueTeam[], rows: Rows | undefined, season: SeasonId, day: string): Progress {
  const { t, lang } = v;
  const old = rows ? readings(saved, addDays(day, -TO)).filter((x) => x.day >= addDays(day, -FROM)) : [];
  const spots = new Map<Rows, ReturnType<typeof spotsOf>>();
  /** 2: straight into the playoffs, 1: play-in, 0: out. */
  const zone = (r: Rows, id: string): number | undefined => {
    if (!placeIn(teams, r, season, id)) return undefined;
    if (!spots.has(r)) spots.set(r, spotsOf(teams, r, season));
    const { spot } = spots.get(r)![id] ?? {};
    return spot === 'in' ? 2 : spot === 'playIn' ? 1 : 0;
  };
  const word = (rank: number, size: number) => (rank === size ? t('last') : placeWord(lang, rank));

  return {
    /** The biggest move in its conference: «El 20 nov eran novenos del Este y ahora son cuartos (25-14).» */
    climb: (id) => {
      const now = rows && placeIn(teams, rows, season, id);
      if (!now) return undefined;
      let best: { day: string; rank: number } | undefined;
      for (const x of old) {
        const rank = placeIn(teams, x.rows, season, id)?.rank;
        if (rank && rank !== now.rank && Math.abs(rank - now.rank) >= Math.abs((best?.rank ?? now.rank) - now.rank)) best = { day: x.day, rank };
      }
      if (!best) return undefined;
      const size = Math.abs(best.rank - now.rank);
      // One or two places are only news at the top.
      if (size < 3 && now.rank !== 1 && best.rank !== 1) return undefined;
      return {
        up: now.rank < best.rank,
        size,
        text: t('On {day} they were {a} in the {conf} and now they are {b} ({wl}).', { day: v.date(best.day), a: word(best.rank, now.size), b: word(now.rank, now.size), conf: t(now.conference), wl: wlText(rows[id]) }),
      };
    },
    /** Into or out of the playoff places, since the last standings that said something else. */
    playoffs: (id) => {
      const now = rows && zone(rows, id);
      if (now === undefined) return undefined;
      const was = old.filter((x) => (zone(x.rows, id) ?? now) !== now).pop();
      if (!was) return undefined;
      const names = hasPlayIn(season) ? ZONES : ZONES_OLD;
      const before = zone(was.rows, id)!;
      return { up: now > before, size: Math.abs(now - before), text: t('On {day} they were {a}; now they are {b}.', { day: v.date(was.day), a: t(names[before]), b: t(names[now]) }) };
    },
    /** A stretch much better or worse than what came before: «Desde el 29 nov llevan un 8-1; antes iban 10-14.» */
    pace: (id) => {
      let best: Change | undefined;
      for (const x of old) {
        const before = x.rows[id];
        const since = minus(rows![id], before);
        if (!since || gamesOf(since) < STRETCH || gamesOf(before) < BEFORE) continue;
        const diff = winPct(since) - winPct(before);
        if (Math.abs(diff) < 0.25 || (best && Math.abs(diff) <= best.size)) continue;
        best = { up: diff > 0, size: Math.abs(diff), text: t('They are {a} since {day}; before that they were {b}.', { a: wlText(since), b: wlText(before), day: v.date(x.day) }) };
      }
      return best;
    },
  };
}

/** Places of the teams of a conference, standings by standings. */
export interface Track {
  conference: Conference;
  days: string[];
  /** Best first, as they are now. */
  teams: { id: string; places: number[]; wl: WL[] }[];
}

/** Games before which the order is mostly chance. */
const SETTLED = 5;

/** How each conference has moved, for the ones read whole at least twice. `rows`: your standings today. */
export function tracks(saved: SeasonStandings | null, teams: LeagueTeam[], season: SeasonId): Track[] {
  const all = readings(saved);
  return (['East', 'West'] as const).flatMap((conference) => {
    const own = teams.filter((x) => x.conference === conference);
    const read = all
      .filter((x) => own.every((o) => gamesOf(x.rows[o.id]) >= SETTLED))
      .map((x) => ({ day: x.day, list: conferenceOrder(x.rows, season)[conference] }));
    if (read.length < 2) return [];
    return [{
      conference,
      days: read.map((x) => x.day),
      teams: read[read.length - 1].list.map(({ id }) => ({ id, places: read.map((x) => x.list.findIndex((r) => r.id === id) + 1), wl: read.map((x) => x.list.find((r) => r.id === id)!.wl) })),
    }];
  });
}
