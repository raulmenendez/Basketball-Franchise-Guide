import type { BestOfNight, GameDetail, RealGame } from './gameDay';
import { winPct, WL } from './standings';

/**
 * The real league up to a day, worked out from the real results (Clasificación → NBA real):
 * standings, a power ranking and the games of each day. The power ranking is the app's own, not
 * a copy of any outlet's: points of difference per game plus the form of the last 10 games.
 */

type Played = [string, string, number, number, number, (BestOfNight | null)?, GameDetail?];
const isPlayed = (g: RealGame): g is Played => g[3] !== undefined && g[4] !== undefined;

export interface RealTeamLine {
  id: string;
  wl: WL;
  /** Points of difference per game. */
  net: number;
  last10: WL;
  /** "W3" / "L2" (empty before the first game). */
  streak: string;
}

/** Last day with a result, on or before `until` (the whole season when not given). */
export function lastPlayedDay(schedule: Record<string, RealGame[]>, until?: string): string | null {
  let last: string | null = null;
  for (const list of Object.values(schedule))
    for (const g of list) if (isPlayed(g) && (!until || g[0] <= until) && (!last || g[0] > last)) last = g[0];
  return last;
}

export function realTable(schedule: Record<string, RealGame[]>, until: string): RealTeamLine[] {
  return Object.entries(schedule).map(([id, list]) => {
    const played = list.filter((g): g is Played => isPlayed(g) && g[0] <= until);
    const won = (g: Played) => g[3] > g[4];
    const w = played.filter(won).length;
    const ten = played.slice(-10);
    const w10 = ten.filter(won).length;
    let streak = '';
    if (played.length) {
      const kind = won(played[played.length - 1]);
      let n = 0;
      for (let i = played.length - 1; i >= 0 && won(played[i]) === kind; i--) n++;
      streak = `${kind ? 'W' : 'L'}${n}`;
    }
    const net = played.length ? played.reduce((s, g) => s + g[3] - g[4], 0) / played.length : 0;
    return { id, wl: { w, l: played.length - w }, net, last10: { w: w10, l: ten.length - w10 }, streak };
  });
}

/** Power score: points of difference per game, plus 0.8 for each win above .500 in the last 10. */
export const powerScore = (t: RealTeamLine) => t.net + 0.8 * ((t.last10.w - t.last10.l) / 2);

/** Real power ranking, best first. */
export function realPower(table: RealTeamLine[]): RealTeamLine[] {
  return [...table].sort((a, b) => powerScore(b) - powerScore(a) || winPct(b.wl) - winPct(a.wl));
}

export interface SimPowerLine {
  id: string;
  /** W-L in your standings, when read or typed. */
  wl?: WL;
  /** Average OVR of the starting five in your save, when the season has ratings. */
  ovr?: number;
}

/**
 * Power ranking of your save. Your standings have no points, so instead of the difference per game
 * it goes by the balance (as the points that balance is usually worth, less sure with few games)
 * plus how the starting five compares with the league's average. Best first; teams with neither are left out.
 */
export function simPower(ids: string[], rows: Record<string, WL> | undefined, ovrs: Record<string, number>): SimPowerLine[] {
  const lines = ids.map((id) => ({ id, wl: rows?.[id], ovr: ovrs[id] as number | undefined })).filter((l) => l.wl || l.ovr);
  const rated = lines.filter((l) => l.ovr);
  const mean = rated.length ? rated.reduce((n, l) => n + l.ovr!, 0) / rated.length : 0;
  const score = (l: SimPowerLine) => (l.wl ? (30 * (l.wl.w - l.wl.l)) / (2 * (l.wl.w + l.wl.l + 6)) : 0) + (l.ovr ? 0.6 * (l.ovr - mean) : 0);
  return lines.sort((a, b) => score(b) - score(a) || (b.wl ? winPct(b.wl) : 0) - (a.wl ? winPct(a.wl) : 0) || a.id.localeCompare(b.id));
}

/** Place of each team in a ranking (1 = best). */
export const placesOf = (ranked: { id: string }[]): Record<string, number> => Object.fromEntries(ranked.map((r, i) => [r.id, i + 1]));

export interface RealResult {
  day: string;
  away: string;
  home: string;
  awayPts: number;
  homePts: number;
  /** Top scorer of each team that night, when the game logs say. */
  awayBest?: BestOfNight;
  homeBest?: BestOfNight;
}

/** Days with games, played or still to play, oldest first. */
export function gameDays(schedule: Record<string, RealGame[]>): string[] {
  const days = new Set<string>();
  for (const list of Object.values(schedule)) for (const g of list) days.add(g[0]);
  return [...days].sort();
}

export interface Fixture {
  away: string;
  home: string;
}

/** The games of that day with no result yet, or `all` of them (each once, from the visiting team's log). */
export function fixturesOn(schedule: Record<string, RealGame[]>, day: string, all = false): Fixture[] {
  const out: Fixture[] = [];
  for (const [id, list] of Object.entries(schedule))
    for (const g of list) if (g[0] === day && g[2] === 1 && (all || !isPlayed(g))) out.push({ away: id, home: g[1] });
  return out.sort((a, b) => a.home.localeCompare(b.home));
}

/** The games played that day (each once, from the visiting team's log). */
export function resultsOn(schedule: Record<string, RealGame[]>, day: string): RealResult[] {
  const out: RealResult[] = [];
  for (const [id, list] of Object.entries(schedule))
    for (const g of list)
      if (g[0] === day && g[2] === 1 && isPlayed(g)) {
        const home = schedule[g[1]]?.find((h) => h[0] === day && h[1] === id);
        out.push({ day, away: id, home: g[1], awayPts: g[3], homePts: g[4], awayBest: g[5] ?? undefined, homeBest: home?.[5] ?? undefined });
      }
  return out.sort((a, b) => a.home.localeCompare(b.home));
}
