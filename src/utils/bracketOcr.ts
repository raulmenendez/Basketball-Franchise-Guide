import { OcrWord, PhotoReading, readPhoto, readPrepared } from './photoOcr';
import { Conf, SEED_SLOTS } from './playoffs';

/**
 * Reading the playoff bracket from a photo of your save (MyNBA › Playoff Tree): one conference on
 * each side, the Finals in the middle. Read on the device with Tesseract, like the standings.
 *
 * The screen is always laid out the same, so the first-round labels («(3) OKC», «ATL (4)») are
 * enough to work out where every box is, also in a tilted photo. Each box is then cut out,
 * straightened and read on its own: the team in one place, its wins in another.
 */

/** A team of the season and the short names the game may show for it. */
export interface TeamCodes {
  id: string;
  conf: Conf;
  codes: string[];
}

/** Short names of the game by city (and the ones of the teams that moved). */
const CITY_CODES: Record<string, string[]> = {
  'San Antonio': ['SA', 'SAS'],
  'Golden State': ['GS', 'GSW'],
  'New York': ['NY', 'NYK'],
  'New Orleans': ['NO', 'NOP', 'NOH'],
  'New Jersey': ['NJ', 'NJN'],
  Brooklyn: ['BKN', 'BRK'],
  Phoenix: ['PHX', 'PHO'],
  Washington: ['WAS', 'WSH'],
  Charlotte: ['CHA', 'CHO', 'CHH'],
  Oklahoma: ['OKC'],
  'Oklahoma City': ['OKC'],
  'Kansas City': ['KC', 'KCK'],
  'San Diego': ['SD', 'SDC'],
  Utah: ['UTA', 'UTAH'],
};

/** Every short name of a team: from the city, and the ones the app already uses. */
export function codesFor(looks: { city: string; abbr: string }[]): string[] {
  const out = new Set<string>();
  for (const { city, abbr } of looks) {
    out.add(abbr.toUpperCase());
    const known = CITY_CODES[city];
    if (known) known.forEach((c) => out.add(c));
    else if (!/^(LA|Los Angeles)$/.test(city)) out.add(city.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase());
  }
  return [...out];
}

export interface BracketSide {
  /** Missing when the box is empty or its team could not be read. */
  teamId?: string;
  /** The short name was not read exactly: look at it. */
  doubtful?: boolean;
  /** Wins shown; missing when the box shows none, null when there is a number that was not read. */
  wins?: number | null;
}

export interface BracketReading {
  /** By series key, as in utils/playoffs.ts (W10… E30, F); only the ones the photo shows something of. */
  series: Record<string, [BracketSide, BracketSide]>;
  /** Teams of the first round, by seed (1 to 8; '' = not read). */
  seeds: Record<Conf, string[]>;
  /** First-round teams read. */
  found: number;
}

/* ------------------------------------------------------------------ */
/* Where every box is                                                   */
/* ------------------------------------------------------------------ */

/** Distances on the game's screen: between first-round series, and from the middle of a series to its boxes. */
const PITCH = 200.5;
const HALF = 43;
/** From a label's left edge on the left side to the one on the right side. */
const SPAN = 1596;

const slotV = (slot: number) => ((slot >> 1) - 1.5) * PITCH + (slot % 2 ? HALF : -HALF);

interface Label {
  side: 0 | 1;
  slot: number;
  x: number;
  y: number;
}

