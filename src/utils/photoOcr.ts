import { CalendarSquare, readCalendarSquares } from './calendarSquares';
import type { WL } from './standings';

/**
 * Reading the standings from a photo of your save (MyNBA › Standings, or the Playoff Picture of
 * the Overview). The photo is read on the device with Tesseract (OCR); nothing is uploaded.
 * The text is then matched line by line: a team name, its W-L and, when it is there, its PCT.
 * The PCT checks the W-L (and fixes it when one digit was misread).
 */

export interface TeamNames {
  id: string;
  /** Names the game may show for the team: "Trail Blazers", "Portland Trail Blazers"... */
  names: string[];
}

export type ReadStatus =
  /** W-L agrees with the PCT read beside it. */
  | 'ok'
  /** No PCT to check it with, but the number of games looks right. */
  | 'unchecked'
  /** Something does not add up: look at it (with a suggestion when there is one). */
  | 'check';

export interface ReadRow {
  teamId: string;
  wl: WL;
  status: ReadStatus;
  /** A W-L that does agree with the PCT, one digit away from what was read. */
  suggestion?: WL;
  /** PCT as read (0–1000), when there was one. */
  pct?: number;
}

const letters = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Smallest edit distance between `needle` and any piece of `hay` (Sellers). */
function fuzzyFind(hay: string, needle: string): number {
  const m = needle.length;
  let prev = new Array(m + 1).fill(0).map((_, i) => i);
  let best = prev[m];
  for (let j = 1; j <= hay.length; j++) {
    const cur = [0];
    for (let i = 1; i <= m; i++) {
      const cost = needle[i - 1] === hay[j - 1] ? 0 : 1;
      cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + cost);
    }
    best = Math.min(best, cur[m]);
    prev = cur;
  }
  return best;
}

/** Which team a line of text is about (the longest name it contains; one typo allowed in long names). */
export function matchTeam(line: string, teams: TeamNames[]): string | null {
  const hay = letters(line);
  if (hay.length < 3) return null;
  let best: { id: string; len: number; dist: number } | null = null;
  for (const team of teams) {
    for (const name of team.names) {
      const needle = letters(name);
      if (needle.length < 3) continue;
      let dist = hay.includes(needle) ? 0 : Infinity;
      if (dist && needle.length >= 6) {
        const d = fuzzyFind(hay, needle);
        if (d <= (needle.length >= 10 ? 2 : 1)) dist = d;
      }
      if (dist === Infinity) continue;
      if (!best || dist < best.dist || (dist === best.dist && needle.length > best.len)) {
        best = { id: team.id, len: needle.length, dist };
      }
    }
  }
  return best?.id ?? null;
}

const pctOf = (w: number, l: number) => (w + l ? Math.round((1000 * w) / (w + l)) : 0);

/** W-L read as "41-19", "41~19" or, when the dash got lost, "4119". */
function wlCandidates(token: string): WL[] {
  const dashed = token.match(/^(\d{1,2})[-–—~_=:.](\d{1,2})$/);
  if (dashed) return [{ w: Number(dashed[1]), l: Number(dashed[2]) }];
  if (!/^\d{3,4}$/.test(token)) return [];
  const out: WL[] = [];
  for (let i = 1; i < token.length; i++) {
    const a = token.slice(0, i);
    const b = token.slice(i);
    if (a.length > 2 || b.length > 2) continue;
    out.push({ w: Number(a), l: Number(b) });
  }
  return out;
}

/** PCT read as ".683", "683", "1.000" (a stray letter in front of the digits is tolerated). */
function parsePct(token: string | undefined): number | undefined {
  if (!token) return undefined;
  if (/^1[.,]0{3}$/.test(token)) return 1000;
  const m = token.match(/^[^\d\s]?(\d{3})$/);
  if (m) return Number(m[1]);
  // ".475" often comes out as "AT5": the dot and the 4 as an A, the 7 as a T.
  const joined = token.match(/^\.?A([\dT])([\dT])$/);
  return joined ? Number(`4${joined[1]}${joined[2]}`.replace(/T/g, '7')) : undefined;
}

/** W-L one digit away from what was read whose PCT is the one read. */
function fixWithPct(raw: string, pct: number): WL[] {
  const digits = raw.replace(/\D/g, '');
  const seen = new Set<string>();
  const out: WL[] = [];
  const dashAt = raw.search(/\D/);
  for (let pos = 0; pos < digits.length; pos++) {
    for (let d = 0; d <= 9; d++) {
      const changed = digits.slice(0, pos) + d + digits.slice(pos + 1);
      const options =
        dashAt > 0
          ? [
              {
                w: Number(changed.slice(0, dashAt)),
                l: Number(changed.slice(dashAt)),
              },
            ]
          : wlCandidates(changed);
      for (const c of options) {
        const key = `${c.w}-${c.l}`;
        if (seen.has(key) || c.w + c.l === 0 || c.w + c.l > 82) continue;
        seen.add(key);
        if (pctOf(c.w, c.l) === pct) out.push(c);
      }
    }
  }
  return out;
}

const median = (xs: number[]) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

interface Raw {
  teamId: string;
  token: string;
  options: WL[];
  pct?: number;
}

