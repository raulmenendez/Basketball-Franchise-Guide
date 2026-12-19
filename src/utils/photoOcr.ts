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
  return m ? Number(m[1]) : undefined;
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

/**
 * Prepares a photo of the TV for the OCR: up to 2400 px wide, in grey, inverted (the game shows
 * light text on dark) and with the contrast stretched. With `threshold` (0–1, share of the
 * brightest grey), only the brightest pixels become black text on white: it keeps the white
 * letters of a busy screen (photos, logos behind) and drops the rest.
 */
async function prepare(file: Blob, threshold?: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  });
  const scale = Math.min(2400 / bitmap.width, 2);
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const img = ctx.getImageData(0, 0, w, h);
  const px = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) {
    const g = 255 - Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    px[i] = g;
    hist[g]++;
  }
  // Stretch between the 1st and 99th percentile.
  const total = w * h;
  let lo = 0;
  let hi = 255;
  for (let acc = 0; lo < 255 && (acc += hist[lo]) < total * 0.01; lo++);
  for (let acc = 0; hi > 0 && (acc += hist[hi]) < total * 0.01; hi--);
  const span = Math.max(1, hi - lo);
  // Inverted grey: 0 is the brightest pixel of the photo.
  const cut = threshold === undefined ? -1 : Math.round(lo + threshold * span);
  for (let i = 0; i < px.length; i += 4) {
    const g =
      cut >= 0 ? (px[i] <= cut ? 0 : 255) : Math.max(0, Math.min(255, Math.round(((px[i] - lo) * 255) / span)));
    px[i] = px[i + 1] = px[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png'));
}

/**
 * Reads a photo on the device: its text and every word with its position. `sparse` looks for
 * loose words all over the screen (not lines of a table); `threshold`: see prepare().
 */
export async function readPhoto(
  file: Blob,
  onProgress?: (p: number) => void,
  opts: { threshold?: number; sparse?: boolean } = {},
): Promise<{ text: string; words: OcrWord[] }> {
  progressListener = onProgress ?? null;
  try {
    const [worker, image] = await Promise.all([getWorker(), prepare(file, opts.threshold)]);
    // Tesseract's own default is one block of text ('6').
    await worker.setParameters({ tessedit_pageseg_mode: opts.sparse ? '11' : '6' });
    const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
    onProgress?.(1);
    const words: OcrWord[] = [];
    for (const b of data.blocks ?? [])
      for (const p of b.paragraphs) for (const l of p.lines) for (const w of l.words) words.push({ text: w.text, ...w.bbox });
    return { text: data.text, words };
  } finally {
    progressListener = null;
  }
}

/** Reads a photo of the standings: the teams it shows with their W-L. */
export async function readStandingsPhoto(file: Blob, teams: TeamNames[], onProgress?: (p: number) => void): Promise<ReadRow[]> {
  const { text } = await readPhoto(file, onProgress);
  return parseStandingsText(text, teams);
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
  for (let i = 0; i < words.length - 1; i++) {
    const month = monthOf(words[i].text);
    if (month === null) continue;
    const next = words[i + 1];
    const n = Number(next.text.replace(/[^\d]/g, ''));
    const h = words[i].y1 - words[i].y0;
    if (!/^\d{1,2}[^\d]?$/.test(next.text) || n < 1 || n > 31) continue;
    if (Math.abs(next.y0 - words[i].y0) > h || next.x0 - words[i].x1 > h * 2.5) continue;
    const year = month >= 6 ? seasonStartYear : seasonStartYear + 1;
    const d = new Date(Date.UTC(year, month, n, 12));
    if (d.getUTCMonth() !== month) continue;
    labels.push({ day: iso(d), x: words[i].x0, y: words[i].y0, h });
  }
  return labels;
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
  const out = new Map<string, ReadGame>();
  for (const w of words) {
    if (w.y0 < top || w.x0 < left) continue;
    const m = w.text.match(/^[^\d]*(\d{2,3})\s*[-–—~]\s*(\d{2,3})[^\d]*$/);
    if (!m) continue;
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a < 40 || b < 40 || a > 200 || b > 200 || a === b) continue;
    // The score sits under its day's label, in the same square: vote with the closest labels.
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

/** Reads a photo of the MyNBA calendar: the days with a result. */
export async function readCalendarPhoto(file: Blob, seasonStartYear: number, onProgress?: (p: number) => void): Promise<ReadGame[]> {
  const { words } = await readPhoto(file, onProgress);
  return parseCalendarWords(words, seasonStartYear);
}

/* ------------------------------------------------------------------ */
/* Which screen of the game a photo shows                               */
/* ------------------------------------------------------------------ */

export type PhotoKind = 'standings' | 'calendar' | 'lineups';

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
 * (then the app asks).
 */
export function guessKind(c: PhotoClues): PhotoKind | null {
  if (c.dayLabels >= 5) return 'calendar';
  if (c.standings.length >= 4) return 'standings';
  if (c.positions >= 3) return 'lineups';
  if (c.dayLabels >= 2) return 'calendar';
  return null;
}