/** «(3) OKC» on the left, «ATL (4)» on the right: where they start and their seed. */
export function seedLabels(reading: Pick<PhotoReading, 'words' | 'toPhoto'>): Label[] {
  const out: Label[] = [];
  const add = (side: 0 | 1, seed: number, w: OcrWord, whole: OcrWord) => {
    const slot = SEED_SLOTS.indexOf(seed);
    if (slot < 0) return;
    const start = reading.toPhoto(w);
    const box = reading.toPhoto(whole);
    out.push({ side, slot, x: start.x0, y: (box.y0 + box.y1) / 2 });
  };
  const words = reading.words;
  words.forEach((w, i) => {
    const text = w.text.toUpperCase();
    const left = text.match(/^\W?([1-8])[)\]}YJ]?([A-Z0]{2,4})$/);
    const right = text.match(/^([A-Z0]{2,4})\W?([1-8])\W?$/);
    if (left && /\D[A-Z0]{2}/.test(text)) return add(0, Number(left[1]), w, w);
    if (right && /\(/.test(text)) return add(1, Number(right[2]), w, w);
    const next = words[i + 1];
    const h = w.y1 - w.y0;
    if (!next || Math.abs(next.y0 - w.y0) > h || next.x0 - w.x1 > h * 1.5 || next.x0 < w.x0) return;
    const after = next.text.toUpperCase();
    const seed = (s: string) => s.match(/^\(([1-8])\)?$/)?.[1] ?? s.match(/^\(?([1-8])\)$/)?.[1];
    if (seed(text) && /^[A-Z0]{2,4}$/.test(after)) add(0, Number(seed(text)), w, next);
    else if (/^[A-Z0]{2,4}$/.test(text) && seed(after)) add(1, Number(seed(after)), w, w);
  });
  return out;
}

/** Line of the labels of one side: x and y at each height of the screen. */
interface SideLine {
  x: [number, number];
  y: [number, number];
  used: number;
}

/** Least squares of value = a + b·v. */
function fitLine(pts: { v: number; value: number }[]): [number, number] {
  const n = pts.length;
  const mv = pts.reduce((s, p) => s + p.v, 0) / n;
  const mx = pts.reduce((s, p) => s + p.value, 0) / n;
  const den = pts.reduce((s, p) => s + (p.v - mv) ** 2, 0);
  const b = den ? pts.reduce((s, p) => s + (p.v - mv) * (p.value - mx), 0) / den : 0;
  return [mx - b * mv, b];
}

/** The line most labels of a side agree on (a misread seed or a stray word is left out). */
function sideLine(labels: Label[]): SideLine | null {
  const pts = labels.map((l) => ({ ...l, v: slotV(l.slot) }));
  let best: typeof pts = [];
  for (const a of pts)
    for (const b of pts) {
      if (b.v <= a.v) continue;
      const scale = (b.y - a.y) / (b.v - a.v);
      const lean = (b.x - a.x) / (b.v - a.v);
      if (scale <= 0 || Math.abs(lean) > scale * 0.35) continue;
      const fits = pts.filter(
        (p) => Math.abs(a.y + scale * (p.v - a.v) - p.y) < scale * 16 && Math.abs(a.x + lean * (p.v - a.v) - p.x) < scale * 24,
      );
      if (new Set(fits.map((p) => p.slot)).size > new Set(best.map((p) => p.slot)).size) best = fits;
    }
  const used = new Set(best.map((p) => p.slot)).size;
  if (used < 2) return null;
  return {
    x: fitLine(best.map((p) => ({ v: p.v, value: p.x }))),
    y: fitLine(best.map((p) => ({ v: p.v, value: p.y }))),
    used,
  };
}

/** From the game's screen (u: 0 at the labels of the left, 1 at the right ones; v: height) to the photo. */
type Place = (u: number, v: number) => [number, number];

export function placeBoxes(labels: Label[]): Place | null {
  const left = sideLine(labels.filter((l) => l.side === 0));
  const right = sideLine(labels.filter((l) => l.side === 1));
  if (!left || !right || left.used + right.used < 5) return null;
  // Both sides are seen at about the same size, and the screen is as wide as it should be.
  const size = (left.y[1] + right.y[1]) / 2;
  const width = right.x[0] - left.x[0];
  if (Math.max(left.y[1], right.y[1]) > size * 1.3 || width < size * SPAN * 0.7 || width > size * SPAN * 1.3) return null;
  // Seen from one side, the far half of the screen looks narrower: the nearer (bigger) side takes more room.
  const [wl, wr] = [right.y[1], left.y[1]];
  return (u, v) => {
    const at = (l: [number, number], r: [number, number]) =>
      ((l[0] + l[1] * v) * (1 - u) * wl + (r[0] + r[1] * v) * u * wr) / ((1 - u) * wl + u * wr);
    return [at(left.x, right.x), at(left.y, right.y)];
  };
}