/** Teams and their W-L found in the text of a photo, in the order they appear. */
export function parseStandingsText(text: string, teams: TeamNames[]): ReadRow[] {
  const raws: Raw[] = [];
  for (const line of text.split(/\r?\n/)) {
    const teamId = matchTeam(line.replace(/\d/g, ' '), teams) ?? matchTeam(line, teams);
    if (!teamId || raws.some((r) => r.teamId === teamId)) continue;
    const tokens = line.split(/\s+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i].replace(/^[^\d]+|[^\d]+$/g, '');
      const options = wlCandidates(token).filter((c) => c.w + c.l <= 82);
      if (!options.length) continue;
      raws.push({
        teamId,
        token,
        options,
        pct: parsePct(tokens[i + 1]?.replace(/[^\d.,a-zA-Z]/g, '')),
      });
      break;
    }
  }

  // Games played by the teams whose W-L the PCT confirmed: everyone is about there.
  const confirmed = raws.flatMap((r) => r.options.filter((c) => r.pct !== undefined && pctOf(c.w, c.l) === r.pct));
  const games = median(confirmed.map((c) => c.w + c.l)) ?? median(raws.map((r) => r.options[0].w + r.options[0].l));
  const nearGames = (c: WL) => games === undefined || Math.abs(c.w + c.l - games) <= 3;
  const closest = (list: WL[]) => [...list].sort((a, b) => Math.abs(a.w + a.l - (games ?? 0)) - Math.abs(b.w + b.l - (games ?? 0)))[0];

  return raws.map(({ teamId, token, options, pct }) => {
    if (pct !== undefined) {
      const agree = options.filter((c) => pctOf(c.w, c.l) === pct);
      if (agree.length) return { teamId, wl: closest(agree), status: 'ok', pct };
      const fixes = fixWithPct(token, pct).filter(nearGames);
      const read = closest(options);
      return {
        teamId,
        wl: read,
        status: 'check',
        pct,
        ...(fixes.length ? { suggestion: closest(fixes) } : {}),
      };
    }
    const read = closest(options);
    return {
      teamId,
      wl: read,
      status: nearGames(read) ? 'unchecked' : 'check',
    };
  });
}

/* ------------------------------------------------------------------ */
/* Reading the photo (browser only)                                     */
/* ------------------------------------------------------------------ */

/** A word read in the photo, with its box (in pixels of the prepared image). */
export interface OcrWord {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A line of the photo, with its words. */
export interface OcrLine {
  text: string;
  words: OcrWord[];
}

/** Part of a photo, in pixels of the photo itself. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface PhotoReading {
  text: string;
  words: OcrWord[];
  lines: OcrLine[];
  /** From pixels of the prepared image to pixels of the photo. */
  toPhoto: (b: Box) => Box;
  /** Size of the photo. */
  width: number;
  height: number;
}

interface ReadOptions {
  threshold?: number;
  sparse?: boolean;
  /** Read only this part of the photo, enlarged. */
  crop?: Box;
  /** Compare each pixel with what is around it: reads dark text on light squares too. */
  local?: boolean;
  /** Read only these characters (a column of numbers). */
  characters?: string;
}

interface OcrData {
  text: string;
  blocks?: { paragraphs: { lines: { words: { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }[] }[] }[] }[] | null;
}

type Worker = {
  setParameters: (params: Record<string, string>) => Promise<unknown>;
  recognize: (img: Blob, opts?: object, output?: { text?: boolean; blocks?: boolean }) => Promise<{ data: OcrData }>;
  terminate: () => Promise<unknown>;
};
let workerPromise: Promise<Worker> | null = null;
let progressListener: ((p: number) => void) | null = null;

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      // Served by the app itself (scripts/copy-ocr-assets.mjs), cached after the first use.
      const dir = new URL(`${import.meta.env.BASE_URL}ocr/`, window.location.href).href;
      const worker = await createWorker('eng', 1, {
        workerPath: `${dir}worker.min.js`,
        corePath: dir,
        langPath: dir.replace(/\/$/, ''),
        gzip: true,
        logger: (m: { status: string; progress: number }) => {
          if (!progressListener) return;
          // Loading the engine is the first half, reading the text the second.
          if (m.status === 'recognizing text') progressListener(0.5 + m.progress / 2);
          else progressListener(Math.min(0.5, m.progress / 2));
        },
      });
      return worker as unknown as Worker;
    })();
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  return workerPromise;
}

/** Average of the square of side 2r+1 around each pixel. */
function boxBlur(src: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const mid = new Float32Array(w * h);
  const out = new Uint8Array(w * h);
  const size = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = src[row] * (r + 1);
    for (let x = 1; x <= r; x++) sum += src[row + Math.min(x, w - 1)];
    for (let x = 0; x < w; x++) {
      mid[row + x] = sum / size;
      sum += src[row + Math.min(x + r + 1, w - 1)] - src[row + Math.max(x - r, 0)];
    }
  }
  // Row by row (not column by column): much faster on a phone.
  const sums = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    sums[x] = mid[x] * (r + 1);
    for (let y = 1; y <= r; y++) sums[x] += mid[Math.min(y, h - 1) * w + x];
  }
  for (let y = 0; y < h; y++) {
    const next = Math.min(y + r + 1, h - 1) * w;
    const old = Math.max(y - r, 0) * w;
    for (let x = 0; x < w; x++) {
      out[y * w + x] = sums[x] / size;
      sums[x] += mid[next + x] - mid[old + x];
    }
  }
  return out;
}

interface Prepared {
  image: Blob;
  toPhoto: PhotoReading['toPhoto'];
  width: number;
  height: number;
}

/**
 * Prepares a photo of the TV for the OCR: up to 2400 px wide, in grey, inverted (the game shows
 * light text on dark) and with the contrast stretched. With `threshold` (0–1, share of the
 * brightest grey), only the brightest pixels become black text on white: it keeps the white
 * letters of a busy screen (photos, logos behind) and drops the rest. `crop` and `local`: see
 * ReadOptions.
 */
