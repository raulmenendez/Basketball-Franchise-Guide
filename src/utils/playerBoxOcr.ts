import { type BoxScore, readBoxScore } from './boxScoreOcr';
import { type Box, matchTeam, type OcrWord, type PhotoReading, readPhoto, type TeamNames } from './photoOcr';

/**
 * The players' table of «Association Box Score»: one team per photo, a row per player and «Total»
 * below. The names of the columns say where each number goes, also in a tilted photo. What a number
 * can be is checked with the rest: the shots add up to the points, and the players to the total.
 */

const COLUMNS = ['min', 'pts', 'reb', 'ast', 'stl', 'blk', 'to', 'fg', 'three', 'ft', 'or', 'fls'] as const;
type Column = (typeof COLUMNS)[number];
const HEADS: [RegExp, Column][] = [
  [/^MIN$/, 'min'], [/PTS$/, 'pts'], [/^REB$/, 'reb'], [/^AST$/, 'ast'], [/^STL$/, 'stl'], [/^BLK$/, 'blk'],
  [/^T[O0]$/, 'to'], [/^FG$/, 'fg'], [/^3PT$/, 'three'], [/^FT$/, 'ft'], [/^[O0]R$/, 'or'], [/^F[LI]S$/, 'fls'],
];
const SHOTS: Column[] = ['fg', 'three', 'ft'];

export interface BoxPlayer {
  /** As the game writes it: «S. Gilgeous-Alexander» ('' when it was not read). */
  name: string;
  pts: number;
  reb?: number;
  ast?: number;
}

export interface TeamBox {
  box: BoxScore;
  /** The team of the table. */
  team?: string;
  /** Its totals; shots as «39/71». */
  totals: Partial<Record<Column, string>>;
  /** The players' points, when they add up to the total; rebounds and assists only when theirs do too. */
  players: BoxPlayer[];
}

const midX = (w: Box) => (w.x0 + w.x1) / 2;
const midY = (w: Box) => (w.y0 + w.y1) / 2;
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

/** Least squares of v = a + b·u. */
function fit(points: [u: number, v: number][]): { a: number; b: number } {
  const n = points.length;
  const [mu, mv] = [0, 1].map((i) => points.reduce((s, p) => s + p[i], 0) / n);
  const den = points.reduce((s, [u]) => s + (u - mu) ** 2, 0);
  const b = den ? points.reduce((s, [u, v]) => s + (u - mu) * (v - mv), 0) / den : 0;
  return { a: mv - b * mu, b };
}

type Votes = Map<string, number>;
const vote = (votes: Votes, value: string, weight: number) => votes.set(value, (votes.get(value) ?? 0) + weight);
const ranked = (votes: Votes | undefined) => [...(votes ?? [])].sort((a, b) => b[1] - a[1]);

/** What a word can be in that column, with how much it counts. The «11» of the game often comes out as «n». */
function readings(column: Column, text: string): [string, number][] {
  const raw = text.replace(/^[^\dA-Za-z©]+|[^\dA-Za-z©]+$/g, '');
  const digits = raw.replace(/1M|[nN]N?/g, '11').replace(/[oOD©]/g, '0').replace(/[Il]/g, '1');
  const weight = digits === raw ? 1 : 0.5;
  if (!SHOTS.includes(column)) return /^\d{1,3}$/.test(digits) ? [[String(Number(digits)), weight]] : [];
  const shot = (made: string, tried: string, w: number): [string, number][] =>
    made && tried && made.length <= 2 && Number(tried) < 150 && Number(made) <= Number(tried) && String(Number(tried)) === tried ? [[`${Number(made)}/${Number(tried)}`, w]] : [];
  const both = digits.match(/^(\d{1,2})[-–—~](\d{1,3})$/);
  if (both) return shot(both[1], both[2], weight);
  // The dash was lost: every way to split it.
  return /^\d{2,4}$/.test(digits) ? Array.from({ length: digits.length - 1 }, (_, i) => shot(digits.slice(0, i + 1), digits.slice(i + 1), weight * 0.6)).flat() : [];
}

interface Row {
  y: number;
  names: Votes;
  cells: Partial<Record<Column, Votes>>;
}

interface Heads {
  x: Record<Column, number>;
  y: number;
  slope: number;
  /** From one column to the next. */
  step: number;
}