interface Cell {
  key: string;
  k: 0 | 1;
  /** Across the screen, and its middle and half height. */
  label: [number, number];
  wins: [number, number];
  v: number;
  half: number;
  round: number;
  /** Side of the screen (0 left, 1 right); in the Finals, the one its team comes from. */
  side: 0 | 1;
  slot: number;
}

const u = (x: number) => (x - 166) / SPAN;

/** Every box of the bracket. The number of wins is on the outer edge, the logo on the inner one. */
function boxes(): Cell[] {
  const out: Cell[] = [];
  const across: Record<number, { wins: [number, number]; label: [number, number] }[]> = {
    1: [
      { wins: [102, 147], label: [150, 258] },
      { wins: [1864, 1908], label: [1757, 1862] },
    ],
    2: [
      { wins: [375, 421], label: [424, 531] },
      { wins: [1597, 1642], label: [1492, 1594] },
    ],
    3: [
      { wins: [492, 538], label: [541, 648] },
      { wins: [1482, 1526], label: [1375, 1478] },
    ],
  };
  for (const side of [0, 1] as const)
    for (const round of [1, 2, 3]) {
      const n = 4 >> (round - 1);
      for (let i = 0; i < n; i++)
        for (const k of [0, 1] as const) {
          const middle = ((i + 0.5) * (4 / n) - 2) * PITCH;
          const { wins, label } = across[round][side];
          out.push({
            key: `${side}${round}${i}`,
            k,
            round,
            side,
            slot: i * 2 + k,
            v: middle + (k ? HALF : -HALF),
            half: 40,
            wins: [u(wins[0]), u(wins[1])],
            label: [u(label[0]), u(label[1])],
          });
        }
    }
  for (const k of [0, 1] as const)
    out.push({ key: 'F', k, round: 4, side: k, slot: k, v: k ? 58 : -58, half: 54, wins: [u(856), u(918)], label: [u(922), u(1070)] });
  return out;
}

/* ------------------------------------------------------------------ */
/* Cutting the boxes out                                                */
/* ------------------------------------------------------------------ */

interface Grey {
  data: Uint8Array;
  w: number;
  h: number;
}

async function greyOf(file: Blob): Promise<Grey> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { width: w, height: h } = bitmap;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  const px = ctx.getImageData(0, 0, w, h).data;
  const data = new Uint8Array(w * h);
  for (let i = 0; i < data.length; i++) data[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
  return { data, w, h };
}

/** A piece of a box, straightened: 0 = as its background, 255 = as different as it gets. */
interface Patch {
  data: Uint8Array;
  w: number;
  h: number;
}

const PATCH_H = 96;