async function prepare(file: Blob, { threshold, crop, local }: ReadOptions): Promise<Prepared> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  });
  const { width, height } = bitmap;
  const x0 = Math.max(0, Math.floor(crop?.x0 ?? 0));
  const y0 = Math.max(0, Math.floor(crop?.y0 ?? 0));
  const cw = Math.max(1, Math.min(width, Math.ceil(crop?.x1 ?? width)) - x0);
  const ch = Math.max(1, Math.min(height, Math.ceil(crop?.y1 ?? height)) - y0);
  const scale = Math.min(2400 / cw, 2400 / ch, crop ? 3 : 2);
  const w = Math.round(cw * scale);
  const h = Math.round(ch * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');
  if (crop) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, x0, y0, cw, ch, 0, 0, w, h);
  bitmap.close?.();
  const img = ctx.getImageData(0, 0, w, h);
  const px = img.data;
  const total = w * h;
  const grey = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    grey[i] = 255 - Math.round(0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]);
  }
  if (local) {
    const around = boxBlur(grey, w, h, Math.round(w / 60));
    for (let i = 0; i < total; i++) grey[i] = 255 - Math.abs(grey[i] - around[i]);
  }
  const hist = new Uint32Array(256);
  for (let i = 0; i < total; i++) hist[grey[i]]++;
  // Stretch between the 1st and 99th percentile.
  let lo = 0;
  let hi = 255;
  for (let acc = 0; lo < 255 && (acc += hist[lo]) < total * 0.01; lo++);
  for (let acc = 0; hi > 0 && (acc += hist[hi]) < total * 0.01; hi--);
  const span = Math.max(1, hi - lo);
  // Inverted grey: 0 is the brightest pixel of the photo.
  const cut = threshold === undefined ? -1 : Math.round(lo + threshold * span);
  for (let i = 0; i < total; i++) {
    const g = cut >= 0 ? (grey[i] <= cut ? 0 : 255) : Math.max(0, Math.min(255, Math.round(((grey[i] - lo) * 255) / span)));
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  const image = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png'),
  );
  const toPhoto = (b: Box): Box => ({
    x0: x0 + b.x0 / scale,
    y0: y0 + b.y0 / scale,
    x1: x0 + b.x1 / scale,
    y1: y0 + b.y1 / scale,
  });
  return { image, toPhoto, width, height };
}

/**
 * Reads a photo on the device: its text and every word with its position. `sparse` looks for
 * loose words all over the screen (not lines of a table); the rest: see ReadOptions.
 */
export async function readPhoto(file: Blob, onProgress?: (p: number) => void, opts: ReadOptions = {}): Promise<PhotoReading> {
  progressListener = onProgress ?? null;
  try {
    const [worker, { image, ...photo }] = await Promise.all([getWorker(), prepare(file, opts)]);
    // Tesseract's own default is one block of text ('6').
    await worker.setParameters({ tessedit_pageseg_mode: opts.sparse ? '11' : '6', tessedit_char_whitelist: opts.characters ?? '' });
    const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
    onProgress?.(1);
    const lines: OcrLine[] = [];
    for (const b of data.blocks ?? [])
      for (const p of b.paragraphs)
        for (const l of p.lines) {
          const words = l.words.map((w) => ({ text: w.text, ...w.bbox }));
          lines.push({ text: words.map((w) => w.text).join(' '), words });
        }
    return { text: data.text, words: lines.flatMap((l) => l.words), lines, ...photo };
  } finally {
    progressListener = null;
  }
}

/** Reads an image already prepared (dark text on white), only with these characters. */
export async function readPrepared(image: Blob, characters: string): Promise<OcrWord[]> {
  const worker = await getWorker();
  await worker.setParameters({ tessedit_pageseg_mode: '6', tessedit_char_whitelist: characters });
  const { data } = await worker.recognize(image, {}, { blocks: true });
  return (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words.map((w) => ({ text: w.text, ...w.bbox })))));
}

/**
 * Progress of a reading that may need more passes: the first takes half of the bar, the next
 * half of what is left...
 */
const passProgress = (pass: number, onProgress?: (p: number) => void) => (p: number) =>
  onProgress?.(1 - 0.5 ** pass + p * 0.5 ** (pass + 1));

/** The extra passes over a doubtful photo, once the part that matters is known (or not). */
const extraPasses = (crop: Box | null): ReadOptions[] =>
  crop ? [{ crop }, { local: true }, { crop, local: true }] : [{ local: true }];

/** Where a team's row is in the photo: from its name to its PCT. */
interface TeamRow extends Box {
  teamId: string;
}

function standingsRows(reading: PhotoReading, teams: TeamNames[]): TeamRow[] {
  return reading.lines.flatMap((line) => {
    const row = parseStandingsText(line.text, teams)[0];
    if (!row) return [];
    const name = line.words.find((w) => letters(w.text).replace(/\d/g, '').length >= 4) ?? line.words[0];
    const wl = line.words.find((w) => wlCandidates(w.text.replace(/^[^\d]+|[^\d]+$/g, '')).length > 0);
    if (!wl) return [];
    // The PCT comes right after the W-L, in a column about as wide.
    const right = wl.x1 + (wl.x1 - wl.x0) * 2.5;
    return [{ teamId: row.teamId, ...reading.toPhoto({ x0: name.x0, y0: wl.y0, x1: right, y1: wl.y1 }) }];
  });
}

/** Typical distance between the rows of the table, and whether one was skipped in between. */
function rowGaps(rows: TeamRow[]) {
  const ys = rows.map((r) => (r.y0 + r.y1) / 2).sort((a, b) => a - b);
  const gaps = ys.slice(1).map((y, i) => y - ys[i]);
  // The smallest gaps are the ones between neighbours, even when several rows are missing.
  const pitch = gaps.length ? [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 4)] : 0;
  return { pitch, skipped: gaps.some((g) => g > pitch * 1.6) };
}