/** Where each column is, from their names; the ones not read, by the others. */
function headsOf(passes: OcrWord[][]): Heads | null {
  const seen: { i: number; w: OcrWord }[] = passes.flat().flatMap((w) => {
    const hit = HEADS.find(([name]) => name.test(w.text));
    return hit ? [{ i: COLUMNS.indexOf(hit[1]), w }] : [];
  });
  if (new Set(seen.map(({ i }) => i)).size < 4) return null;
  const y = median(seen.map(({ w }) => midY(w)));
  const row = seen.filter(({ w }) => Math.abs(midY(w) - y) < 2.5 * (w.y1 - w.y0));
  if (new Set(row.map(({ i }) => i)).size < 4) return null;
  const line = fit(row.map(({ i, w }) => [i, midX(w)]));
  const tilt = fit(row.map(({ w }) => [midX(w), midY(w)]));
  const x = Object.fromEntries(
    COLUMNS.map((c, i) => {
      const own = row.filter((s) => s.i === i && Math.abs(midX(s.w) - line.a - line.b * i) < 0.4 * line.b).map(({ w }) => midX(w));
      return [c, own.length ? median(own) : line.a + line.b * i];
    }),
  ) as Record<Column, number>;
  return line.b > 0 ? { x, y: tilt.a + tilt.b * x.min, slope: tilt.b, step: line.b } : null;
}

/** The shape of the table in the photo: seen from one side, its rows and columns are not parallel. */
interface Shape {
  /** From a place in the straight table (x as in the names of the columns, y as in the first of them) to the photo. */
  at: (x: number, y: number) => [number, number];
  /** Height of the last row. */
  end: number;
}

function shapeOf(readingsOf: OcrWord[][][], heads: Heads): Shape {
  const { x, step } = heads;
  const lines = readingsOf.flat().flatMap((all) => {
    const words = all.filter((w) => midX(w) > x.min - 0.5 * step && midX(w) < x.fls + 0.5 * step && /\d/.test(w.text));
    if (words.length < 6) return [];
    const { a, b } = fit(words.map((w) => [midX(w), midY(w)]));
    const y = a + b * x.min;
    // Not the ticker of news below, nor a line made of two.
    const close = words.every((w) => Math.abs(midY(w) - a - b * midX(w)) < 0.2 * step);
    return close && y > heads.y + 0.25 * step && y < heads.y + 10 * step ? [{ words, y, b, total: all.some((w) => w.text === 'Total' && midX(w) > x.min - 3.5 * step) }] : [];
  });
  // Every row has its tilt, which changes little by little from the first to the last.
  const tilts: [number, number][] = [[heads.y, heads.slope], ...lines.map((l): [number, number] => [l.y, l.b])];
  const changes = tilts.flatMap(([y, b], i) => tilts.slice(i + 1).flatMap(([z, c]) => (Math.abs(z - y) > 2 * step ? [(c - b) / (z - y)] : [])));
  const change = changes.length > 5 ? median(changes) : 0;
  const base = median(tilts.map(([y, b]) => b - change * y));
  // And the columns lean more the lower they are.
  let [p, q] = [0, 0];
  for (let turn = 0; turn < 5; turn++) {
    const placedAt = lines.flatMap(({ words, y }) =>
      words.flatMap((w) => {
        const at = (midX(w) - (y - heads.y) * p) / (1 + (y - heads.y) * q);
        const c = COLUMNS.find((k) => Math.abs(x[k] - at) < 0.35 * step);
        return c && y > heads.y + step ? [[x[c], (midX(w) - x[c]) / (y - heads.y)] as [number, number]] : [];
      }),
    );
    if (placedAt.length < 20) break;
    ({ a: p, b: q } = fit(placedAt));
  }
  const totals = lines.filter((l) => l.total).map((l) => l.y);
  return {
    at: (px, y) => {
      const u = px + (y - heads.y) * (p + q * px);
      return [u, y + (base + change * y) * (u - x.min)];
    },
    end: totals.length ? median(totals) : Math.max(heads.y + 9.3 * step, ...lines.map((l) => l.y)),
  };
}

/** Pixels of the straight table for each one of the photo. */
const ZOOM = 1.6;

