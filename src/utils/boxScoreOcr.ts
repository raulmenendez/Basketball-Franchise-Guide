import { matchTeam, OcrWord, PhotoReading, readPhoto, TeamNames } from './photoOcr';

/**
 * Reading «Association Box Score» of a game of your save: the visitors above and the home team below,
 * with the points of each quarter and the total between them. The names of the quarters say where the
 * rest is, also in a tilted photo, and the quarters have to add up to the total.
 */

export interface BoxScore {
  /** Missing when its name was not read. */
  away?: string;
  home?: string;
  /** Points of the visitors and of the home team; missing when they were not read. */
  score: [number | undefined, number | undefined];
  /** The quarters of each team add up to its total. */
  sure: [boolean, boolean];
  /** Points of each quarter (and overtime), the visitors' first. Only when they add up to the total. */
  quarters?: [number[], number[]];
  /** «Series Game 2»: which game of a playoff series it is. */
  game?: number;
}

const midX = (w: { x0: number; x1: number }) => (w.x0 + w.x1) / 2;
const midY = (w: { y0: number; y1: number }) => (w.y0 + w.y1) / 2;
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

/** Does a first reading look like it? The names of the quarters or the game of the series say it; its title alone may be a button of another screen. */
export const looksLikeBoxScore = (text: string): 'yes' | 'maybe' | null =>
  /\b2ND\s+3RD\s+4TH\b/.test(text) || /\bSeries\s+Game\s+[1-7]\b/i.test(text) ? 'yes' : /box\s*score/i.test(text) ? 'maybe' : null;

/** Words with their place in the photo itself, so that several readings go together. */
const placed = ({ words, toPhoto }: PhotoReading): OcrWord[] => words.map((w) => ({ text: w.text, ...toPhoto(w) }));
const placedLines = (reading: PhotoReading): OcrWord[][] => reading.lines.map(({ words }) => placed({ ...reading, words }));

interface Grid {
  /** Middle of the first quarter, and of the total. */
  first: number;
  total: number;
  /** From one quarter to the next. */
  step: number;
  /** Height of the row of names at each place. */
  yAt: (x: number) => number;
}

/** Where the quarters are, from their names. */
function gridOf(passes: OcrWord[][]): Grid | null {
  const names = passes.flat().flatMap((w) => {
    const m = w.text.match(/^([2-4])(ND|RD|TH)$/);
    return m ? [{ n: Number(m[1]), x: midX(w), y: midY(w), h: w.y1 - w.y0 }] : [];
  });
  const totals = passes.flat().filter((w) => w.text === 'TOTAL').map((w) => ({ n: 0, x: midX(w), y: midY(w), h: w.y1 - w.y0 }));
  const steps = names.flatMap((a) => names.flatMap((b) => (b.n > a.n && b.x > a.x ? [(b.x - a.x) / (b.n - a.n)] : [])));
  if (!steps.length) return null;
  const step = median(steps);
  const first = median(names.map((w) => w.x - (w.n - 1) * step));
  const row = median(names.map((w) => w.y));
  // Without its name, the total is right after the fourth quarter.
  const own = totals.filter((w) => Math.abs(w.y - row) < step * 0.4 && w.x > first + 3.5 * step);
  const total = own.length ? median(own.map((w) => w.x)) : first + 4 * step;
  const points = [...names, ...own];
  const slopes = points.flatMap((a) => points.flatMap((b) => (b.x - a.x > step * 1.5 ? [(b.y - a.y) / (b.x - a.x)] : [])));
  const slope = slopes.length ? median(slopes) : 0;
  const base = median(points.map((w) => w.y - slope * w.x));
  return { first, total, step, yAt: (x) => base + slope * x };
}

/** The total of a row: the one its quarters add up to, or the one most readings give. */
function totalOf(passes: OcrWord[][], grid: Grid, side: -1 | 1): { points?: number; sure: boolean; quarters?: number[] } {
  const { first, total, step, yAt } = grid;
  // Overtimes are more columns between the fourth quarter and the total.
  const columns = Math.max(4, Math.round((total - first) / step));
  const votes = Array.from({ length: columns + 1 }, () => new Map<number, number>());
  for (const words of passes)
    for (const w of words) {
      const text = w.text.replace(/^[^\d]+|[^\d]+$/g, '');
      if (!/^\d{1,3}$/.test(text)) continue;
      const down = ((midY(w) - yAt(midX(w))) * side) / step;
      if (down < 0.2 || down > 0.75) continue;
      const at = Math.abs(midX(w) - total) < step * 0.45 ? columns : Math.round((midX(w) - first) / step);
      const n = Number(text);
      if (at < 0 || at > columns || (at < columns && (Math.abs(midX(w) - first - at * step) > step * 0.4 || n > 70))) continue;
      votes[at].set(n, (votes[at].get(n) ?? 0) + 1);
    }
  const totals = [...votes[columns]].filter(([n]) => n >= 40 && n <= 220).sort((a, b) => b[1] - a[1]);
  // Every way of adding up the quarters as they were read, with how many readings back it.
  let sums = new Map<number, { n: number; list: number[] }>([[0, { n: 0, list: [] }]]);
  for (const quarter of votes.slice(0, columns)) {
    const next: typeof sums = new Map();
    for (const [sum, { n, list }] of sums)
      for (const [q, m] of quarter) if (n + m > (next.get(sum + q)?.n ?? -1)) next.set(sum + q, { n: n + m, list: [...list, q] });
    sums = next;
  }
  const agree = totals.filter(([n]) => sums.has(n)).sort((a, b) => b[1] + sums.get(b[0])!.n - a[1] - sums.get(a[0])!.n)[0];
  if (agree) return { points: agree[0], sure: true, quarters: sums.get(agree[0])!.list };
  // The total was not read, or not well: what the quarters give is worth a look.
  return { points: totals[0]?.[0] ?? [...sums].sort((a, b) => b[1].n - a[1].n).find(([n]) => n >= 40)?.[0], sure: false };
}