/** The table in the photo, with room for rows above and below that were not read. */
function tableBox(rows: TeamRow[]): Box | null {
  const { pitch } = rowGaps(rows);
  if (rows.length < 3 || !pitch) return null;
  return {
    x0: Math.min(...rows.map((r) => r.x0)) - pitch,
    y0: Math.min(...rows.map((r) => r.y0)) - pitch * 2.5,
    x1: Math.max(...rows.map((r) => r.x1)),
    y1: Math.max(...rows.map((r) => r.y1)) + pitch * 2.5,
  };
}

/**
 * The best reading of each team among several passes: one whose W-L agrees with its PCT wins;
 * among equals, the W-L read most times.
 */
export function mergeReadings(passes: ReadRow[][]): ReadRow[] {
  const byTeam = new Map<string, ReadRow[]>();
  for (const row of passes.flat()) byTeam.set(row.teamId, [...(byTeam.get(row.teamId) ?? []), row]);
  return [...byTeam.values()].map((all) => {
    const rank = { ok: 0, unchecked: 1, check: 2 };
    const best = Math.min(...all.map((r) => rank[r.status]));
    const top = all.filter((r) => rank[r.status] === best);
    const times = (r: ReadRow) => top.filter((o) => o.wl.w === r.wl.w && o.wl.l === r.wl.l).length;
    return top.reduce((a, b) => (times(b) > times(a) ? b : a));
  });
}

/**
 * Reads a photo of the standings: the teams it shows with their W-L. Doubtful rows are read again
 * on their own, enlarged; if that is not enough, or a row seems to be missing, the whole table is
 * read again (closer, and with another contrast), up to three times.
 * `first`: a plain reading of the photo, when there is one already.
 */
export async function readStandingsPhoto(
  file: Blob,
  teams: TeamNames[],
  onProgress?: (p: number) => void,
  first?: PhotoReading,
): Promise<ReadRow[]> {
  const reading = first ?? (await readPhoto(file, passProgress(0, onProgress)));
  const passes = [parseStandingsText(reading.text, teams)];
  const seen = new Map(standingsRows(reading, teams).map((r) => [r.teamId, r]));
  let rows = passes[0];
  const doubtful = () => !rows.length || rows.some((r) => r.status !== 'ok') || rowGaps([...seen.values()]).skipped;
  const rereadRows = async () => {
    const { pitch } = rowGaps([...seen.values()]);
    if (!pitch) return;
    for (const { teamId, status } of rows) {
      const box = seen.get(teamId);
      if (status === 'ok' || !box) continue;
      const mid = (box.y0 + box.y1) / 2;
      // Without the logo: it upsets the reading of the digits.
      const crop = { x0: box.x0 - pitch * 0.25, x1: box.x1, y0: mid - pitch * 0.6, y1: mid + pitch * 0.6 };
      const again = await readPhoto(file, undefined, { crop });
      passes.push(parseStandingsText(again.text, teams).filter((r) => r.teamId === teamId));
    }
    rows = mergeReadings(passes);
  };
  await rereadRows();
  for (const [i, opts] of extraPasses(tableBox([...seen.values()])).entries()) {
    if (!doubtful()) break;
    const again = await readPhoto(file, passProgress(i + 1, onProgress), opts);
    passes.push(parseStandingsText(again.text, teams));
    for (const r of standingsRows(again, teams)) if (!seen.has(r.teamId)) seen.set(r.teamId, r);
    rows = mergeReadings(passes);
    if (i === 0) await rereadRows();
  }
  onProgress?.(1);
  // As in the photo, from top to bottom.
  const y = (r: ReadRow) => seen.get(r.teamId)?.y0 ?? Infinity;
  return [...rows].sort((a, b) => (y(a) === y(b) ? 0 : y(a) - y(b)));
}

/* ------------------------------------------------------------------ */
/* Calendar: results of your games (MyNBA › Calendar)                   */
/* ------------------------------------------------------------------ */

export interface ReadGame {
  /** YYYY-MM-DD */
  day: string;
  /** Your points first, as the game shows them. */
  score: [number, number];
}

/** A game with no result yet: «vs CHI», «@ Bulls». Null for what the photo does not tell. */
export interface ReadMatchup {
  day: string;
  rival: string | null;
  away: boolean | null;
  /** Its square in the photo, with the rival's logo. */
  square?: CalendarSquare;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Month of a word like "Nov" (0–11), allowing one wrong letter. */
function monthOf(word: string): number | null {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length < 3 || w.length > 4) return null;
  const head = w.slice(0, 3);
  const exact = MONTHS.indexOf(head);
  if (exact >= 0) return exact;
  const close = MONTHS.filter((m) => [...m].filter((c, i) => c === head[i]).length === 2);
  return close.length === 1 ? MONTHS.indexOf(close[0]) : null;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};

