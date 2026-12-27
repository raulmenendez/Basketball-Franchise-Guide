/**
 * Turns a team's two colours into the app's brand palette (header, accent,
 * accent text and the retro stripe), keeping text readable on every surface.
 */

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]: RGB): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function luminance([r, g, b]: RGB): number {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const BLACK: RGB = [0, 0, 0];
const WHITE: RGB = [255, 255, 255];
const CREAM: RGB = hexToRgb('#f4e9d4'); // header text
const PAGE: RGB = hexToRgb('#faf6ee'); // light page background
const PAGE_DARK: RGB = hexToRgb('#0e1828'); // dark page background
const CARD_DARK: RGB = hexToRgb('#17243a'); // dark card background

/** White or black, whichever reads better on that colour. */
export const inkOn = (color: string) => (contrast(hexToRgb(color), WHITE) >= contrast(hexToRgb(color), hexToRgb('#111111')) ? '#ffffff' : '#111111');

/** Moves `c` towards `to` in small steps until `ok` holds (or it gets there). */
function shiftUntil(c: RGB, to: RGB, ok: (x: RGB) => boolean): RGB {
  for (let t = 0; t <= 1.0001; t += 0.04) {
    const x = mix(c, to, t);
    if (ok(x)) return x;
  }
  return to;
}

export interface TeamPalette {
  /** Header, dark cards and text on accent buttons. */
  navy: string;
  /** Header in dark mode. */
  navyDeep: string;
  /** Buttons, active markers and highlights. */
  accent: string;
  /** Accent used as text on the light page. */
  inkLight: string;
  /** Accent used as text on the dark page. */
  inkDark: string;
  /** The three bands of the stripe under the header. */
  stripes: [string, string, string];
}

export function teamPalette(primary: string, secondary: string): TeamPalette {
  const p = hexToRgb(primary);
  const s = hexToRgb(secondary);
  const [darker, lighter] = luminance(p) <= luminance(s) ? [p, s] : [s, p];

  // Header: dark enough for cream text, but never a flat pure black.
  let navy = shiftUntil(darker, BLACK, (x) => contrast(x, CREAM) >= 9);
  if (luminance(navy) < 0.007) navy = shiftUntil(navy, WHITE, (x) => luminance(x) >= 0.007);

  // Accent: the other colour, lifted if it melts into the header, and kept
  // visible against the light page (silver, white).
  let accent = lighter;
  // Deepen the header first (keeps the accent's true colour, e.g. red stays red, not pink).
  if (contrast(accent, navy) < 2.8) {
    const base = navy;
    navy = shiftUntil(base, BLACK, (x) => contrast(accent, x) >= 2.8 || contrast(x, base) >= 1.8);
  }
  if (contrast(accent, navy) < 2.8) accent = shiftUntil(accent, WHITE, (x) => contrast(x, navy) >= 2.8);
  if (contrast(accent, PAGE) < 1.3) {
    // Too pale to show up on the page: use the darker colour lifted instead.
    const lifted = shiftUntil(darker, WHITE, (x) => contrast(x, navy) >= 2.8);
    accent = contrast(lifted, PAGE) >= 1.3 ? lifted : shiftUntil(accent, BLACK, (x) => contrast(x, PAGE) >= 1.3);
  }

  const inkLight = shiftUntil(accent, BLACK, (x) => contrast(x, PAGE) >= 4.5);
  const inkDark = shiftUntil(accent, WHITE, (x) => contrast(x, PAGE_DARK) >= 4.5 && contrast(x, CARD_DARK) >= 4);

  return {
    navy: rgbToHex(navy),
    navyDeep: rgbToHex(mix(navy, BLACK, 0.35)),
    accent: rgbToHex(accent),
    inkLight: rgbToHex(inkLight),
    inkDark: rgbToHex(inkDark),
    stripes: [primary, secondary, rgbToHex(accent)],
  };
}

export interface HeroPalette {
  /** Bar and big header of your team: its main colour, dark enough for white text. */
  bg: string;
  /** Slanted block behind the logo: the second colour or, when it would melt into the band, white. */
  slab: string;
  /** Abbreviation on that block, for a team without a logo. */
  onSlab: string;
  /** Active markers on the bar. */
  accent: string;
}

export function heroPalette(primary: string, secondary: string): HeroPalette {
  const bg = shiftUntil(hexToRgb(primary), BLACK, (x) => contrast(x, WHITE) >= 5);
  const second = hexToRgb(secondary);
  const slab = contrast(second, bg) >= 1.6 ? second : WHITE;
  return {
    bg: rgbToHex(bg),
    slab: rgbToHex(slab),
    onSlab: rgbToHex(contrast(slab, WHITE) >= 2.6 ? WHITE : bg),
    accent: rgbToHex(luminance(second) > luminance(bg) && contrast(second, bg) >= 3 ? second : WHITE),
  };
}