/** The name written in a part of the photo, among the teams. */
function teamIn(passes: OcrWord[][], names: TeamNames[], inside: (w: OcrWord) => boolean): string | undefined {
  const votes = new Map<string, number>();
  for (const words of passes) {
    const text = words.filter(inside).sort((a, b) => a.x0 - b.x0).map((w) => w.text).join(' ');
    const id = matchTeam(text, names);
    if (id) votes.set(id, (votes.get(id) ?? 0) + 1);
  }
  return [...votes].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Both teams, the final score and which game of the series it is. Null when it is not that screen. */
export const readBoxScorePhoto = async (file: Blob, names: TeamNames[], onProgress?: (p: number) => void, first?: PhotoReading): Promise<BoxScore | null> =>
  (await readBoxScore(file, names, onProgress, first))?.box ?? null;

/** The same with the lines of each reading of the whole photo, for who needs the rest of the screen. */
export async function readBoxScore(file: Blob, names: TeamNames[], onProgress?: (p: number) => void, first?: PhotoReading): Promise<{ box: BoxScore; lines: OcrWord[][][] } | null> {
  const STEPS = 4;
  let step = 0;
  const texts: string[] = [];
  const lines: OcrWord[][][] = [];
  const read = async (opts: Parameters<typeof readPhoto>[2] = {}) => {
    const reading = await readPhoto(file, (p) => onProgress?.(Math.min(1, (step + p) / STEPS)), opts);
    step++;
    texts.push(reading.text);
    if (!opts.crop) lines.push(placedLines(reading));
    return placed(reading);
  };
  if (first) {
    texts.push(first.text);
    lines.push(placedLines(first));
  }
  const passes = [first ? placed(first) : await read(), await read({ local: true })];
  let grid = gridOf(passes);
  if (!grid && texts.some((s) => looksLikeBoxScore(s) === 'yes')) {
    // A small photo: the left half of the screen, enlarged.
    const all = passes.flat();
    const [x0, x1] = [Math.min(...all.map((w) => w.x0)), Math.max(...all.map((w) => w.x1))];
    const [y0, y1] = [Math.min(...all.map((w) => w.y0)), Math.max(...all.map((w) => w.y1))];
    passes.push(await read({ crop: { x0, x1: x0 + (x1 - x0) * 0.45, y0: y0 + (y1 - y0) * 0.3, y1 } }));
    grid = gridOf(passes);
  }
  if (!grid) return null;
  // The points on their own, enlarged.
  const { first: x, total, step: w, yAt } = grid;
  const crop = { x0: x - 0.6 * w, x1: total + 0.6 * w, y0: Math.min(yAt(x), yAt(total)) - 0.75 * w, y1: Math.max(yAt(x), yAt(total)) + 0.75 * w };
  passes.push(await read({ crop }), await read({ crop, characters: '0123456789' }));
  onProgress?.(1);

  const [above, below] = [totalOf(passes, grid, -1), totalOf(passes, grid, 1)];
  const at = (from: number, to: number) => (o: OcrWord) => {
    const down = (midY(o) - yAt(midX(o))) / w;
    return down > from && down < to && midX(o) > x - w && midX(o) < total + w;
  };
  const away = teamIn(passes, names, at(-5.4, -3.8));
  const home = teamIn(passes, names, at(0.8, 1.8));
  const game = texts.flatMap((s) => s.match(/\bGame\s+([1-7])\b/i)?.[1] ?? [])[0];
  if (!away && !home) return null;
  const box: BoxScore = {
    away,
    home: home === away ? undefined : home,
    score: [above.points, below.points],
    sure: [above.sure, below.sure],
    ...(above.quarters && below.quarters ? { quarters: [above.quarters, below.quarters] } : {}),
    ...(game ? { game: Number(game) } : {}),
  };
  return { box, lines };
}
