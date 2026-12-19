import { readPhoto, type OcrWord } from './photoOcr';

/**
 * Reading the starting fives from a photo of the lineups screen your save shows before a game
 * (Away team on the left, Home team on the right, one row per position PG → C with each
 * starter's name and OVR). Read on the device with Tesseract, like the standings.
 *
 * Names are matched against every player of the league (so a player the app has on another
 * team is still found), helped by the first name written above the last name. OVRs are the
 * two-digit numbers beside each name, towards the middle of the screen.
 */

export const SLOTS = ['PG', 'SG', 'SF', 'PF', 'C'] as const;
export type Slot = (typeof SLOTS)[number];

export interface LeaguePlayer {
  id: string;
  name: string;
  /** Team the app has him on (live league). */
  team: string;
}

export interface ReadStarter {
  slot: Slot;
  playerId: string;
  /** Team the app has him on (can differ from the side's team: a move the app does not know). */
  appTeam: string;
  ovr?: number;
}

export interface ReadSide {
  /** Team of the side (most of its players), null when nobody was recognised. */
  teamId: string | null;
  starters: ReadStarter[];
}

/** Away (left) and home (right). */
export type ReadLineups = [ReadSide, ReadSide];

const letters = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

function dist(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** Typos allowed in a word of that length. */
const tolerance = (n: number) => (n < 5 ? 0 : n < 9 ? 1 : 2);

const SUFFIX = /^(jr|sr|ii|iii|iv|v)$/;

interface Key {
  p: LeaguePlayer;
  first: string;
  last: string;
}

function keysOf(players: LeaguePlayer[]): Key[] {
  return players.map((p) => {
    const parts = p.name.split(/\s+/).filter((w) => !SUFFIX.test(letters(w)));
    return { p, first: letters(parts[0] ?? ''), last: letters(parts.slice(1).join('')) || letters(parts[0] ?? '') };
  });
}

interface Hit {
  w: OcrWord;
  cx: number;
  cy: number;
  h: number;
  /** Candidates, best first: score = typos in the last name + in the first name (1.5 if not seen). */
  cands: { k: Key; score: number }[];
}

const cxOf = (w: OcrWord) => (w.x0 + w.x1) / 2;
const cyOf = (w: OcrWord) => (w.y0 + w.y1) / 2;

/** Finds the last names in the words (each word, or two words side by side for long names). */
function findHits(words: OcrWord[], keys: Key[]): Hit[] {
  const hits: Hit[] = [];
  for (const w of words) {
    const text = letters(w.text);
    if (text.length < 3) continue;
    const h = w.y1 - w.y0;
    const cands: Hit['cands'] = [];
    for (const k of keys) {
      if (k.last.length < 3 || Math.abs(k.last.length - text.length) > 2) continue;
      const d = dist(text, k.last);
      if (d > tolerance(k.last.length)) continue;
      // The first name sits right above, about one line up and overlapping it sideways.
      let fd = 1.5;
      for (const o of words) {
        if (o === w || o.y1 > w.y0 + h * 0.5 || o.y0 < w.y0 - h * 2.6) continue;
        if (o.x1 < w.x0 - h || o.x0 > w.x1 + h) continue;
        const t = letters(o.text);
        if (t.length < 2 || !k.first) continue;
        const f = dist(t, k.first);
        if (f <= Math.max(1, tolerance(k.first.length))) fd = Math.min(fd, f * 0.5);
      }
      cands.push({ k, score: d + fd });
    }
    if (cands.length) hits.push({ w, cx: cxOf(w), cy: cyOf(w), h, cands: cands.sort((a, b) => a.score - b.score) });
  }
  return hits;
}

/**
 * Puts the words of several readings of the same photo together (each threshold reads
 * some words better), the starters of each side with their position and OVR.
 */
export function parseLineupWords(passes: OcrWord[][], players: LeaguePlayer[]): ReadLineups {
  const keys = keysOf(players);
  // Names: one hit per place on screen, keeping the best reading of all passes.
  const all = passes.flatMap((ws) => findHits(ws, keys)).sort((a, b) => a.cands[0].score - b.cands[0].score);
  const hits: Hit[] = [];
  for (const hit of all) {
    if (hits.some((o) => Math.abs(o.cy - hit.cy) < o.h * 0.8 && Math.abs(o.cx - hit.cx) < Math.max(o.w.x1 - o.w.x0, hit.w.x1 - hit.w.x0)))
      continue;
    // Strong candidates only (a stray word that happens to look like a short name is dropped).
    if (hit.cands[0].score > 2) continue;
    hits.push(hit);
  }
  const empty: ReadLineups = [
    { teamId: null, starters: [] },
    { teamId: null, starters: [] },
  ];
  if (!hits.length) return empty;

  // Two sides: split at the widest gap between names.
  const byX = [...hits].sort((a, b) => a.cx - b.cx);
  let cut = 0;
  let gap = -1;
  for (let i = 1; i < byX.length; i++) {
    if (byX[i].cx - byX[i - 1].cx > gap) {
      gap = byX[i].cx - byX[i - 1].cx;
      cut = i;
    }
  }
  const lineH = [...hits.map((h) => h.h)].sort((a, b) => a - b)[Math.floor(hits.length / 2)];
  // One side only when all names are in one column (no clear gap).
  const sides: Hit[][] = gap > lineH * 4 ? [byX.slice(0, cut), byX.slice(cut)] : [byX, []];
  if (sides[1].length && sides[0].length === 0) sides.reverse();

  // Rows: the y of each position, from the side with most names (else both together).
  const rowsOf = (list: Hit[]) => list.map((h) => h.cy).sort((a, b) => a - b);
  const ref = sides[0].length >= sides[1].length ? sides[0] : sides[1];
  let rows = rowsOf(ref);
  if (rows.length < 5) {
    const merged = rowsOf(hits);
    const clusters: number[][] = [];
    for (const y of merged) {
      const c = clusters.find((cl) => Math.abs(cl[0] - y) < lineH * 1.6);
      if (c) c.push(y);
      else clusters.push([y]);
    }
    rows = clusters.map((c) => c.reduce((s, v) => s + v, 0) / c.length).sort((a, b) => a - b);
  }
  // Fewer than 5 rows: assume they are the top ones, spaced like the rows that were read.
  const step = rows.length > 1 ? (rows[rows.length - 1] - rows[0]) / (rows.length - 1) : lineH * 3.5;
  const slotOf = (y: number): Slot => {
    if (rows.length >= 5) {
      let best = 0;
      rows.slice(0, 5).forEach((r, i) => {
        if (Math.abs(r - y) < Math.abs(rows[best] - y)) best = i;
      });
      return SLOTS[best];
    }
    const i = Math.round((y - rows[0]) / step);
    return SLOTS[Math.max(0, Math.min(4, i))];
  };

  // Numbers: every two-digit word from every pass.
  const numbers = passes.flatMap((ws, i) =>
    ws
      .filter((w) => /^\d{2}$/.test(w.text.trim()))
      .map((w) => ({ n: Number(w.text.trim()), cx: cxOf(w), cy: cyOf(w), weight: NUMBER_WEIGHT[i] ?? 1 }))
      .filter((n) => n.n >= 40 && n.n <= 99),
  );

  const mid = sides[1].length ? (byX[cut - 1].w.x1 + byX[cut].w.x0) / 2 : Infinity;
  return sides.map((list, side) => {
    // The side's team: most of its names (by their best candidate).
    const votes = new Map<string, number>();
    for (const h of list) {
      const top = h.cands.filter((c) => c.score <= h.cands[0].score + 0.25);
      for (const c of top) votes.set(c.k.p.team, (votes.get(c.k.p.team) ?? 0) + 1 / top.length);
    }
    const teamId = [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    const starters = new Map<Slot, ReadStarter & { score: number }>();
    for (const h of list) {
      // Among equally good readings, the player of this side's team.
      const pick =
        h.cands.find((c) => c.k.p.team === teamId && c.score <= h.cands[0].score + 1) ?? h.cands[0];
      const slot = slotOf(h.cy);
      const old = starters.get(slot);
      if (old && old.score <= pick.score) continue;
      if ([...starters.values()].some((s) => s.playerId === pick.k.p.id)) continue;
      // OVR: on the same row, between the name and the middle of the screen; most read value.
      const near = numbers.filter(
        (n) =>
          Math.abs(n.cy - h.cy) < h.h * 1.8 &&
          (side === 0 ? n.cx > h.w.x1 - h.h && n.cx < mid : n.cx < h.w.x0 + h.h && n.cx > mid) &&
          Math.abs(n.cx - (side === 0 ? h.w.x1 : h.w.x0)) < h.h * 8,
      );
      const count = new Map<number, number>();
      for (const n of near) count.set(n.n, (count.get(n.n) ?? 0) + n.weight);
      const ovr = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      starters.set(slot, { slot, playerId: pick.k.p.id, appTeam: pick.k.p.team, ovr, score: pick.score });
    }
    return {
      teamId,
      starters: SLOTS.flatMap((s) => {
        const st = starters.get(s);
        return st ? [{ slot: st.slot, playerId: st.playerId, appTeam: st.appTeam, ovr: st.ovr }] : [];
      }),
    };
  }) as ReadLineups;
}

/** Shares of the brightest grey kept as text in each reading (names read best at the first, numbers at the second). */
const THRESHOLDS = [0.28, 0.16, 0.22];
/** How much each reading counts when they disagree on an OVR (the second reads numbers best). */
const NUMBER_WEIGHT = [1, 2.5, 1];

/** Reads a photo of the lineups screen: both starting fives with their OVR. */
export async function readLineupsPhoto(file: Blob, players: LeaguePlayer[], onProgress?: (p: number) => void): Promise<ReadLineups> {
  const passes: OcrWord[][] = [];
  for (const [i, threshold] of THRESHOLDS.entries()) {
    const { words } = await readPhoto(file, (p) => onProgress?.((i + p) / THRESHOLDS.length), { threshold, sparse: true });
    passes.push(words);
  }
  onProgress?.(1);
  return parseLineupWords(passes, players);
}