/** Cuts a piece out; null when there is nothing written on it. */
function cut(img: Grey, place: Place, [u0, u1]: [number, number], v: number, half: number, share = 1): Patch | null {
  const h = Math.round(PATCH_H * share);
  const w = Math.round((((u1 - u0) * SPAN) / (half * 2)) * PATCH_H);
  const raw = new Uint8Array(w * h);
  const hist = new Uint32Array(256);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x, y] = place(u0 + ((u1 - u0) * (i + 0.5)) / w, v + half * share * ((2 * (j + 0.5)) / h - 1));
      const x0 = Math.max(0, Math.min(img.w - 2, Math.floor(x)));
      const y0 = Math.max(0, Math.min(img.h - 2, Math.floor(y)));
      const fx = Math.max(0, Math.min(1, x - x0));
      const fy = Math.max(0, Math.min(1, y - y0));
      const at = y0 * img.w + x0;
      const top = img.data[at] * (1 - fx) + img.data[at + 1] * fx;
      const low = img.data[at + img.w] * (1 - fx) + img.data[at + img.w + 1] * fx;
      const g = Math.round(top * (1 - fy) + low * fy);
      raw[j * w + i] = g;
      hist[g]++;
    }
  // Most of the piece is background: white text on the team's colour, or dark on the selected one.
  let middle = 0;
  for (let acc = 0; (acc += hist[middle]) < (w * h) / 2; middle++);
  const diff = new Uint8Array(w * h);
  const spread = new Uint32Array(256);
  for (let i = 0; i < raw.length; i++) spread[(diff[i] = Math.abs(raw[i] - middle))]++;
  let top = 255;
  for (let acc = 0; top > 0 && (acc += spread[top]) < w * h * 0.02; top--);
  if (top < 45) return null;
  // The texture of the box is left out: only what stands out clearly stays.
  for (let i = 0; i < diff.length; i++) diff[i] = Math.max(0, Math.min(255, Math.round((diff[i] / top - 0.3) * 1.6 * 255)));
  return { data: diff, w, h };
}

/** The figure in the middle of a piece (borders and stray spots left out); null when there is none. */
function figure(p: Patch): Patch | null {
  const { w, h } = p;
  const seen = new Uint8Array(w * h);
  let best: { x0: number; y0: number; x1: number; y1: number; list: number[] } | null = null;
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || p.data[s] < 128) continue;
    const list = [s];
    seen[s] = 1;
    let [x0, y0, x1, y1] = [w, h, 0, 0];
    for (let q = 0; q < list.length; q++) {
      const x = list[q] % w;
      const y = (list[q] - x) / w;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (const [nx, ny] of [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ]) {
        const n = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[n] || p.data[n] < 128) continue;
        seen[n] = 1;
        list.push(n);
      }
    }
    const tall = y1 - y0 + 1;
    const middle = (y0 + y1) / 2;
    if (tall < h * 0.16 || tall > h * 0.75 || middle < h * 0.25 || middle > h * 0.75 || x1 - x0 > w * 0.85) continue;
    // An edge of the box, not a figure (the thinnest, the 1, is about half as wide as tall).
    if (x1 - x0 < tall * 0.25) continue;
    if (!best || list.length > best.list.length) best = { x0, y0, x1, y1, list };
  }
  if (!best) return null;
  // With a pixel around, so that the soft edge of the figure is kept.
  const [fx, fy] = [Math.max(0, best.x0 - 2), Math.max(0, best.y0 - 2)];
  const [fw, fh] = [Math.min(w, best.x1 + 3) - fx, Math.min(h, best.y1 + 3) - fy];
  const data = new Uint8Array(fw * fh);
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) data[y * fw + x] = p.data[(fy + y) * w + fx + x];
  return { data, w: fw, h: fh };
}

