import type { Player } from '../types/nba';
import type { GameDetail, RealGame } from './gameDay';
import type { Headline } from './gameHeadline';
import { RealResult, realTable, RealTeamLine } from './realLeague';

/**
 * The page of a real game (Liga → NBA real → Resultados): the leaders of each team, how both teams
 * are left after it and who leads them this season. Wikipedia's game logs only have the top scorer,
 * rebounder and passer of each team, not the full box score.
 */

export type Stat = 'pts' | 'reb' | 'ast';
export const STATS: Stat[] = ['pts', 'reb', 'ast'];
/** Best mark of a team in a game; several names when tied. */
export interface Mark {
  names: string[];
  value: number;
}

export interface SeasonLeader {
  name: string;
  /** Games in which he had his team's best mark (ties count for all). */
  games: number;
}

export interface RealGameSide {
  id: string;
  leaders: Partial<Record<Stat, Mark>>;
  /** Standing after this game. */
  line: RealTeamLine;
  /** Streak before this game ("W3"). */
  streakBefore: string;
  pointsFor: number;
  pointsAgainst: number;
  played: number;
  season: Partial<Record<Stat, SeasonLeader>>;
  /** Most points by one player in a game. */
  high?: Mark;
}

export interface RealGameInfo {
  away: RealGameSide;
  home: RealGameSide;
  arena?: string;
  attendance?: number;
  /** Season series up to this game. */
  series: { away: number; home: number };
}

const SUFFIX = /^(?:Jr\.?|Sr\.?|I{1,3}|IV|V)$/;
/** "Karl-Anthony Towns" → "Towns"; "Porter Jr." and "Curry" stay as they are. */
export function surname(name: string): string {
  const parts = name.split(' ');
  // Initials ("T. J. McConnell") are part of the first name.
  let first = 1;
  while (first < parts.length - 1 && /^[A-Z]\.$/.test(parts[first])) first++;
  const rest = parts.slice(first);
  return !rest.length || (rest.length === 1 && SUFFIX.test(rest[0])) ? name : rest.join(' ');
}

/** The logs give some players by surname only: the one of the era who fits, by his team when several do. */
export function playerNamed(players: Player[], name: string, team: string): Player | undefined {
  const exact = players.find((p) => plain(p.name) === plain(name));
  if (exact) return exact;
  const same = players.filter((p) => plain(surname(p.name)) === plain(name));
  return same.length > 1 ? same.find((p) => p.originTeamId === team) : same[0];
}

/** Names of a mark in short: with many tied, the first two and how many more. */
export const markNames = (m: Mark) => {
  const all = m.names.map(surname);
  return all.length > 2 ? `${all.slice(0, 2).join(' / ')} +${all.length - 2}` : all.join(' / ');
};

const mark = (m?: [string, number] | null): Mark | undefined => (m ? { names: m[0].split(' / '), value: m[1] } : undefined);
const detailOf = (g: RealGame): GameDetail => g[6] ?? {};
const leadersOf = (g?: RealGame): Partial<Record<Stat, Mark>> =>
  g ? { pts: mark(g[5] ? [g[5][0], g[5][1]] : null), reb: mark(detailOf(g).r), ast: mark(detailOf(g).a) } : {};

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Who has led the team most often. The logs give some players by surname only: they join the one full name that ends so. */
function seasonLeader(list: Mark[]): SeasonLeader | undefined {
  const names = [...new Set(list.flatMap((m) => m.names))];
  const fullOf = (name: string) => {
    const same = new Map(names.filter((n) => plain(n) === plain(name) || plain(n).endsWith(` ${plain(name)}`)).map((n) => [plain(n), n]));
    const longer = [...same.values()].filter((n) => plain(n) !== plain(name));
    return longer.length === 1 ? longer[0] : name;
  };
  const count = new Map<string, SeasonLeader>();
  for (const m of list)
    for (const n of m.names) {
      const name = fullOf(n);
      const key = plain(name);
      count.set(key, { name: count.get(key)?.name ?? name, games: (count.get(key)?.games ?? 0) + 1 });
    }
  return [...count.values()].sort((a, b) => b.games - a.games)[0];
}

