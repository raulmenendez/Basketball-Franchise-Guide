import { type GameStats, type StatKey } from './gameStats';
import type { BoxPlayer, TeamBox } from './playerBoxOcr';

/** What the Box Score tells besides the team stats: the quarters and the best players. Yours first. */
export interface GameBox {
  /** Points of each quarter, and of each overtime after them. */
  quarters?: [number[], number[]];
  /** Who stood out in each team, top scorer first ([] = not known). */
  players?: [BoxPlayer[], BoxPlayer[]];
}

export const swapBox = ({ quarters: q, players: p }: GameBox): GameBox => ({ ...(q ? { quarters: [q[1], q[0]] } : {}), ...(p ? { players: [p[1], p[0]] } : {}) });

/** What to keep of a game: undefined when there is nothing. */
export const cleanBox = ({ quarters, players }: GameBox): GameBox | undefined =>
  quarters || players?.some((x) => x.length) ? { ...(quarters ? { quarters } : {}), ...(players?.some((x) => x.length) ? { players: [tidy(players[0]), tidy(players[1])] } : {}) } : undefined;
const tidy = (list: BoxPlayer[]) => list.map((p) => ({ ...p, name: p.name.trim() }));

const total = (list: number[]) => list.reduce((a, b) => a + b, 0);
/** The quarters, only while they add up to the score you have noted. */
export const quartersOf = (box: GameBox | undefined, score: [number, number] | undefined) =>
  box?.quarters && score && total(box.quarters[0]) === score[0] && total(box.quarters[1]) === score[1] ? box.quarters : undefined;

/** Points, rebounds and assists in two figures: at least two of them. */
export const doubles = (p: BoxPlayer) => [p.pts, p.reb ?? 0, p.ast ?? 0].filter((n) => n >= 10).length;

/** The three top scorers, the best in rebounds and in assists, and every double-double. */
export function standouts(players: BoxPlayer[]): BoxPlayer[] {
  const sorted = [...players].sort((a, b) => b.pts - a.pts || (b.reb ?? 0) + (b.ast ?? 0) - (a.reb ?? 0) - (a.ast ?? 0));
  const best = (key: 'reb' | 'ast') => sorted.reduce<BoxPlayer | undefined>((a, b) => ((b[key] ?? 0) > (a?.[key] ?? 0) ? b : a), undefined);
  const [reb, ast] = [best('reb'), best('ast')];
  return sorted.filter((p, i) => i < 3 || p === reb || p === ast || doubles(p) >= 2);
}

/** Which of our stats each column of the table is. */
const COLUMN: Partial<Record<StatKey, keyof TeamBox['totals']>> = { fg: 'fg', three: 'three', ft: 'ft', reb: 'reb', oreb: 'or', ast: 'ast', stl: 'stl', blk: 'blk', tov: 'to', fouls: 'fls' };
/** The stats with the totals of a table on its side. */
export function withTotals(stats: GameStats, totals: TeamBox['totals'], side: 0 | 1): GameStats {
  const out = { ...stats };
  for (const [key, column] of Object.entries(COLUMN) as [StatKey, keyof TeamBox['totals']][]) {
    const value = totals[column];
    if (value === undefined) continue;
    const both: [string, string] = [...(out[key] ?? ['', ''])];
    both[side] = value;
    out[key] = both;
  }
  return out;
}

const squash = (s: string) => s.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');

function dist(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** «S. Mamukelashvilf» → the player of the roster with that initial and surname; as it was read when nobody fits. */
export function rosterName(read: string, roster: string[]): string {
  const m = read.match(/^\s*(\p{L})[\p{L}'’]*[.\s]+(.+)$/u);
  if (!m) return read;
  const [initial, surname] = [squash(m[1]), squash(m[2])];
  const near = roster
    .flatMap((name) => {
      const space = name.indexOf(' ');
      if (space < 0 || squash(name)[0] !== initial) return [];
      const theirs = squash(name.slice(space));
      const d = dist(surname, theirs);
      return d <= Math.floor(theirs.length * 0.3) ? [{ name, d }] : [];
    })
    .sort((a, b) => a.d - b.d);
  return near.length && near[0].d !== near[1]?.d ? near[0].name : read;
}