/** Puts pieces on a white sheet, dark on white, each at its place. */
async function sheetOf(list: { patch: Patch; x: number; y: number; w: number; h: number }[], w: number, h: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  for (const { patch, ...at } of list) {
    const one = document.createElement('canvas');
    one.width = patch.w;
    one.height = patch.h;
    const c = one.getContext('2d')!;
    const img = c.createImageData(patch.w, patch.h);
    for (let i = 0; i < patch.data.length; i++) {
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255 - patch.data[i];
      img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    ctx.drawImage(one, at.x, at.y, at.w, at.h);
  }
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png'));
}

/* ------------------------------------------------------------------ */
/* Reading them                                                         */
/* ------------------------------------------------------------------ */

/** Share of the height of a box where its text is (the rest has the border and the player's icon). */
const LABEL_HALF = 0.5;

interface LabelText {
  text: string;
  /** Where the text starts and its middle height, as a share of the piece. */
  x: number;
  y: number;
}

/** The text of each label, one per line of a sheet. */
async function readLabels(patches: (Patch | null)[], zoom: number): Promise<LabelText[]> {
  const line = Math.round(PATCH_H * LABEL_HALF * zoom) + 14;
  const list = patches.flatMap((patch, i) => (patch ? [{ patch, x: 20, y: i * line, w: patch.w * zoom, h: patch.h * zoom }] : []));
  if (!list.length) return patches.map(() => ({ text: '', x: 0, y: 0 }));
  const sheet = await sheetOf(list, 40 + Math.max(...list.map((p) => p.w)), patches.length * line);
  const words = await readPrepared(sheet, '()0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  return patches.map((patch, i) => {
    const own = words.filter((w) => Math.floor((w.y0 + w.y1) / 2 / line) === i).sort((a, b) => a.x0 - b.x0);
    if (!patch || !own.length) return { text: '', x: 0, y: 0 };
    const middle = (Math.min(...own.map((w) => w.y0)) + Math.max(...own.map((w) => w.y1))) / 2;
    return {
      text: own.map((w) => w.text).join(' '),
      x: (own[0].x0 - 20) / (patch.w * zoom),
      y: (middle - i * line) / (patch.h * zoom),
    };
  });
}

/** The number in each piece: undefined when there is none, null when it cannot be told. */
async function readWins(patches: (Patch | null)[]): Promise<(number | null | undefined)[]> {
  const figures = patches.map((p) => p && figure(p));
  const read = figures.map((): number[] => []);
  if (!figures.some(Boolean)) return figures.map(() => undefined);
  // Alone and three in a row: each way misses some that the other reads.
  for (const [times, height] of [
    [3, 44],
    [1, 44],
    [3, 60],
  ]) {
    const line = height + 40;
    const list = figures.flatMap((patch, i) => {
      if (!patch) return [];
      const w = (patch.w * height) / patch.h;
      return Array.from({ length: times }, (_, n) => ({ patch, x: 30 + n * (height * 0.95), y: i * line + 20, w, h: height }));
    });
    const words = await readPrepared(await sheetOf(list, 60 + height * 3, figures.length * line), '01234');
    figures.forEach((f, i) => {
      if (!f) return;
      const digits = words
        .filter((w) => Math.floor((w.y0 + w.y1) / 2 / line) === i)
        .map((w) => w.text.replace(/\D/g, ''))
        .join('');
      for (const d of digits.slice(0, times)) read[i].push(Number(d));
    });
  }
  return figures.map((f, i) => {
    if (!f) return undefined;
    const votes = [...new Set(read[i])].map((d) => ({ d, n: read[i].filter((x) => x === d).length })).sort((a, b) => b.n - a.n);
    return votes.length && votes[0].n > read[i].length / 2 ? votes[0].d : null;
  });
}

function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** The short name in a label, without the seed: «(3) 0KC» → «OKC». */
const codeIn = (text: string) =>
  text
    .toUpperCase()
    .replace(/\s/g, '')
    .replace(/^\(?[1-8]?\)/, '')
    .replace(/\([1-8]?\)?$/, '')
    .replace(/^[1-8](?=[A-Z0]{2})/, '')
    .replace(/0/g, 'O')
    .replace(/1/g, 'I')
    .replace(/5/g, 'S')
    .replace(/8/g, 'B')
    .replace(/[^A-Z]/g, '');

/** The seed in a label: «(3) OKC» → 3. */
const seedIn = (text: string): number | undefined => {
  const m = text.match(/\(([1-8])\)?|([1-8])\)/);
  return m ? Number(m[1] ?? m[2]) : undefined;
};

/** How far a label, as read each time, is from the short names of a team (Infinity: not that team). */
function offBy(texts: string[], team: TeamCodes): number {
  const codes = texts.map(codeIn).filter((code) => code.length >= 2);
  return Math.min(Infinity, ...codes.flatMap((code) => team.codes.map((c) => distance(code, c))));
}