const med = (xs: number[], fallback: number) => {
  if (!xs.length) return fallback;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

/**
 * Results in a photo of the MyNBA calendar: a month grid of days ("Nov 5") where each played
 * game shows W/L and the score (yours first). Each score goes to the day of its square; when
 * that day's label was not read, it is worked out from the labels around it (7 days per row).
 * Months from July on belong to the season's first year, the rest to the second.
 */
function calendarLabels(words: OcrWord[], seasonStartYear: number) {
  const labels: { day: string; x: number; y: number; h: number }[] = [];
  const add = (month: number, n: number, w: OcrWord) => {
    const d = new Date(Date.UTC(month >= 6 ? seasonStartYear : seasonStartYear + 1, month, n, 12));
    if (n >= 1 && d.getUTCMonth() === month) labels.push({ day: iso(d), x: w.x0, y: w.y0, h: w.y1 - w.y0 });
  };
  for (let i = 0; i < words.length; i++) {
    // Read as one word, often with letters for digits: «Oct27», «Novi3», «Novis».
    const glued = words[i].text.match(/^([A-Za-z]{3})([\dIilsSoO]{1,2})[^\dA-Za-z]?$/);
    const start = glued ? MONTHS.indexOf(glued[1].toLowerCase()) : -1;
    if (glued && start >= 0) {
      add(start, Number(glued[2].replace(/[Iil]/g, '1').replace(/[sS]/g, '5').replace(/[oO]/g, '0')), words[i]);
      continue;
    }
    if (i === words.length - 1) break;
    const month = monthOf(words[i].text);
    if (month === null) continue;
    const next = words[i + 1];
    const n = Number(next.text.replace(/[^\d]/g, ''));
    const h = words[i].y1 - words[i].y0;
    if (!/^\d{1,2}[^\d]?$/.test(next.text) || n < 1 || n > 31) continue;
    if (Math.abs(next.y0 - words[i].y0) > h || next.x0 - words[i].x1 > h * 2.5) continue;
    add(month, n, words[i]);
  }
  return labels;
}

/** Least squares of v = a + b·col + c·row. */
function fitPlane(pts: { col: number; row: number; v: number }[]): [number, number, number] | null {
  const m = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  for (const { col, row, v } of pts) {
    const f = [1, col, row];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) m[i][j] += f[i] * f[j];
      m[i][3] += f[i] * v;
    }
  }
  for (let i = 0; i < 3; i++) {
    const pivot = [i, i + 1, i + 2].filter((k) => k < 3).sort((a, b) => Math.abs(m[b][i]) - Math.abs(m[a][i]))[0];
    [m[i], m[pivot]] = [m[pivot], m[i]];
    if (Math.abs(m[i][i]) < 1e-6) return null;
    for (let k = 0; k < 3; k++) {
      if (k === i) continue;
      const q = m[k][i] / m[i][i];
      for (let j = i; j < 4; j++) m[k][j] -= q * m[i][j];
    }
  }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
}

interface CalendarGrid {
  /** First day of the photo whose label fits the grid. */
  first: string;
  /** Day of the square a score at (x, y) is in. `right`: how far right of the label it may sit, in squares. */
  dayAt: (x: number, y: number, right?: number) => string;
  /** Every day from the first row with a label to the last one. */
  days: string[];
  /** Where the label of a day starts, and how far the next column and the next row are. */
  at: (day: string) => { x: number; y: number; right: number; down: number };
}

/**
 * The grid behind the day labels, also in a tilted photo.
 * Works out the first day of the week by itself and leaves out misread labels. Null when the
 * labels do not form a clear grid.
 */
function calendarGrid(labels: { day: string; x: number; y: number }[]): CalendarGrid | null {
  if (labels.length < 6) return null;
  const num = (day: string) => Math.round(Date.parse(`${day}T12:00:00Z`) / 864e5 - 0.5);
  const days = labels.map((l) => num(l.day));
  const middle = [...days].sort((a, b) => a - b)[Math.floor(days.length / 2)];
  let best: (CalendarGrid & { used: number; error: number }) | null = null;
  const dayOf = (n: number) => iso(new Date(n * 864e5 + 432e5));
  for (let first = 0; first < 7; first++) {
    const origin = middle - 42 + ((((first - middle) % 7) + 7) % 7);
    let pts = labels.map((l, i) => {
      const n = days[i] - origin;
      return { col: ((n % 7) + 7) % 7, row: Math.floor(n / 7), x: l.x, y: l.y };
    });
    for (let round = 0; round < labels.length; round++) {
      const fx = fitPlane(pts.map((p) => ({ ...p, v: p.x })));
      const fy = fitPlane(pts.map((p) => ({ ...p, v: p.y })));
      // Columns go right and rows down, at most a little tilted.
      if (!fx || !fy || fx[1] <= 0 || fy[2] <= 0) break;
      const off = pts.map((p) =>
        Math.hypot((fx[0] + fx[1] * p.col + fx[2] * p.row - p.x) / fx[1], (fy[0] + fy[1] * p.col + fy[2] * p.row - p.y) / fy[2]),
      );
      const worst = Math.max(...off);
      if (worst > 0.25) {
        pts = pts.filter((_, i) => i !== off.indexOf(worst));
        if (pts.length < 6) break;
        continue;
      }
      const error = off.reduce((a, b) => a + b, 0) / off.length;
      if (!best || pts.length > best.used || (pts.length === best.used && error < best.error)) {
        const det = fx[1] * fy[2] - fx[2] * fy[1];
        best = {
          used: pts.length,
          error,
          first: dayOf(origin + Math.min(...pts.map((p) => p.row * 7 + p.col))),
          days: (() => {
            const rows = pts.map((p) => p.row);
            const top = Math.min(...rows);
            return Array.from({ length: 7 * (Math.max(...rows) - top + 1) }, (_, i) => dayOf(origin + 7 * top + i));
          })(),
          at: (day) => {
            const n = num(day) - origin;
            const [col, row] = [((n % 7) + 7) % 7, Math.floor(n / 7)];
            return { x: fx[0] + fx[1] * col + fx[2] * row, y: fy[0] + fy[1] * col + fy[2] * row, right: fx[1], down: fy[2] };
          },
          dayAt: (x, y, right = 0) => {
            const dx = x - fx[0];
            // The score sits a bit under half a row below its day's label.
            const dy = y - fy[0] - fy[2] * 0.45;
            const col = Math.round((dx * fy[2] - dy * fx[2]) / det - right);
            const row = Math.round((dy * fx[1] - dx * fy[1]) / det);
            return dayOf(origin + row * 7 + col);
          },
        };
      }
      break;
    }
  }
  return best && best.used >= labels.length * 0.6 ? best : null;
}