/** The table drawn straight, and where its first pixel is. */
async function straighten(file: Blob, { at }: Shape, box: Box): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { width, height } = bitmap;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  const from = ctx.getImageData(0, 0, width, height).data;
  const [w, h] = [Math.round((box.x1 - box.x0) * ZOOM), Math.round((box.y1 - box.y0) * ZOOM)];
  const out = new ImageData(w, h);
  for (let v = 0; v < h; v++)
    for (let u = 0; u < w; u++) {
      const [px, py] = at(box.x0 + u / ZOOM, box.y0 + v / ZOOM);
      const [ix, iy] = [Math.floor(px), Math.floor(py)];
      const o = (v * w + u) * 4;
      out.data[o + 3] = 255;
      if (ix < 0 || iy < 0 || ix >= width - 1 || iy >= height - 1) continue;
      const [fx, fy] = [px - ix, py - iy];
      const i = (iy * width + ix) * 4;
      for (let c = 0; c < 3; c++)
        out.data[o + c] = (from[i + c] * (1 - fx) + from[i + 4 + c] * fx) * (1 - fy) + (from[i + width * 4 + c] * (1 - fx) + from[i + width * 4 + 4 + c] * fx) * fy;
    }
  [canvas.width, canvas.height] = [w, h];
  ctx.putImageData(out, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png'));
}