/** Teams of a group of boxes, each at most once: the exact ones first, then those one letter away. */
function assign(texts: string[][], candidates: TeamCodes[]): ({ id: string; exact: boolean } | null)[] {
  const out: ({ id: string; exact: boolean } | null)[] = texts.map(() => null);
  const taken = new Set<string>();
  for (const limit of [0, 1])
    texts.forEach((text, i) => {
      if (out[i]) return;
      const near = candidates.filter((c) => !taken.has(c.id) && offBy(text, c) <= limit);
      if (near.length !== 1) return;
      out[i] = { id: near[0].id, exact: limit === 0 };
      taken.add(near[0].id);
    });
  return out;
}

/** What the first readings of a photo say about it being the bracket. */
export const bracketClues = (reading: PhotoReading): boolean =>
  seedLabels(reading).length >= 2 || /play\s?offs?\b|(first round|semi-?finals|finals)\W+game/i.test(reading.text);

/**
 * Reads a photo of the bracket; null when it is not one (or its boxes cannot be found).
 * `need`: wins that decide a series of each round.
 */
export async function readBracketPhoto(
  file: Blob,
  teams: TeamCodes[],
  need: (round: number) => number,
  onProgress?: (p: number) => void,
): Promise<BracketReading | null> {
  const labels: Label[] = [];
  const cells = boxes();
  const firstRound = cells.filter((c) => c.round === 1);
  let img: Grey | null = null;
  let best: { place: Place; found: number } | null = null;

  const found = () => best?.found ?? 0;

  /** Tries the boxes where the labels say: how many first-round teams are there (and their labels, to fit it better). */
  const tryPlace = async (place: Place) => {
    img ??= await greyOf(file);
    const read = await readLabels(
      firstRound.map((c) => cut(img!, place, c.label, c.v, c.half, LABEL_HALF)),
      1,
    );
    const hits = firstRound.filter((c, i) => {
      const seed = seedIn(read[i].text);
      return seed === SEED_SLOTS[c.slot] || teams.some((x) => offBy([read[i].text], x) === 0);
    }).length;
    const seen = firstRound.flatMap((c, i): Label[] => {
      const slot = SEED_SLOTS.indexOf(seedIn(read[i].text) ?? 0);
      if (slot < 0) return [];
      const [x, y] = place(c.label[0] + (c.label[1] - c.label[0]) * read[i].x, c.v + c.half * LABEL_HALF * (2 * read[i].y - 1));
      return [{ side: c.side, slot, x, y }];
    });
    if (!best || hits >= best.found) best = { place, found: hits };
    return seen;
  };

  // Each contrast reads some labels better; most photos need just the first.
  const side = (x0: number, x1: number) => (w: number, h: number) => ({ x0: w * x0, x1: w * x1, y0: h * 0.2, y1: h * 0.95 });
  const passes: { threshold?: number; local?: boolean; crop?: ReturnType<typeof side> }[] = [
    { threshold: 0.35 },
    { threshold: 0.25 },
    { local: true },
    // Blurry photos: each side on its own, enlarged.
    { local: true, crop: side(0, 0.35) },
    { local: true, crop: side(0.65, 1) },
    { threshold: 0.35, crop: side(0, 0.35) },
    { threshold: 0.35, crop: side(0.65, 1) },
  ];
  let size = { width: 0, height: 0 };
  let named = false;
  for (const [i, { crop, ...opts }] of passes.entries()) {
    const reading = await readPhoto(file, (p) => onProgress?.(((i + p) / passes.length) * 0.8), {
      sparse: true,
      ...opts,
      ...(crop ? { crop: crop(size.width, size.height) } : {}),
    });
    size = reading;
    named ||= bracketClues(reading);
    labels.push(...seedLabels(reading));
    const rough = placeBoxes(labels);
    if (rough) {
      // With the labels read in their boxes the fit gets better: it is done again from them.
      let next: Place | null = rough;
      for (let n = 0; n < 3 && next && found() < 16; n++) next = placeBoxes(await tryPlace(next));
    }
    if (found() >= 15) break;
    // Nothing of the bracket in two readings: another screen.
    if (i === 1 && !named && !labels.length) return null;
  }
  const chosen = best as { place: Place; found: number } | null;
  if (!chosen || !img) return null;
  onProgress?.(0.85);

  const at = chosen.place;
  const photo: Grey = img;
  const patches = cells.map((c) => cut(photo, at, c.label, c.v, c.half, LABEL_HALF));
  const texts: string[][] = cells.map(() => []);
  for (const zoom of [1, 1.4]) (await readLabels(patches, zoom)).forEach(({ text }, i) => texts[i].push(text));
  onProgress?.(0.92);
  const wins = await readWins(cells.map((c) => cut(photo, at, c.wins, c.v, c.half)));

  // Which conference is on each side: the one most of its teams are from.
  const first = (side: 0 | 1) => cells.flatMap((c, i) => (c.round === 1 && c.side === side ? [i] : []));
  const score = (side: 0 | 1, conf: Conf) => first(side).filter((i) => teams.some((x) => x.conf === conf && offBy(texts[i], x) === 0)).length;
  const west: 0 | 1 = score(0, 'W') + score(1, 'E') >= score(1, 'W') + score(0, 'E') ? 0 : 1;
  const confOf = (side: 0 | 1): Conf => (side === west ? 'W' : 'E');

  const team: ({ id: string; exact: boolean } | null)[] = cells.map(() => null);
  const seeds: Record<Conf, string[]> = { W: Array(8).fill(''), E: Array(8).fill('') };
  for (const side of [0, 1] as const) {
    const conf = confOf(side);
    const list = first(side);
    assign(
      list.map((i) => texts[i]),
      teams.filter((x) => x.conf === conf),
    ).forEach((found, n) => {
      team[list[n]] = found;
      if (found) seeds[conf][SEED_SLOTS[n] - 1] = found.id;
    });
  }
  // The next rounds can only have the teams of the two series before.
  const isAt = (round: number, side: 0 | 1, slot: number) => cells.findIndex((c) => c.round === round && c.side === side && c.slot === slot);
  const before = (c: Cell): string[] => {
    if (c.round === 1) return [];
    const from = c.round === 4 ? [isAt(3, c.side, 0), isAt(3, c.side, 1)] : [isAt(c.round - 1, c.side, c.slot * 2), isAt(c.round - 1, c.side, c.slot * 2 + 1)];
    return from.flatMap((i) => (team[i] ? [team[i]!.id] : before(cells[i])));
  };
  for (const round of [2, 3, 4])
    cells.forEach((c, i) => {
      if (c.round !== round) return;
      const ids = before(c);
      team[i] = assign([texts[i]], teams.filter((x) => ids.includes(x.id)))[0];
    });

  const series: BracketReading['series'] = {};
  cells.forEach((c, i) => {
    const key = c.round === 4 ? 'F' : `${confOf(c.side)}${c.key.slice(1)}`;
    const limit = need(c.round);
    const n = wins[i];
    // The Finals go West first, like in the app.
    const k = c.round === 4 ? (confOf(c.side) === 'W' ? 0 : 1) : c.k;
    const side: BracketSide = {
      ...(team[i] ? { teamId: team[i]!.id } : {}),
      ...(team[i] && !team[i]!.exact ? { doubtful: true } : {}),
      ...(n === undefined ? {} : { wins: n !== null && n <= limit ? n : null }),
    };
    if (!team[i] && texts[i].every((x) => codeIn(x).length < 2) && n === undefined) return;
    (series[key] ??= [{}, {}])[k] = side;
  });
  onProgress?.(1);
  const count = [...seeds.W, ...seeds.E].filter(Boolean).length;
  if (count < 6) return null;
  return { series, seeds, found: count };
}
