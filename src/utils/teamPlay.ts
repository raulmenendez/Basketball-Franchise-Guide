import type { SeasonId } from '../types/nba';
import { addDays, postseasonStart, seasonMilestones } from './agenda';
import type { Game } from './gameDay';
import { StatKey, STATS, statPair } from './gameStats';

/**
 * How your team plays in your save: what goes with your wins and your losses, and what to try
 * (Agenda → Your game). The same as in the Hockey and Baseball apps.
 */

export interface PlayedGame {
  day: string;
  game: Game;
  /** You also played the day before. */
  tired: boolean;
}

/** Your regular-season games with a result, oldest first. */
export function playedGames(games: Record<string, Game>, team: string, season: SeasonId): PlayedGame[] {
  const from = seasonMilestones(season).find((m) => m.key === 'season')?.date ?? '';
  const end = postseasonStart(season);
  return Object.entries(games)
    .filter(([day, g]) => day >= from && day < end && g.result && g.rival !== team)
    .map(([day, game]) => ({ day, game, tired: addDays(day, -1) in games }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

export interface WinLoss {
  w: number;
  l: number;
}

export function winLossOf(list: PlayedGame[]): WinLoss {
  const w = list.filter((g) => g.game.result === 'W').length;
  return { w, l: list.length - w };
}

/** Stats worth comparing, each with something you can do about it. */
const COMPARED = ['fg', 'three', 'reb', 'oreb', 'ast', 'tov', 'paint', 'fastBreak', 'bench'] as const satisfies readonly StatKey[];
export type AdviceId = (typeof COMPARED)[number] | 'venue' | 'close' | 'rest';

export interface PlayAdvice {
  id: AdviceId;
  /** The first group is the one that usually does better; `reversed` when yours is the other way round. */
  groups: [WinLoss, WinLoss];
  reversed: boolean;
}

/** Fewer games than this on one side say nothing. */
const MIN_GROUP = 4;
/** How far apart both groups must be for the games they have: with few games, only a big gap counts. */
const MIN_WEIGHT = 1.2;
const SHOWN = 3;
/** Points of a close game. */
const CLOSE = 5;

/** What separates your good games from the bad ones, the clearest first. */
export function playAdvice(list: PlayedGame[]): PlayAdvice[] {
  const out: (PlayAdvice & { weight: number })[] = [];
  /** `side`: whether a game goes in the first group; undefined = in neither. `both`: worth telling also when it is the other way round. */
  const add = (id: AdviceId, side: (g: PlayedGame) => boolean | undefined, both = false) => {
    const groups: [WinLoss, WinLoss] = [winLossOf(list.filter((g) => side(g) === true)), winLossOf(list.filter((g) => side(g) === false))];
    const [n, m] = groups.map((r) => r.w + r.l);
    if (Math.min(n, m) < MIN_GROUP) return;
    const gap = groups[0].w / n - groups[1].w / m;
    const weight = Math.abs(gap) / Math.sqrt(0.25 * (1 / n + 1 / m));
    if (weight < MIN_WEIGHT || (gap < 0 && !both)) return;
    out.push({ id, groups, reversed: gap < 0, weight });
  };
  for (const key of COMPARED)
    add(key, ({ game }) => {
      const both = game.stats && statPair(game.stats, key);
      if (!both || both[0] === both[1]) return undefined;
      return both[0] > both[1] === !STATS[key].less;
    });
  add('venue', ({ game }) => !game.away, true);
  add('close', ({ game }) => (game.score ? Math.abs(game.score[0] - game.score[1]) > CLOSE : undefined));
  add('rest', (g) => !g.tired);
  return out
    .sort((a, b) => b.weight - a.weight)
    .slice(0, SHOWN)
    .map(({ weight: _weight, ...x }) => x);
}
