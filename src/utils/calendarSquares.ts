import type { Box } from './photoOcr';

/**
 * What the squares of the MyNBA calendar show besides text: blue for a home game, red for an away
 * one, and the rival only as a logo. The app brings no logos, so a logo is known from the ones you
 * imported or from the rivals you chose before in your own photos.
 */

/** A logo as numbers, small enough to keep: the part of a square it sits in, in a grid of colors. */
export interface LogoPrint {
  /** COLS × ROWS × 4 (red, green, blue, opacity), 0 to 255. */
  px: Uint8Array;
  /** Color of the square behind it, by row (three numbers each). None for a logo you imported, whose opacity is its own. */
  back?: Uint8Array;
}

export interface CalendarSquare {
  day: string;
  /** Null in the selected square, which has a color of its own. */
  away: boolean | null;
  logo: LogoPrint;
  /** The logo as it is in the photo, to show beside the rival. */
  picture: string;
}

const COLS = 26;
const ROWS = 22;
/** Side of the box the game fits a logo in, in cells. */
const LOGO_BOX = 18.5;
type Rgb = [number, number, number];

const median = (list: number[]) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;

/** Home (blue), away (red), selected (pink) or no game (grey). */
function kindOf([r, g, b]: Rgb): 'home' | 'away' | 'selected' | null {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max < 50 || (max - min) / max < (b === max && r < b * 0.6 ? 0.55 : 0.3)) return null;
  if (b === max && r < b * 0.6) return 'home';
  if (r === max && b < r * 0.6) return 'away';
  return r > g * 1.2 && b > g * 1.2 ? 'selected' : null;
}

function hasColors({ px }: LogoPrint): boolean {
  let n = 0;
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    const max = Math.max(r, g, b);
    if (px[i + 3] > 180 && max > 60 && (max - Math.min(r, g, b)) / max > 0.45 && kindOf([r, g, b]) !== 'selected') n++;
  }
  return n > COLS * ROWS * 0.04;
}

/** Opacity of a color over another: how far apart they are. */
const opacity = (far: number) => Math.max(0, Math.min(1, (far - 35) / 45));

/** Reads the squares with a game. `at`: where the label of a day starts, and the steps to the next column and row, in the photo. */
export async function readCalendarSquares(
  file: Blob,
  days: string[],
  at: (day: string) => { x: number; y: number; right: number; down: number },
): Promise<CalendarSquare[]> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');
  const cut = (box: Box, w: number, h?: number) => {
    canvas.width = w;
    canvas.height = h ?? Math.max(1, Math.round((w * (box.y1 - box.y0)) / (box.x1 - box.x0)));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0, 0, 0, canvas.width, canvas.height);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  };
  const out: CalendarSquare[] = [];
  for (const day of days) {
    const { x, y, right, down } = at(day);
    const part = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0: x + x0 * right, x1: x + x1 * right, y0: y + y0 * down, y1: y + y1 * down });
    // Between the label and the logo, the bare square.
    const bare = cut(part(0.36, 0.48, -0.06, 0.74), 12);
    const back = Array.from({ length: bare.height }, (_, v) => [0, 1, 2].map((c) => median(Array.from({ length: 12 }, (_, u) => bare.data[(v * 12 + u) * 4 + c]))) as Rgb);
    const kind = kindOf([0, 1, 2].map((c) => median(back.map((row) => row[c]))) as Rgb);
    if (!kind) continue;
    const area = part(0.47, 0.92, -0.07, 0.73);
    const { data } = cut(area, COLS, ROWS);
    const print: LogoPrint = { px: new Uint8Array(data), back: new Uint8Array(ROWS * 3) };
    let filled = 0;
    for (let v = 0; v < ROWS; v++) {
      const behind = back[Math.min(back.length - 1, Math.floor(((v + 0.5) * back.length) / ROWS))];
      print.back!.set(behind, v * 3);
      for (let u = 0; u < COLS; u++) {
        const i = (v * COLS + u) * 4;
        const o = opacity(Math.hypot(data[i] - behind[0], data[i + 1] - behind[1], data[i + 2] - behind[2]));
        print.px[i + 3] = 255 * o;
        filled += o;
      }
    }
    if (filled < COLS * ROWS * 0.06) continue;
    // The selected day may be one of rest or practice, whose icon is only white.
    if (kind === 'selected' && !hasColors(print)) continue;
    cut(area, 88);
    out.push({ day, away: kind === 'selected' ? null : kind === 'away', logo: print, picture: canvas.toDataURL('image/jpeg', 0.8) });
  }
  bitmap.close?.();
  return out;
}

/** A logo you imported, placed like the game does: centered, as big as its box. Null if it is not a picture. */
export async function printOfImport(url: string): Promise<LogoPrint | null> {
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    return null;
  }
  const big = document.createElement('canvas');
  big.width = big.height = 128;
  const from = big.getContext('2d', { willReadFrequently: true });
  const small = document.createElement('canvas');
  small.width = COLS;
  small.height = ROWS;
  const to = small.getContext('2d', { willReadFrequently: true });
  if (!from || !to || !img.width || !img.height) return null;
  const fit = 128 / Math.max(img.width, img.height);
  from.drawImage(img, 0, 0, img.width * fit, img.height * fit);
  const { data } = from.getImageData(0, 0, 128, 128);
  let [x0, y0, x1, y1] = [128, 128, 0, 0];
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++)
      if (data[(y * 128 + x) * 4 + 3] > 60) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
  if (x1 <= x0) return null;
  const scale = LOGO_BOX / Math.max(x1 - x0, y1 - y0);
  const [w, h] = [(x1 - x0) * scale, (y1 - y0) * scale];
  to.imageSmoothingQuality = 'high';
  to.drawImage(big, x0, y0, x1 - x0, y1 - y0, (COLS - w) / 2, (ROWS - h) / 2, w, h);
  return { px: new Uint8Array(to.getImageData(0, 0, COLS, ROWS).data) };
}