export function parseCalendarWords(words: OcrWord[], seasonStartYear: number): ReadGame[] {
  const labels = calendarLabels(words, seasonStartYear);
  if (!labels.length) return [];

  // Size of a square: typical gap between neighbouring labels.
  const xs = [...new Set(labels.map((l) => l.x))].sort((a, b) => a - b);
  const ys = [...new Set(labels.map((l) => l.y))].sort((a, b) => a - b);
  const gaps = (list: number[], min: number) =>
    list
      .slice(1)
      .map((v, i) => v - list[i])
      .filter((g) => g > min);
  const lineH = med(
    labels.map((l) => l.h),
    30,
  );
  const colW = med(gaps(xs, lineH * 3), lineH * 9);
  const rowH = med(gaps(ys, lineH * 2), lineH * 4);

  // Only inside the grid (the banner above it repeats the last score).
  const top = Math.min(...labels.map((l) => l.y));
  const left = Math.min(...labels.map((l) => l.x)) - colW / 2;
  const grid = calendarGrid(labels);
  const out = new Map<string, ReadGame>();
  for (const w of words) {
    if (w.y0 < top || w.x0 < left) continue;
    const m = w.text.match(/^[^\d]*(\d{2,3})\s*[-–—~]\s*(\d{2,3})[^\d]*$/);
    if (!m) continue;
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a < 40 || b < 40 || a > 200 || b > 200 || a === b) continue;
    if (grid) {
      const day = grid.dayAt(w.x0, w.y0);
      if (!out.has(day)) out.set(day, { day, score: [a, b] });
      continue;
    }
    // Few labels read: the score sits under its day's label, so vote with the closest ones.
    const near = labels
      .map((l) => ({ l, dist: Math.hypot((w.x0 - l.x) / colW, (w.y0 - l.y - rowH * 0.45) / rowH) }))
      .sort((p, q) => p.dist - q.dist)
      .slice(0, 3);
    const votes = new Map<string, number>();
    for (const { l, dist } of near) {
      const dc = Math.round((w.x0 - l.x) / colW);
      const dr = Math.round((w.y0 - l.y - rowH * 0.45) / rowH);
      const day = addDays(l.day, dr * 7 + dc);
      votes.set(day, (votes.get(day) ?? 0) + 1 / (1 + dist));
    }
    const day = [...votes.entries()].sort((p, q) => q[1] - p[1])[0]?.[0];
    if (day && !out.has(day)) out.set(day, { day, score: [a, b] });
  }
  return [...out.values()].sort((p, q) => p.day.localeCompare(q.day));
}

/**
 * The games with no result in the squares of the calendar: «vs» or «@» with the rival's name or
 * abbreviation, together or in two words. Needs the day labels in a clear grid.
 */
export function parseCalendarMatchups(words: OcrWord[], seasonStartYear: number, rivals: TeamNames[]): ReadMatchup[] {
  const labels = calendarLabels(words, seasonStartYear);
  const grid = calendarGrid(labels);
  if (!grid) return [];
  const top = Math.min(...labels.map((l) => l.y));
  const bottom = Math.max(...labels.map((l) => l.y));
  const rows = [...new Set(labels.map((l) => l.day))].length > 7 ? (bottom - top) / 3 : bottom - top;
  const teamOf = (text: string) => {
    const word = letters(text);
    if (word.length < 3) return null;
    // An abbreviation has to be exact and in capitals; a name may have a letter misread.
    const abbr = /^[^A-Za-z]*[A-Z]{3}[^A-Za-z]*$/.test(text) ? rivals.find((r) => r.names.some((n) => n.length === 3 && letters(n) === word)) : undefined;
    return abbr?.id ?? (word.length >= 4 ? matchTeam(text, rivals.map((r) => ({ ...r, names: r.names.filter((n) => n.length > 3) }))) : null);
  };
  const out = new Map<string, ReadMatchup>();
  for (const w of words) {
    if (w.y0 < top || w.y0 > bottom + rows) continue;
    const m = w.text.match(/^(vs?[.,:]?|@|at)?(.*)$/i)!;
    const alone = m[1] && !letters(m[2]);
    // «at» and «vs» also start names, so they count when they are the whole word, or before capitals.
    const marked = m[1] && (alone || m[1] === '@' || /^[A-Z]{3}$/.test(m[2]) && /^(vs[.,:]?|at)$/.test(m[1]));
    const rival = alone ? null : teamOf(marked ? m[2] : w.text);
    if (!marked && !rival) continue;
    // «V» alone is too little to go by.
    if (alone && /^v[.,:]?$/i.test(m[1])) continue;
    const day = grid.dayAt(w.x0, w.y0, 0.25);
    const old = out.get(day);
    const away = marked ? m[1] === '@' || /^at$/i.test(m[1]) : null;
    out.set(day, { day, rival: old?.rival ?? rival, away: old?.away ?? away });
  }
  return [...out.values()].sort((p, q) => p.day.localeCompare(q.day));
}

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