export function realGameInfo(schedule: Record<string, RealGame[]>, game: RealResult): RealGameInfo {
  const after = realTable(schedule, game.day);
  const before = realTable(
    { [game.away]: schedule[game.away] ?? [], [game.home]: schedule[game.home] ?? [] },
    // The day before is enough: no team plays twice in a day.
    new Date(Date.parse(`${game.day}T12:00:00Z`) - 86400000).toISOString().slice(0, 10),
  );
  const row = (id: string, rival: string) => schedule[id]?.find((g) => g[0] === game.day && g[1] === rival);
  const side = (id: string, rival: string): RealGameSide => {
    const played = (schedule[id] ?? []).filter((g) => g[0] <= game.day && g[3] !== undefined && g[4] !== undefined);
    const marks = played.map(leadersOf);
    const of = (s: Stat) => marks.map((m) => m[s]).filter((m): m is Mark => Boolean(m));
    const mean = (i: 3 | 4) => (played.length ? played.reduce((n, g) => n + (g[i] ?? 0), 0) / played.length : 0);
    return {
      id,
      leaders: leadersOf(row(id, rival)),
      line: after.find((l) => l.id === id)!,
      streakBefore: before.find((l) => l.id === id)?.streak ?? '',
      pointsFor: mean(3),
      pointsAgainst: mean(4),
      played: played.length,
      season: Object.fromEntries(STATS.map((s) => [s, seasonLeader(of(s))])),
      high: of('pts').reduce<Mark | undefined>((best, m) => (!best || m.value > best.value ? m : best), undefined),
    };
  };
  const met = (schedule[game.away] ?? []).filter((g) => g[1] === game.home && g[0] <= game.day && g[3] !== undefined && g[4] !== undefined);
  const venue = row(game.home, game.away);
  return {
    away: side(game.away, game.home),
    home: side(game.home, game.away),
    arena: venue && detailOf(venue).v,
    attendance: venue && detailOf(venue).n,
    series: { away: met.filter((g) => g[3]! > g[4]!).length, home: met.filter((g) => g[3]! < g[4]!).length },
  };
}

/** The story of the game in one line, from the winner's side. */
export function realHeadline(game: RealResult, info: RealGameInfo, nameOf: (id: string) => string): Headline {
  const awayWon = game.awayPts > game.homePts;
  const [w, l] = awayWon ? [info.away, info.home] : [info.home, info.away];
  const margin = Math.abs(game.awayPts - game.homePts);
  const star = w.leaders.pts?.names.length === 1 ? w.leaders.pts : undefined;
  const vars = { me: nameOf(w.id), them: nameOf(l.id), p: star ? surname(star.names[0]) : '', pts: star?.value ?? 0, n: margin };
  const run = Number(w.line.streak.slice(1));
  const ended = l.streakBefore[0] === 'W' ? Number(l.streakBefore.slice(1)) : 0;
  if (star && star.value >= 35) return { text: margin <= 5 ? '{p} scores {pts} and {me} edge {them}' : '{p} scores {pts} and {me} beat {them}', vars };
  // Same line as the games of your save: «{them} end the winning streak of {me}».
  if (ended >= 5) return { text: '{them} end the {n}-game winning streak of {me}', vars: { me: vars.them, them: vars.me, n: ended } };
  if (margin >= 25) return { text: '{me} rout {them} by {n} points', vars };
  if (margin <= 3) return { text: margin === 1 ? '{me} beat {them} by a single point' : '{me} beat {them} by just {n} points', vars };
  if (run >= 5) return { text: '{me} beat {them} and make it {n} wins in a row', vars: { ...vars, n: run } };
  if (star && star.value >= 25) return { text: '{p} leads {me} past {them} with {pts} points', vars };
  return { text: awayWon ? '{me} win on the court of {them}' : '{me} beat {them} at home', vars };
}
