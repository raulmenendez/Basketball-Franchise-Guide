import { type Box, type OcrWord, type PhotoReading, readPhoto } from './photoOcr';

/**
 * The team stats of a game of your save, from the game's own screen: typed by hand or read from a
 * photo on the device. The reader does not depend on where things are: it looks for the name of
 * each stat and takes the number of each team in the same row.
 */

export const STAT_KEYS = ['fg', 'three', 'ft', 'reb', 'oreb', 'ast', 'stl', 'blk', 'tov', 'paint', 'fastBreak', 'secondChance', 'bench', 'fouls'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
/** Both numbers of each stat, yours first ('' = not known). Shots are «made/tried». */
export type GameStats = Partial<Record<StatKey, [string, string]>>;

interface StatDef {
  /** English source text, translated with t(). */
  label: string;
  ratio?: true;
  /** The lower, the better. */
  less?: true;
  /** How the screen may write it. */
  names: string[];
}

export const STATS: Record<StatKey, StatDef> = {
  fg: { label: 'Field goals', ratio: true, names: ['FIELD GOALS', 'FIELD GOALS MADE', 'FGM/FGA', 'FGM/A', 'FG'] },
  three: { label: 'Three-pointers', ratio: true, names: ['3 POINTERS', 'THREE POINTERS', '3 POINT FIELD GOALS', '3PT FIELD GOALS', '3 POINT FG', '3PT FG', '3PM/3PA', '3PM/A', '3PT', '3 POINTS'] },
  ft: { label: 'Free throws', ratio: true, names: ['FREE THROWS', 'FREE THROWS MADE', 'FTM/FTA', 'FTM/A', 'FT'] },
  reb: { label: 'Rebounds', names: ['REBOUNDS', 'TOTAL REBOUNDS', 'REB'] },
  oreb: { label: 'Offensive rebounds', names: ['OFFENSIVE REBOUNDS', 'OFF REBOUNDS', 'OFF REB', 'OREB'] },
  ast: { label: 'Team assists', names: ['ASSISTS', 'AST'] },
  stl: { label: 'Team steals', names: ['STEALS', 'STL'] },
  blk: { label: 'Blocks', names: ['BLOCKS', 'BLOCKED SHOTS', 'BLK'] },
  tov: { label: 'Turnovers', less: true, names: ['TURNOVERS', 'TOV'] },
  paint: { label: 'Points in the paint', names: ['POINTS IN THE PAINT', 'POINTS IN PAINT', 'PTS IN THE PAINT', 'PTS IN PAINT'] },
  fastBreak: { label: 'Fast break points', names: ['FAST BREAK POINTS', 'FASTBREAK PTS', 'FAST BREAK PTS'] },
  secondChance: { label: 'Second chance points', names: ['SECOND CHANCE POINTS', '2ND CHANCE POINTS', '2ND CHANCE PTS', 'SECOND CHANCE PTS'] },
  bench: { label: 'Bench points', names: ['BENCH POINTS', 'BENCH PTS'] },
  fouls: { label: 'Fouls', less: true, names: ['FOULS', 'TEAM FOULS', 'PERSONAL FOULS'] },
};

/** Written as the game does, or undefined when it cannot be that stat. */
export function cleanStat(key: StatKey, text: string): string | undefined {
  const s = text.replace(/\s/g, '');
  if (!STATS[key].ratio) return /^\d{1,3}$/.test(s) ? String(Number(s)) : undefined;
  const m = s.match(/^(\d{1,3})[/-](\d{1,3})$/);
  return m && Number(m[1]) <= Number(m[2]) ? `${Number(m[1])}/${Number(m[2])}` : undefined;
}

/** Only what is well written; undefined when nothing is. */
export function cleanStats(stats: GameStats): GameStats | undefined {
  const out: GameStats = {};
  for (const key of STAT_KEYS) {
    const both = stats[key]?.map((x) => cleanStat(key, x) ?? '') as [string, string] | undefined;
    if (both?.some(Boolean)) out[key] = both;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Made and tried of a shot. */
export function shotOf(text: string): { made: number; tried: number } | undefined {
  const [made, tried] = text.split('/').map(Number);
  return text && tried > 0 ? { made, tried } : undefined;
}

/** The numbers of a stat to compare both teams: shots by their %. Undefined when one is not known. */
export function statPair(stats: GameStats, key: StatKey): [number, number] | undefined {
  const both = stats[key];
  if (!both?.[0] || !both[1]) return undefined;
  if (!STATS[key].ratio) return [Number(both[0]), Number(both[1])];
  const [a, b] = both.map(shotOf);
  return a && b ? [(a.made / a.tried) * 100, (b.made / b.tried) * 100] : undefined;
}

/** Points that the shots of a side add up to (undefined unless the three kinds are known). */
export function pointsOf(stats: GameStats, side: 0 | 1): number | undefined {
  const [fg, three, ft] = (['fg', 'three', 'ft'] as const).map((k) => cleanStat(k, stats[k]?.[side] ?? '')?.split('/').map(Number)[0]);
  return fg === undefined || three === undefined || ft === undefined ? undefined : fg * 2 + three + ft;
}

export const swapSides = (stats: GameStats): GameStats =>
  Object.fromEntries(Object.entries(stats).map(([k, [a, b]]) => [k, [b, a]])) as GameStats;

/* Reading the photo ----------------------------------------------------- */

const squash = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

function dist(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

type Named = StatKey | 'dreb';
const NAMES: { key: Named; name: string }[] = [
  ...STAT_KEYS.flatMap((key) => STATS[key].names.map((n) => ({ key: key as Named, name: squash(n) }))),
  ...['DEFENSIVE REBOUNDS', 'DEF REBOUNDS', 'DEF REB', 'DREB'].map((n) => ({ key: 'dreb' as const, name: squash(n) })),
].sort((a, b) => b.name.length - a.name.length);
/** Rows that look like one of ours and are not. */
const OTHERS = ['POINTS OFF TURNOVERS', 'PTS OFF TURNOVERS', 'TECHNICAL FOULS', 'FLAGRANT FOULS', 'FOULS REMAINING'].map(squash);

const near = (a: string, b: string) => a === b || (b.length >= 6 && Math.abs(a.length - b.length) <= 2 && dist(a, b) <= Math.floor(b.length / 6));

const midY = (w: Box) => (w.y0 + w.y1) / 2;
const midX = (w: Box) => (w.x0 + w.x1) / 2;
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const around = (list: Box[]): Box => ({
  x0: Math.min(...list.map((w) => w.x0)),
  y0: Math.min(...list.map((w) => w.y0)),
  x1: Math.max(...list.map((w) => w.x1)),
  y1: Math.max(...list.map((w) => w.y1)),
});

/** Words written together: next to each other and on the same height. */
function phrasesOf(words: OcrWord[]): OcrWord[][] {
  const out: OcrWord[][] = [];
  for (const w of [...words].sort((a, b) => a.x0 - b.x0)) {
    const h = w.y1 - w.y0;
    const phrase = out.find((p) => {
      const last = p[p.length - 1];
      return w.x0 - last.x1 < 1.2 * h && w.x0 > last.x0 && Math.abs(midY(last) - midY(w)) < 0.6 * h;
    });
    if (phrase) phrase.push(w);
    else out.push([w]);
  }
  return out;
}

/** A row of the screen: the box of its name, and which stat it is (none: one we do not keep). */
interface StatRow {
  key?: Named;
  box: Box;
}

function rowIn(phrase: OcrWord[]): StatRow | null {
  const written = phrase.filter((w) => /[A-Za-z]{2}/.test(w.text) || /^[23]/.test(w.text));
  if (squash(phrase.map((w) => w.text).join('')).replace(/[0-9]/g, '').length < 2) return null;
  const other = { box: around(written.length ? written : phrase) };
  if (OTHERS.some((n) => near(squash(phrase.map((w) => w.text).join('')), n))) return other;
  let best: (StatRow & { size: number }) | undefined;
  for (let from = 0; from < phrase.length; from++)
    for (let to = from + 1; to <= Math.min(phrase.length, from + 6); to++) {
      const text = squash(phrase.slice(from, to).map((w) => w.text).join(''));
      if (!/[A-Z]/.test(text) || (best && text.length <= best.size)) continue;
      // «Field goal %» is another row.
      if (/%|PCT/i.test(phrase[to]?.text ?? '')) continue;
      // The closest one: «offensive» and «defensive» are only two letters apart.
      const hit = NAMES.filter((n) => near(text, n.name)).sort((a, b) => dist(text, a.name) - dist(text, b.name))[0];
      if (hit) best = { key: hit.key, box: around(phrase.slice(from, to)), size: text.length };
    }
  return best ?? other;
}

/** What a reading gives: our stats, and the defensive rebounds to work out the total. */
type Read = Partial<Record<Named, [string, string]>>;

interface Table {
  stats: Read;
  /** Rows with one of our stats. */
  named: number;
  /** How much the photo is tilted: pixels down for each one to the right. */
  slope: number;
  /** The two columns of numbers, when they were found. */
  columns: Box[];
  /** The words of the names. */
  names: OcrWord[];
}

/** Both numbers of every stat found, as they are on the screen: left and right. */
export function parseStatWords(words: OcrWord[]): Table {
  const isNumber = (w: OcrWord) => /^[(]?\d[\d/.,%)]*$/.test(w.text);
  // «3 POINTERS» starts with a number: it stays with its name as well.
  const phrases = phrasesOf(words);
  const all = phrases.flatMap((p) => rowIn(p) ?? []);
  const named = all.filter((r) => r.key).sort((a, b) => midY(a.box) - midY(b.box));
  const none: Table = { stats: {}, named: named.length, slope: 0, columns: [], names: [] };
  if (!named.length) return none;
  // A number misread as letters is not the name of a row: those are all in one column.
  const [from, to] = [median(named.map((r) => r.box.x0)), median(named.map((r) => r.box.x1))];
  const rows = all.filter((r) => r.key || (r.box.x0 < to && r.box.x1 > from));
  const tilts = phrases.flatMap((p) => {
    const text = p.filter((w) => /^[A-Za-z]{2,}$/.test(w.text));
    const [a, b] = [text[0], text[text.length - 1]];
    return text.length > 1 && b.x0 - a.x0 > 2 * (a.y1 - a.y0) ? [(midY(b) - midY(a)) / (midX(b) - midX(a))] : [];
  });
  const slope = tilts.length ? median(tilts) : 0;
  const gaps = named.slice(1).map((r, i) => midY(r.box) - midY(named[i].box)).filter((g) => g > 0);
  const tall = median(named.map((r) => r.box.y1 - r.box.y0));
  const room = Math.max(0.6 * tall, Math.min(1.2 * tall, 0.45 * (gaps.length ? median(gaps) : 2 * tall)));

  // Each number goes to the closest row, following the tilt.
  const inName = (w: OcrWord) => rows.some(({ box }) => midX(w) > box.x0 && midX(w) < box.x1 && midY(w) > box.y0 && midY(w) < box.y1);
  const numbers = words.filter((w) => isNumber(w) && !inName(w));
  let values = new Map<StatRow, OcrWord[]>();
  // From one side the rows are not parallel: their tilt changes from top to bottom, and the
  // numbers already placed tell how much.
  let tilt = (_y: number) => slope;
  for (let turn = 0; turn < 4; turn++) {
    values = new Map();
    const seen: [number, number][] = [];
    for (const w of numbers) {
      const off = (r: StatRow) => Math.abs(midY(w) - midY(r.box) - tilt(midY(r.box)) * (midX(w) - midX(r.box)));
      const row = rows.reduce((a, b) => (off(b) < off(a) ? b : a));
      if (off(row) >= room) continue;
      values.set(row, [...(values.get(row) ?? []), w]);
      const dx = midX(w) - midX(row.box);
      if (Math.abs(dx) > 3 * tall) seen.push([midY(row.box), (midY(w) - midY(row.box)) / dx]);
    }
    const changes = seen.flatMap(([y, a], i) => seen.slice(i + 1).flatMap(([z, b]) => (Math.abs(z - y) > 3 * tall ? [(b - a) / (z - y)] : [])));
    if (changes.length < 6) break;
    const change = median(changes);
    const base = median(seen.map(([y, a]) => a - change * y));
    tilt = (y) => base + change * y;
  }
  const found = new Map<Named, [string, string]>();
  const columns: [Box[], Box[]] = [[], []];
  for (const row of named) {
    const key = row.key!;
    if (found.has(key)) continue;
    const list = (values.get(row) ?? [])
      .flatMap((w) => {
        const value = cleanStat(key === 'dreb' ? 'reb' : key, w.text.replace(/[()|,;:]/g, ''));
        return value === undefined ? [] : [{ w, value }];
      })
      .sort((a, b) => a.w.x0 - b.w.x0);
    const left = list.filter(({ w }) => midX(w) < row.box.x0);
    const right = list.filter(({ w }) => midX(w) > row.box.x1);
    const both = left.length && right.length ? [left[left.length - 1], right[0]] : list.length === 2 ? list : null;
    if (both) {
      found.set(key, [both[0].value, both[1].value]);
      both.forEach(({ w }, i) => columns[i].push(w));
    } else {
      // Only one of the two was read: its side is known when the names are in the middle.
      if (left.length) found.set(key, [left[left.length - 1].value, '']);
      if (right.length === 1 && columns[0].some((c) => c.x1 < row.box.x0)) found.set(key, ['', right[0].value]);
    }
  }
  const [top, bottom] = [Math.min(...named.map((r) => r.box.y0)), Math.max(...named.map((r) => r.box.y1))];
  return {
    stats: Object.fromEntries(found) as Read,
    named: named.length,
    slope,
    columns: columns[0].length < 2 ? [] : columns.map((c) => ({ x0: median(c.map((w) => w.x0)) - 2.5 * tall, x1: median(c.map((w) => w.x1)) + 2.5 * tall, y0: top - tall, y1: bottom + tall })),
    names: words.filter(inName),
  };
}

/** The photo turned so that its rows are level. */
async function level(file: Blob, slope: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.atan(slope));
  ctx.drawImage(bitmap, -canvas.width / 2, -canvas.height / 2);
  bitmap.close?.();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/jpeg', 0.95));
}

/** The value most readings agree on for each number; level, the longest (a digit is lost more often than made up). */
function agree(reads: Read[]): GameStats {
  const out: GameStats = {};
  let def: [string, string] | undefined;
  for (const key of [...STAT_KEYS, 'dreb'] as const) {
    const pick = (i: 0 | 1) => {
      const votes = new Map<string, number>();
      for (const r of reads) if (r[key]?.[i]) votes.set(r[key]![i], (votes.get(r[key]![i]) ?? 0) + 1);
      return [...votes].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0] ?? '';
    };
    const both: [string, string] = [pick(0), pick(1)];
    if (key === 'dreb') def = both;
    else if (both.some(Boolean)) out[key] = both;
  }
  // Some screens only give the two kinds of rebounds.
  const off = out.oreb;
  if (!out.reb && off?.every(Boolean) && def?.every(Boolean)) out.reb = [String(Number(off[0]) + Number(def[0])), String(Number(off[1]) + Number(def[1]))];
  return out;
}

export interface ReadStats {
  stats: GameStats;
  found: number;
  /** The points of each side match your score, so the sides are certain. */
  sure: boolean;
}

/** Puts your side first: by the score when the shots add up to it, else the visitor is taken to be on the left. */
export function sideStats(read: GameStats, score: [number, number] | undefined, away: boolean): { stats: GameStats; sure: boolean } {
  const [left, right] = [pointsOf(read, 0), pointsOf(read, 1)];
  if (score && left !== undefined && right !== undefined) {
    if (left === score[0] && right === score[1]) return { stats: read, sure: true };
    if (left === score[1] && right === score[0]) return { stats: swapSides(read), sure: true };
  }
  return { stats: away ? read : swapSides(read), sure: false };
}

/** Words with their place in the photo itself, so that several readings go together. */
const placed = ({ words, toPhoto }: PhotoReading): OcrWord[] => words.map((w) => ({ text: w.text, ...toPhoto(w) }));

export async function readStatsPhoto(file: Blob, score: [number, number] | undefined, away: boolean, onProgress?: (p: number) => void): Promise<ReadStats> {
  const STEPS = 5;
  let step = 0;
  const read = async (image: Blob, opts: Parameters<typeof readPhoto>[2] = {}) => {
    const words = placed(await readPhoto(image, (p) => onProgress?.((step + p) / STEPS), opts));
    step++;
    return words;
  };
  const tables = [parseStatWords(await read(file))];
  let image = file;
  if (tables[0].named && Math.abs(tables[0].slope) > 0.008) {
    image = await level(file, tables[0].slope);
    tables[0] = parseStatWords(await read(image));
  }
  tables.push(parseStatWords(await read(image, { local: true })));
  if (!tables.some((x) => x.named >= 3)) tables.push(parseStatWords(await read(image, { threshold: 0.45, sparse: true })));
  // Then each column of numbers on its own, enlarged: it reads them much better.
  const guide = tables.reduce((a, b) => (b.columns.length && (!a.columns.length || b.named > a.named) ? b : a));
  const reads = tables.map((x) => x.stats);
  if (guide.columns.length) {
    const numbers: OcrWord[] = [];
    for (const crop of guide.columns) numbers.push(...(await read(image, { crop, characters: '0123456789/%.' })));
    const { stats } = parseStatWords([...guide.names, ...numbers]);
    reads.push(stats, stats);
  }
  onProgress?.(1);
  const stats = agree(reads);
  return { ...sideStats(stats, score, away), found: Object.keys(stats).length };
}