/** The day written in full above the calendar. */
function bannerDay(text: string, seasonStartYear: number): string | null {
  // "1st" can come out as "Ist", and stuck to the month. Other ordinals ("Power Rank 1st") are not dates.
  const dates = [...text.matchAll(/([A-Z][a-z]{2,8})\s*([\dIil|]{1,2})\s*(?:st|nd|rd|th)\b/g)].map((m) => ({
    month: MONTH_NAMES.findIndex((name) => fuzzyFind(letters(m[1]), name) <= 1),
    n: Number(m[2].replace(/[Iil|]/g, '1')),
  }));
  const date = dates.find((x) => x.month >= 0 && x.n >= 1 && x.n <= 31);
  if (!date) return null;
  const { month, n } = date;
  const d = new Date(Date.UTC(month >= 6 ? seasonStartYear : seasonStartYear + 1, month, n, 12));
  return d.getUTCMonth() === month ? iso(d) : null;
}

/**
 * The line above the calendar: «FINAL RESULT: 76ers beat Bulls 111-90 · November 1st, 1991», the
 * result of the selected day (whose own square, in pink, is hard to read).
 */
export function parseCalendarBanner(text: string, seasonStartYear: number, myNames: string[]): ReadGame | null {
  const result = text.match(/([^\n:;]+?)\s+beat\s+([^\n]+?)\s+(\d{2,3})\s*[-–—~]\s*(\d{2,3})/i);
  if (!result) return null;
  const day = bannerDay(text, seasonStartYear);
  if (!day) return null;
  const won = Number(result[3]);
  const lost = Number(result[4]);
  if (won <= lost || lost < 40 || won > 200) return null;
  const mine = (side: string) => matchTeam(side, [{ id: 'mine', names: myNames }]) !== null;
  const iWon = mine(result[1]);
  if (iWon === mine(result[2])) return null;
  return { day, score: iWon ? [won, lost] : [lost, won] };
}