/** Farthest the logo can be from its place, in cells: the photo is never quite straight. */
const SHIFT = 4;

/**
 * How different two logos look, from 0 (the same) to 1. A color that blends into its square (a blue
 * logo in a home game) cannot be seen, so each cell of one is put over the background of the other.
 */
export function logoDistance(a: LogoPrint, b: LogoPrint): number {
  const over = (p: LogoPrint, i: number, back: Uint8Array, row: number, q: LogoPrint, j: number) => {
    const o = p.px[i + 3] / 255;
    let far = 0;
    for (let c = 0; c < 3; c++) far += (p.px[i + c] * o + back[row * 3 + c] * (1 - o) - q.px[j + c]) ** 2;
    return Math.min(1, Math.sqrt(far) / 170);
  };
  const at = (dx: number, dy: number) => {
    let sum = 0;
    let weight = 0;
    for (let y = Math.max(0, -dy); y < Math.min(ROWS, ROWS - dy); y++)
      for (let x = Math.max(0, -dx); x < Math.min(COLS, COLS - dx); x++) {
        const i = (y * COLS + x) * 4;
        const j = ((y + dy) * COLS + x + dx) * 4;
        const o = Math.max(a.px[i + 3], b.px[j + 3]) / 255;
        if (!o) continue;
        weight += o;
        sum += o * Math.min(b.back ? over(a, i, b.back, y + dy, b, j) : 1, a.back ? over(b, j, a.back, y, a, i) : 1);
      }
    return weight ? sum / weight : 1;
  };
  // Every other cell first, then around the best one.
  let best = { d: 1, dx: 0, dy: 0 };
  const look = (dx: number, dy: number) => {
    const d = at(dx, dy);
    if (d < best.d) best = { d, dx, dy };
  };
  for (let dy = -SHIFT; dy <= SHIFT; dy += 2) for (let dx = -SHIFT; dx <= SHIFT; dx += 2) look(dx, dy);
  const { dx: cx, dy: cy } = best;
  for (let dy = cy - 1; dy <= cy + 1; dy++) for (let dx = cx - 1; dx <= cx + 1; dx++) if (dx !== cx || dy !== cy) look(dx, dy);
  return best.d;
}

/** The same logo is under 0.33 in a real photo, and two different ones over 0.43. */
const SAME = 0.37;
export const sameLogo = (a: LogoPrint, b: LogoPrint) => logoDistance(a, b) < SAME;

/** A logo whose team is known. */
export interface KnownLogo {
  team: string;
  logo: LogoPrint;
}

/** Whose logo it is, when one team is clearly closer than the others. */
export function teamOfLogo(logo: LogoPrint, known: KnownLogo[]): string | null {
  const best = new Map<string, { d: number; imported: boolean }>();
  for (const k of known) {
    const d = logoDistance(logo, k.logo);
    if (d < (best.get(k.team)?.d ?? 1)) best.set(k.team, { d, imported: !k.logo.back });
  }
  const [first, second] = [...best].sort((p, q) => p[1].d - q[1].d);
  if (!first) return null;
  const { d, imported } = first[1];
  const ahead = second ? second[1].d - d : 1;
  if (d < SAME && ahead > 0.05) return first[0];
  // An imported logo is not drawn exactly like the game's: a bit further is fine when, among many, no other comes near.
  return imported && best.size >= 10 && d < 0.46 && ahead > 0.12 ? first[0] : null;
}

/* Logos of your photos whose rival you confirmed, kept on this device so the next month knows them. */

const storeKey = (era: string) => `ui-calendar-logos-${era}`;
/** Per team: a few, because the background and, over the years, the logo change. */
const KEPT = 3;
type Stored = Record<string, [px: string, back: string][]>;
const pack = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unpack = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

function stored(era: string): Stored {
  try {
    const all = JSON.parse(localStorage.getItem(storeKey(era)) ?? '{}');
    return all && typeof all === 'object' ? all : {};
  } catch {
    return {};
  }
}

export function knownLogos(era: string): KnownLogo[] {
  try {
    return Object.entries(stored(era)).flatMap(([team, list]) => list.map(([px, back]) => ({ team, logo: { px: unpack(px), back: unpack(back) } })));
  } catch {
    return [];
  }
}

export function rememberLogos(era: string, list: KnownLogo[]) {
  const all = stored(era);
  const known = knownLogos(era);
  for (const { team, logo } of list) {
    // One just like it is there already.
    if (!logo.back || known.some((k) => k.team === team && logoDistance(k.logo, logo) < 0.12)) continue;
    known.push({ team, logo });
    all[team] = [[pack(logo.px), pack(logo.back)] as [string, string], ...(all[team] ?? [])].slice(0, KEPT);
  }
  try {
    localStorage.setItem(storeKey(era), JSON.stringify(all));
  } catch {
    /* No room: the rivals are chosen by hand again. */
  }
}