/** Adds the words of a reading of the straight table to its rows. */
function addTo(rows: Row[], words: OcrWord[], heads: Heads, weight = 1) {
  const { x, step } = heads;
  const lines = new Map<Row, OcrWord[]>();
  for (const w of words) {
    const y = midY(w);
    if (y < heads.y + 0.25 * step || w.y1 - w.y0 > 0.6 * step) continue;
    let row = rows.find((r) => Math.abs(r.y - y) < 0.24 * step);
    // Only a number under a column starts a row.
    if (!row) {
      if (!/\d/.test(w.text) || midX(w) < x.min - 0.4 * step) continue;
      rows.push((row = { y, names: new Map(), cells: {} }));
    }
    lines.set(row, [...(lines.get(row) ?? []), w]);
  }
  for (const [row, list] of lines) {
    const name: OcrWord[] = [];
    for (const w of list.sort((a, b) => a.x0 - b.x0)) {
      if (midX(w) < x.min - 0.4 * step) name.push(w);
      const c = COLUMNS.find((k) => Math.abs(x[k] - midX(w)) < 0.45 * step);
      if (c) for (const [value, n] of readings(c, w.text)) vote((row.cells[c] ??= new Map()), value, n * weight);
    }
    // «S. Gilgeous-Alexander»: an initial and a surname, whatever comes before.
    const text = name.map((w) => w.text).join(' ');
    const m = text.match(/(?:^|[^\p{L}])([A-Z])\.\s?([A-Z][\p{L}'’-]+(?:\s(?:Jr|Sr|II|III|IV)\b\.?)?)/u);
    if (/\bTotal\b/i.test(text)) vote(row.names, 'Total', 1);
    else if (m) vote(row.names, `${m[1]}. ${m[2]}`, 1);
  }
  rows.sort((a, b) => a.y - b.y);
}

/** The numbers of a row that go together: the shots have to add up to the points. */
function settle(row: Row, points?: number): { cells: Partial<Record<Column, string>>; adds: boolean } {
  const top = (c: Column) => ranked(row.cells[c]).slice(0, 6);
  const cells = Object.fromEntries(COLUMNS.flatMap((c) => (top(c)[0] ? [[c, top(c)[0][0]]] : []))) as Partial<Record<Column, string>>;
  let best = 0;
  const made = (s: string) => s.split('/').map(Number);
  const pts: [string, number][] = points === undefined ? top('pts') : [[String(points), 1]];
  for (const [p, wp] of pts)
    for (const [fg, wf] of top('fg'))
      for (const [three, wt] of top('three'))
        for (const [ft, wl] of top('ft')) {
          const [[f, ft1], [t, tt], [l]] = [made(fg), made(three), made(ft)];
          if (2 * f + t + l !== Number(p) || t > f || tt > ft1) continue;
          const weight = wp + wf + wt + wl;
          if (weight > best) {
            best = weight;
            Object.assign(cells, { pts: p, fg, three, ft });
          }
        }
  if (points !== undefined) cells.pts = String(points);
  return { cells, adds: best > 0 };
}

/** The points of a player, backed by what the shots add up to. */
function pointsOf(row: Row): Votes {
  const votes: Votes = new Map(row.cells.pts);
  const { cells, adds } = settle(row);
  if (adds) vote(votes, cells.pts!, 2);
  return votes;
}

/** One value for each player, the best read ones that add up to the total. Null when only bad readings do. */
function adding(cells: Votes[], target: number | undefined): number[] | null {
  const best = cells.map((v) => ranked(v)[0]);
  if (!cells.length || best.some((v) => !v)) return null;
  if (target === undefined) return best.map(([v]) => Number(v));
  let sums = new Map<number, { n: number; list: number[] }>([[0, { n: 0, list: [] }]]);
  for (const votes of cells) {
    const next: typeof sums = new Map();
    for (const [sum, { n, list }] of sums)
      for (const [value, m] of ranked(votes).slice(0, 4)) {
        const s = sum + Number(value);
        if (s <= target && n + m > (next.get(s)?.n ?? -1)) next.set(s, { n: n + m, list: [...list, Number(value)] });
      }
    sums = next;
  }
  const found = sums.get(target);
  return found && found.n >= 0.85 * best.reduce((n, [, m]) => n + m, 0) ? found.list : null;
}

/** The table of a team, with the score of the game. Null when it is not that screen. */
export async function readTeamBoxPhoto(file: Blob, names: TeamNames[], onProgress?: (p: number) => void, first?: PhotoReading): Promise<TeamBox | null> {
  const start = await readBoxScore(file, names, (p) => onProgress?.(p * 0.5), first);
  if (!start) return null;
  const { box, lines } = start;
  const passes = lines.map((l) => l.flat());
  const none: TeamBox = { box, totals: {}, players: [] };
  const heads = headsOf(passes);
  if (!heads) return none;
  const { x, step, slope } = heads;
  const shape = shapeOf(lines, heads);
  const area = { x0: x.min - 3.2 * step, x1: x.fls + 0.55 * step, y0: heads.y - 0.35 * step, y1: shape.end + 0.4 * step };
  const table = await straighten(file, shape, area);
  const STEPS = 5;
  let done = 0;
  /** Reads a part of the straight table; words in its own places. */
  const read = async (part: Box, opts: Parameters<typeof readPhoto>[2] = {}) => {
    const toTable = (v: number, from: number) => (v - from) * ZOOM;
    const crop = { x0: toTable(part.x0, area.x0), x1: toTable(part.x1, area.x0), y0: toTable(part.y0, area.y0), y1: toTable(part.y1, area.y0) };
    const { words, toPhoto } = await readPhoto(table, (p) => onProgress?.(0.5 + (Math.min(STEPS, done + p) / STEPS) * 0.5), { crop, ...opts });
    done++;
    return words.map((w) => {
      const b = toPhoto(w);
      return { text: w.text, x0: area.x0 + b.x0 / ZOOM, x1: area.x0 + b.x1 / ZOOM, y0: area.y0 + b.y0 / ZOOM, y1: area.y0 + b.y1 / ZOOM };
    });
  };
  const rows: Row[] = [];
  const isTotal = (r: Row) => ranked(r.names)[0]?.[0] === 'Total' || Number(ranked(r.cells.min)[0]?.[0]) >= 200;
  addTo(rows, await read({ ...area, x0: x.min - 0.5 * step }), heads);
  addTo(rows, await read(area, { local: true }), heads);
  const last = rows.find(isTotal);
  if (last) {
    // The totals are what matters most: once more on their own.
    const strip = { ...area, x0: x.min - 0.5 * step, y0: last.y - 0.3 * step, y1: last.y + 0.3 * step };
    addTo(rows, await read(strip), heads);
    addTo(rows, await read(strip, { characters: '0123456789-' }), heads);
    // Two shots written too close, or a dash lost: one by one.
    if (!settle(last).adds)
      for (const c of SHOTS) addTo(rows, await read({ ...strip, x0: x[c] - 0.5 * step, x1: x[c] + 0.5 * step }, { characters: '0123456789-' }), heads);
  }
  // Names lost next to the numbers: one by one too.
  for (const r of rows.filter((o) => o.cells.pts && o.cells.fg && !o.names.size && o !== last).slice(0, 5))
    addTo(rows, await read({ ...area, x1: x.min - 0.4 * step, y0: r.y - 0.28 * step, y1: r.y + 0.28 * step }, { local: true }), heads);

  /* Whose table it is: its name above it, or else its points. */
  const two = names.filter((n) => n.id === box.away || n.id === box.home);
  const title = passes.map((words) => words.filter((w) => {
    const up = (heads.y + slope * (midX(w) - x.min) - midY(w)) / step;
    return up > 0.6 && up < 1.8 && midX(w) > x.min - 3 * step && midX(w) < x.blk;
  }).map((w) => w.text).join(' '));
  let team = title.map((s) => matchTeam(s, two)).find(Boolean) ?? undefined;
  const total = rows.find(isTotal);
  if (!team && total && box.score[0] !== box.score[1]) {
    const pts = ranked(total.cells.pts)[0]?.[0];
    team = pts === String(box.score[0]) ? box.away : pts === String(box.score[1]) ? box.home : undefined;
  }
  const side = team === undefined ? undefined : team === box.away ? 0 : 1;
  const points = side !== undefined && box.sure[side] ? box.score[side] : undefined;

  const list = rows.filter((r) => r !== total && (!total || r.y < total.y) && r.cells.pts && Object.keys(r.cells).length > 5);
  /** The value of each player in a column. */
  const valuesOf = (c: Column, target?: number) => adding(list.map((r) => (c === 'pts' ? pointsOf(r) : r.cells[c]) ?? new Map()), target);
  const wanted = (c: Column) => (c === 'pts' && points !== undefined ? points : total ? Number(ranked(total.cells[c])[0]?.[0]) : undefined);
  const LISTED = ['pts', 'reb', 'ast'] as const;
  // A column that does not add up is read again on its own. Without the totals (a long bench hides them) all of them are.
  const again = total ? LISTED.filter((c) => !valuesOf(c, wanted(c))) : COLUMNS.slice(1);
  for (const c of list.length ? again : [])
    addTo(rows, await read({ ...area, x0: x[c] - 0.5 * step, x1: x[c] + 0.5 * step, y0: list[0].y - 0.3 * step, y1: list[list.length - 1].y + 0.3 * step }, { characters: SHOTS.includes(c) ? '0123456789-' : '0123456789' }), heads, 1.5);
  onProgress?.(1);

  const pts = valuesOf('pts', wanted('pts'));
  const [reb, ast] = [valuesOf('reb', wanted('reb')), valuesOf('ast', wanted('ast'))];
  const known = total ? undefined : wanted('pts');
  const players = pts && (total || known !== undefined)
    ? list.map((r, i): BoxPlayer => ({ name: ranked(r.names)[0]?.[0] ?? '', pts: pts[i], ...(total && reb ? { reb: reb[i] } : {}), ...(total && ast ? { ast: ast[i] } : {}) }))
    : [];
  const settled = list.map((r, i) => settle(r, pts?.[i]).cells);
  /** What the players add up to in a column, as the game writes it. */
  const sum = (c: Column) => {
    const parts = settled.map((cells) => (cells[c] ?? '').split('/').map(Number));
    if (settled.some((cells) => cells[c] === undefined)) return undefined;
    return (SHOTS.includes(c) ? [0, 1] : [0]).map((k) => parts.reduce((n, v) => n + v[k], 0)).join('/');
  };
  if (!total) {
    // Everyone who scored is there: the rest adds up too, to look over.
    if (!players.length) return { ...none, team };
    const sums = Object.fromEntries(COLUMNS.slice(1).flatMap((c) => (sum(c) === undefined ? [] : [[c, sum(c)]]))) as TeamBox['totals'];
    return { box, team, totals: { ...sums, pts: String(known) }, players };
  }
  // What the players add up to backs one of the readings of the total.
  for (const c of COLUMNS.slice(1)) {
    const value = sum(c);
    if (value !== undefined && (SHOTS.includes(c) || total.cells[c]?.has(value))) vote((total.cells[c] ??= new Map()), value, 1.5);
  }
  return { box, team, totals: settle(total, points).cells, players };
}