/** «GAME DAY: Pistons @ Bulls · October 30th, 1992»: the game of the selected day, not played yet. */
export function parseCalendarGameDay(text: string, seasonStartYear: number, myNames: string[], rivals: TeamNames[]): ReadMatchup | null {
  const m = text.match(/DAY\s*:?\s*([^\n@:]{3,30}?)\s*@\s*([^\n@(]{3,30})/i);
  const day = m && bannerDay(text, seasonStartYear);
  if (!m || !day) return null;
  const mine = (side: string) => matchTeam(side, [{ id: 'mine', names: myNames }]) !== null;
  const away = mine(m[1]);
  if (away === mine(m[2])) return null;
  return { day, rival: matchTeam(away ? m[2] : m[1], rivals), away };
}

/** «Record: 20-4», at the foot of the calendar. */
function parseRecord(text: string): WL | null {
  const m = text.match(/Record:?\s*(\d{1,2})\s*[-–—~]\s*(\d{1,2})\b/i);
  const wl = m ? { w: Number(m[1]), l: Number(m[2]) } : null;
  return wl && wl.w + wl.l > 0 && wl.w + wl.l <= 82 ? wl : null;
}

/** The squares with a game in a photo, by their color and logo (see calendarSquares.ts). Needs the day labels in a clear grid. */
export async function calendarSquares(file: Blob, reading: PhotoReading, seasonStartYear: number): Promise<CalendarSquare[]> {
  const grid = calendarGrid(calendarLabels(reading.words, seasonStartYear));
  if (!grid) return [];
  return readCalendarSquares(file, grid.days, (day) => {
    const { x, y, right, down } = grid.at(day);
    const b = reading.toPhoto({ x0: x, y0: y, x1: x + right, y1: y + down });
    return { x: b.x0, y: b.y0, right: b.x1 - b.x0, down: b.y1 - b.y0 };
  });
}

/** What the reader knows about your season before reading a calendar. */
export interface CalendarContext {
  seasonStartYear: number;
  /** Names of your team in the game. */
  myNames: string[];
  /** Days with a game in your calendar. */
  gameDays: string[];
  /** The other teams, with their names and abbreviations, to read the games not played yet too. */
  rivals?: TeamNames[];
}

export interface CalendarReading {
  games: ReadGame[];
  /** Games with no result, only when asked for (`rivals`). */
  matchups: ReadMatchup[];
  /** Days with a game of yours whose result should be in the photo and could not be read. */
  missing: string[];
  /** Your W-L as the photo shows it. */
  record: WL | null;
}

/** First day the photo shows (labels far from the rest are misread ones). */
function firstDay(words: OcrWord[], seasonStartYear: number): string | null {
  const labels = calendarLabels(words, seasonStartYear);
  const grid = calendarGrid(labels);
  if (grid) return grid.first;
  const days = labels.map((l) => l.day).sort();
  if (!days.length) return null;
  const middle = days[Math.floor(days.length / 2)];
  return days.find((d) => d >= addDays(middle, -41)) ?? null;
}

/** The squares of the calendar, with a margin for the ones whose day was not read. */
function gridBox(reading: PhotoReading, seasonStartYear: number): Box | null {
  const labels = calendarLabels(reading.words, seasonStartYear);
  if (labels.length < 4) return null;
  const xs = labels.map((l) => l.x);
  const ys = labels.map((l) => l.y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  return reading.toPhoto({
    x0: Math.min(...xs) - width * 0.05,
    y0: Math.min(...ys) - height * 0.05,
    x1: Math.max(...xs) + width * 0.2,
    y1: Math.max(...ys) + height * 0.25,
  });
}

/**
 * Reads a photo of the MyNBA calendar: the days with a result. When one of your games before the
 * last result has none, or a score came out cut, the photo is read again, up to three times.
 * `first`: a plain reading of the photo, when there is one already.
 */
export async function readCalendarPhoto(
  file: Blob,
  { seasonStartYear, myNames, gameDays, rivals }: CalendarContext,
  onProgress?: (p: number) => void,
  first?: PhotoReading,
): Promise<CalendarReading> {
  const reading = first ?? (await readPhoto(file, passProgress(0, onProgress)));
  const texts = [reading.text];
  const passes = [parseCalendarWords(reading.words, seasonStartYear)];
  let squares = rivals ? await calendarSquares(file, reading, seasonStartYear) : [];
  const upcoming = [rivals ? parseCalendarMatchups(reading.words, seasonStartYear, rivals) : []];
  // In a square with a logo, three letters are more often a misread drawing than a team.
  const longNames = (rivals ?? []).map((r) => ({ ...r, names: r.names.filter((n) => n.length > 3) }));
  const named = [rivals ? parseCalendarMatchups(reading.words, seasonStartYear, longNames) : []];
  const start = firstDay(reading.words, seasonStartYear);
  const collect = () => {
    const votes = new Map<string, ReadGame[]>();
    for (const g of passes.flat()) votes.set(g.day, [...(votes.get(g.day) ?? []), g]);
    const games = [...votes.values()].map((all) => {
      const times = (g: ReadGame) => all.filter((o) => o.score.join() === g.score.join()).length;
      return all.reduce((a, b) => (times(b) > times(a) ? b : a));
    });
    const banner = texts.map((x) => parseCalendarBanner(x, seasonStartYear, myNames)).find(Boolean);
    if (banner && !votes.has(banner.day)) games.push(banner);
    games.sort((p, q) => p.day.localeCompare(q.day));
    const last = games[games.length - 1]?.day;
    const read = new Set(games.map((g) => g.day));
    const missing = start && last ? gameDays.filter((d) => d >= start && d < last && !read.has(d)).sort() : [];
    // What one pass did not read of a game, another may have.
    const matchups = new Map<string, ReadMatchup>();
    for (const u of upcoming.flat()) {
      const old = matchups.get(u.day);
      matchups.set(u.day, { day: u.day, rival: old?.rival ?? u.rival, away: old?.away ?? u.away });
    }
    if (squares.length >= 3) {
      // The color says which days have a game and where; the words only add the rival, by its whole name.
      const today = texts.map((x) => parseCalendarGameDay(x, seasonStartYear, myNames, longNames)).find(Boolean);
      const words = new Map(named.flat().map((u) => [u.day, u.rival]));
      const list = squares.map((square): ReadMatchup => {
        const now = today?.day === square.day ? today : undefined;
        return { day: square.day, rival: now?.rival ?? words.get(square.day) ?? null, away: square.away ?? now?.away ?? null, square };
      });
      return { games, missing, matchups: list };
    }
    return { games, missing, matchups: [...matchups.values()].sort((p, q) => p.day.localeCompare(q.day)) };
  };
  let found = collect();
  // Without your games to compare with, or with a cut score ("14-91" for 114-91), it is read twice.
  const cutScore = reading.words.some((w) => {
    const m = w.text.match(/^(\d{1,3})[-–—~](\d{1,3})$/);
    return m && Number(m[1]) >= 40 !== Number(m[2]) >= 40 && Math.max(Number(m[1]), Number(m[2])) >= 60;
  });
  for (const [i, opts] of extraPasses(gridBox(reading, seasonStartYear)).entries()) {
    if (!(rivals && squares.length < 3) && found.games.length + found.matchups.length && !found.missing.length && !((cutScore || !gameDays.length) && i === 0)) break;
    const again = await readPhoto(file, passProgress(i + 1, onProgress), opts);
    texts.push(again.text);
    passes.push(parseCalendarWords(again.words, seasonStartYear));
    if (rivals) {
      upcoming.push(parseCalendarMatchups(again.words, seasonStartYear, rivals));
      named.push(parseCalendarMatchups(again.words, seasonStartYear, longNames));
      const seen = await calendarSquares(file, again, seasonStartYear);
      // A row whose labels were not read the first time.
      squares = [...squares, ...seen.filter((q) => !squares.some((o) => o.day === q.day))].sort((p, q) => p.day.localeCompare(q.day));
    }
    found = collect();
  }
  onProgress?.(1);
  return { ...found, record: texts.map(parseRecord).find(Boolean) ?? null };
}

/* ------------------------------------------------------------------ */
/* Which screen of the game a photo shows                               */
/* ------------------------------------------------------------------ */

export type PhotoKind = 'standings' | 'calendar' | 'playoffs' | 'boxScore' | 'lineups';

/** Clues of each screen in a first reading of the photo (the usual one: readPhoto without options). */
export interface PhotoClues {
  /** Teams with their W-L (Team Standings). */
  standings: ReadRow[];
  /** Day labels like «Nov 5» (Calendar). */
  dayLabels: number;
  /** Results found under those labels. */
  results: ReadGame[];
  /** Words PG, SG, SF, PF (lineups screen). */
  positions: number;
}

export function photoClues(text: string, words: OcrWord[], teams: TeamNames[], seasonStartYear: number): PhotoClues {
  return {
    standings: parseStandingsText(text, teams),
    dayLabels: calendarLabels(words, seasonStartYear).length,
    results: parseCalendarWords(words, seasonStartYear),
    positions: words.filter((w) => /^(PG|SG|SF|PF)$/.test(w.text.replace(/[^A-Z]/g, ''))).length,
  };
}

/**
 * The screen a photo shows, from its clues: a calendar has day labels in a grid, the standings
 * several teams with a W-L, the lineups the positions of the starters. Null when it is not clear
 * (then the other readers try: the bracket, utils/bracketOcr.ts, and the lineups).
 */
export function guessKind(c: PhotoClues): PhotoKind | null {
  if (c.dayLabels >= 5) return 'calendar';
  if (c.standings.length >= 4) return 'standings';
  if (c.positions >= 3) return 'lineups';
  if (c.dayLabels >= 2) return 'calendar';
  return null;
}
