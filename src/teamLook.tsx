import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ERA, SEASONS, TEAM_MAP } from './data/era';
import { ERA_DATASETS } from './data/eras';
import { clearBigLogos, loadBigLogo, loadHistoricLogos, saveBigLogos, saveHistoricLogos } from './logoStore';
import { LEAGUE, leagueFromFilename, saveLeagueLogo } from './leagueLogo';
import { SeasonId } from './types/nba';

/**
 * Era-accurate team identities. Each entry applies from `from` onward (in the
 * active era's season order) until a later entry for the same team replaces it.
 * Only colours and names: no logos are bundled with the app (the player can import them).
 */
interface IdentityChange {
  teamId: string;
  from: SeasonId;
  primary: string;
  secondary: string;
  city?: string;
  name?: string;
  /** Short code shown on the crest when it differs from the team id (VAN → MEM). */
  abbr?: string;
  /** Only in the read-only real-NBA view: a move the player decides on in their own league (e.g. Seattle → OKC). */
  realOnly?: boolean;
}

const IDENTITY_CHANGES: IdentityChange[] = [
  // ---- Magic vs. Bird Era (1983–1991) ----
  { teamId: 'LAC', from: '1983-84', primary: '#006BB6', secondary: '#ED174C', abbr: 'SDC' }, // San Diego Clippers
  { teamId: 'LAC', from: '1984-85', primary: '#C8102E', secondary: '#1D428A', city: 'Los Angeles' }, // San Diego → Los Angeles
  // Spurs: silver & black until the 1989 "Fiesta" look (teal, pink, orange)
  { teamId: 'SAS', from: '1983-84', primary: '#000000', secondary: '#C4CED4' },
  { teamId: 'SAS', from: '1989-90', primary: '#000000', secondary: '#00B2A9' },
  // Kings: royal blue & red (blue road jerseys) until purple arrived in 1994
  { teamId: 'SAC', from: '1983-84', primary: '#1D428A', secondary: '#D21033', abbr: 'KC' }, // Kansas City Kings
  { teamId: 'SAC', from: '1985-86', primary: '#1D428A', secondary: '#D21033', city: 'Sacramento' }, // Kansas City → Sacramento

  // ---- Jordan Era (1991–2002) ----
  // Opening-night 1991–92 looks that differ from the modern defaults
  { teamId: 'SAC', from: '1991-92', primary: '#1D428A', secondary: '#D21033' }, // blue & red until 1994
  { teamId: 'MIL', from: '1991-92', primary: '#00471B', secondary: '#C8102E' }, // green & red until 1993
  { teamId: 'DEN', from: '1991-92', primary: '#1D5DB8', secondary: '#FDB927' }, // rainbow-skyline era until 1993
  { teamId: 'TOR', from: '1995-96', primary: '#5B2B82', secondary: '#CE1141' }, // purple, red & black
  // Rebrands
  { teamId: 'MIL', from: '1993-94', primary: '#00471B', secondary: '#702F8A' }, // green & purple
  { teamId: 'DEN', from: '1993-94', primary: '#0E2240', secondary: '#FEC524' }, // navy, gold & red
  { teamId: 'SAC', from: '1994-95', primary: '#5A2D81', secondary: '#63727A' }, // purple & silver
  { teamId: 'CLE', from: '1994-95', primary: '#00539B', secondary: '#111111' }, // blue, black & orange
  { teamId: 'ATL', from: '1995-96', primary: '#C8102E', secondary: '#000000' }, // red, black & gold
  { teamId: 'HOU', from: '1995-96', primary: '#002B5C', secondary: '#CE1141' }, // navy, red & silver
  { teamId: 'SEA', from: '1995-96', primary: '#00653A', secondary: '#B5121B' }, // green, red & bronze
  { teamId: 'DET', from: '1996-97', primary: '#006E6E', secondary: '#7A1F2B' }, // teal & burgundy
  { teamId: 'UTA', from: '1996-97', primary: '#3E2680', secondary: '#B87333' }, // purple & copper
  { teamId: 'WAS', from: '1997-98', primary: '#002B5C', secondary: '#B88A3C', name: 'Wizards' }, // Bullets → Wizards
  { teamId: 'GSW', from: '1997-98', primary: '#0B2265', secondary: '#F15A29' }, // navy & orange
  { teamId: 'NJN', from: '1997-98', primary: '#002A60', secondary: '#8A8D8F' }, // navy, red & silver
  { teamId: 'PHI', from: '1997-98', primary: '#111111', secondary: '#C8102E' }, // black, red & gold
  { teamId: 'DET', from: '2001-02', primary: '#C8102E', secondary: '#1D42BA' }, // back to red & blue
  { teamId: 'DAL', from: '2001-02', primary: '#00538C', secondary: '#B8C4CA' }, // blue & silver
  { teamId: 'SEA', from: '2001-02', primary: '#00653A', secondary: '#FFC200' }, // green & gold again
  { teamId: 'VAN', from: '2001-02', primary: '#5D76A9', secondary: '#12173F', city: 'Memphis', abbr: 'MEM' }, // Vancouver → Memphis

  // ---- Kobe Era (2002–2010) ----
  // Opening-night 2002–03 looks that differ from the modern defaults
  { teamId: 'ATL', from: '2002-03', primary: '#C8102E', secondary: '#000000' }, // red, black & gold until 2007
  { teamId: 'CLE', from: '2002-03', primary: '#00539B', secondary: '#111111' }, // blue, black & orange until 2003
  { teamId: 'HOU', from: '2002-03', primary: '#002B5C', secondary: '#CE1141' }, // navy & red pinstripes until 2003
  { teamId: 'PHI', from: '2002-03', primary: '#111111', secondary: '#C8102E' }, // black, red & gold until 2009
  { teamId: 'WAS', from: '2002-03', primary: '#002B5C', secondary: '#B88A3C' }, // blue, black & bronze until 2011
  { teamId: 'TOR', from: '2002-03', primary: '#5B2B82', secondary: '#CE1141' }, // purple, red & black
  // Rebrands
  { teamId: 'CLE', from: '2003-04', primary: '#860038', secondary: '#FDBB30' }, // wine & gold
  { teamId: 'HOU', from: '2003-04', primary: '#CE1141', secondary: '#C4CED4' }, // red & silver
  { teamId: 'TOR', from: '2003-04', primary: '#CE1141', secondary: '#000000' }, // red takes over from purple
  { teamId: 'DEN', from: '2003-04', primary: '#4D90CD', secondary: '#FDB927' }, // powder blue & gold
  { teamId: 'UTA', from: '2004-05', primary: '#002B5C', secondary: '#8DB6DC' }, // navy, ice blue & purple
  { teamId: 'MIL', from: '2006-07', primary: '#00471B', secondary: '#C8102E' }, // green, red & silver
  { teamId: 'ATL', from: '2007-08', primary: '#C8102E', secondary: '#002B5C' }, // red & navy
  { teamId: 'PHI', from: '2009-10', primary: '#006BB6', secondary: '#ED174C' }, // back to red, white & blue
  // Hurricane Katrina: the Hornets played in Oklahoma City for two seasons
  { teamId: 'NOH', from: '2005-06', primary: '#00778B', secondary: '#C8A970', city: 'New Orleans/Oklahoma City' },
  { teamId: 'NOH', from: '2007-08', primary: '#00778B', secondary: '#C8A970', city: 'New Orleans' },
  // Seattle → Oklahoma City (2008). In your league it only happens if you allow it, so only the real view shows it
  { teamId: 'SEA', from: '2008-09', primary: '#007AC1', secondary: '#EF3B24', city: 'Oklahoma City', name: 'Thunder', abbr: 'OKC', realOnly: true },

  // ---- LeBron Era (2010–2016) ----
  // In MyNBA these happen on their own at the real date, so your league shows them too
  { teamId: 'NJN', from: '2012-13', primary: '#000000', secondary: '#777D84', city: 'Brooklyn', abbr: 'BKN' }, // New Jersey → Brooklyn
  { teamId: 'NOH', from: '2013-14', primary: '#0C2340', secondary: '#C8102E', name: 'Pelicans', abbr: 'NOP' }, // Hornets → Pelicans
  { teamId: 'CHA', from: '2014-15', primary: '#1D1160', secondary: '#00788C', name: 'Hornets' }, // Bobcats → Hornets
  { teamId: 'WAS', from: '2011-12', primary: '#002B5C', secondary: '#E31837' }, // red, white & blue again
  { teamId: 'MIL', from: '2015-16', primary: '#00471B', secondary: '#EEE1C6' }, // green & cream
];

export interface TeamLook {
  id: string;
  /** Code shown on the crest (usually the id). */
  abbr: string;
  city: string;
  name: string;
  primary: string;
  secondary: string;
  logo?: string;
  /** Where that logo is kept, when it came from a zip: the big one has the same key. */
  logoKey?: string;
}

const LOGO_KEY = 'team-crest-images-v1';
const MAX_LOGO_PX = 128;
const BIG_LOGO_PX = 480;

function loadLogos(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LOGO_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveLogos(logos: Record<string, string>) {
  try {
    localStorage.setItem(LOGO_KEY, JSON.stringify(logos));
    return true;
  } catch {
    return false;
  }
}

/** Shrinks an image file to a small square PNG data URL so it fits in local storage. */
export function fileToCrestDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_LOGO_PX / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = MAX_LOGO_PX;
      canvas.height = MAX_LOGO_PX;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('canvas'));
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (MAX_LOGO_PX - w) / 2, (MAX_LOGO_PX - h) / 2, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    img.src = url;
  });
}

/** Lowercase, accent-free, hyphenated slug ("LA Clippers" → "la-clippers"). */
function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Spelling variants of the same team name, folded into one slug. */
const SLUG_ALIASES: Record<string, string> = {
  'seattle-sonics': 'seattle-supersonics',
  'charlotte-hornets-no': 'charlotte-hornets',
  'new-orleans-oklahoma-city-hornets': 'new-orleans-hornets',
  'philadelphia-sixers': 'philadelphia-76ers',
  'portland-trailblazers': 'portland-trail-blazers',
  'golden-state': 'golden-state-warriors',
};

/** Canonical name slug, used both for file names and for a team's look in a season. */
export function canonicalTeamSlug(raw: string): string {
  let s = slugify(raw);
  if (s.startsWith('la-')) s = 'los-angeles-' + s.slice(3);
  return SLUG_ALIASES[s] ?? s;
}

/** Every team name the app knows in any era (Kansas City Kings, Seattle SuperSonics…). */
let knownSlugs: Set<string> | null = null;
function knownTeamSlugs(): Set<string> {
  if (knownSlugs) return knownSlugs;
  const set = new Set<string>();
  const baseById: Record<string, { city: string; name: string }> = {};
  for (const d of Object.values(ERA_DATASETS)) {
    for (const t of d.teams) {
      set.add(canonicalTeamSlug(`${t.city} ${t.name}`));
      baseById[t.id] ??= { city: t.city, name: t.name };
    }
  }
  for (const c of IDENTITY_CHANGES) {
    const base = baseById[c.teamId];
    if (base) set.add(canonicalTeamSlug(`${c.city ?? base.city} ${c.name ?? base.name}`));
  }
  knownSlugs = set;
  return set;
}

const PRESENT = 9999;

export interface ParsedLogoName {
  slug: string;
  /** First and last season (by the year it ends) the logo was used; 0–9999 when the name has no years. */
  from: number;
  to: number;
  dated: boolean;
}

/**
 * Reads a logo file name such as "seattle-sonics-1996-2001.png",
 * "oklahoma-city-thunder-2009-present.png", "portland-trail-blazers-2003.png"
 * or just "chicago-bulls.png". Years are the year each season ends
 * (1991-92 → 1992), as the NBA counts them.
 */
export function parseLogoFilename(name: string): ParsedLogoName | null {
  const base = slugify(name.split('/').pop()!.replace(/\.[^.]+$/, ''));
  if (!base) return null;
  const range = base.match(/^(.+?)-(\d{4})-(\d{4}|present|actual|actualidad|hoy|now)$/);
  if (range) {
    const to = /^\d{4}$/.test(range[3]) ? Number(range[3]) : PRESENT;
    return { slug: canonicalTeamSlug(range[1]), from: Number(range[2]), to, dated: true };
  }
  const season = base.match(/^(.+?)-(\d{4})-(\d{2})$/); // a single season written 1991-92
  if (season) {
    const end = Number(season[2]) + 1;
    return { slug: canonicalTeamSlug(season[1]), from: end, to: end, dated: true };
  }
  const single = base.match(/^(.+?)-(\d{4})$/);
  if (single) return { slug: canonicalTeamSlug(single[1]), from: Number(single[2]), to: Number(single[2]), dated: true };
  return { slug: canonicalTeamSlug(base), from: 0, to: PRESENT, dated: false };
}

function logoKey(p: ParsedLogoName) {
  return p.dated ? `${p.slug}@${p.from}-${p.to === PRESENT ? 'present' : p.to}` : `${p.slug}@any`;
}

type LogoIndex = Record<string, ParsedLogoName[]>;
function indexLogos(keys: string[]): LogoIndex {
  const idx: LogoIndex = {};
  for (const key of keys) {
    const [slug, range] = key.split('@');
    let from = 0;
    let to = PRESENT;
    let dated = false;
    const m = range?.match(/^(\d{4})-(\d{4}|present)$/);
    if (m) {
      from = Number(m[1]);
      to = m[2] === 'present' ? PRESENT : Number(m[2]);
      dated = true;
    }
    (idx[slug] ??= []).push({ slug, from, to, dated });
  }
  return idx;
}

/**
 * The logo a team wore in the season ending in `year`: the newest one whose range
 * covers it. When two ranges touch (Hawks 2008-2015 and 2015-2020) the older logo
 * keeps the shared year, since the new one arrived the following season. With no logo for that year, a file
 * without years wins, then the closest earlier logo (Seattle keeps its last
 * SuperSonics logo if you never move the team), then the closest later one.
 */
function pickLogoKey(list: ParsedLogoName[] | undefined, year: number): string | null {
  if (!list?.length) return null;
  const dated = list.filter((l) => l.dated);
  const covering = dated.filter((l) => l.from <= year && year <= l.to).sort((a, b) => b.from - a.from);
  if (covering.length) {
    // Newest logo first, except on a shared boundary year, which belongs to the older one.
    const newest = covering[0];
    const endingHere = newest.from === year ? covering.find((l) => l !== newest && l.to === year) : undefined;
    return logoKey(endingHere ?? newest);
  }
  const any = list.find((l) => !l.dated);
  if (any) return logoKey(any);
  const earlier = dated.filter((l) => l.to < year).sort((a, b) => b.to - a.to);
  if (earlier.length) return logoKey(earlier[0]);
  const later = dated.filter((l) => l.from > year).sort((a, b) => a.from - b.from);
  return later.length ? logoKey(later[0]) : null;
}

/** "1991-92" → 1992. */
function seasonEndYear(season: SeasonId): number {
  const start = Number(String(season).slice(0, 4));
  return Number.isFinite(start) ? start + 1 : 0;
}

/** The image centred in a square, at the size of the crests and at the one of the header. */
function drawLogo(img: CanvasImageSource, width: number, height: number): ImportedLogo {
  const at = (size: number, type: string) => {
    // Small pictures are not enlarged in their box, except in the big one, where the header sizes the box.
    const fit = size / Math.max(width || 1, height || 1);
    const scale = size > MAX_LOGO_PX ? fit : Math.min(1, fit);
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return canvas.toDataURL(type, 0.92);
  };
  // A whole history is ~130 logos: the big ones go in WebP (PNG where the browser cannot write it).
  return { small: at(MAX_LOGO_PX, 'image/png'), big: at(BIG_LOGO_PX, 'image/webp') };
}

interface ImportedLogo {
  small: string;
  big: string;
}

async function blobToLogo(blob: Blob): Promise<ImportedLogo> {
  // Fast path: decode straight from the bytes, without a base64 round trip.
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob);
      const out = drawLogo(bmp, bmp.width, bmp.height);
      bmp.close();
      return out;
    } catch {
      /* SVG and some formats need the <img> path below */
    }
  }
  return blobToLogoViaImg(blob);
}

function blobToLogoViaImg(blob: Blob): Promise<ImportedLogo> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          resolve(drawLogo(img, img.width, img.height));
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => reject(new Error('image'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('read'));
    reader.readAsDataURL(blob);
  });
}

export interface BulkImportResult {
  imported: number;
  skipped: string[];
  /** The zip had the logo of the league too */
  league?: boolean;
  error?: string;
}

/**
 * Reads team logos from a zip. Each image is matched to a team name and the
 * seasons it was used by its file name (see parseLogoFilename), so one zip can
 * hold every logo of every franchise, including moved or renamed ones.
 */
export async function importLogosFromZip(
  file: File,
  onProgress?: (done: number, total: number) => void
): Promise<{ logos: Record<string, string>; big: Record<string, string>; result: BulkImportResult }> {
  const { BlobReader, ZipReader, BlobWriter } = await import('@zip.js/zip.js');
  const reader = new ZipReader(new BlobReader(file));
  const entries = await reader.getEntries();
  const known = knownTeamSlugs();
  const logos: Record<string, string> = {};
  const big: Record<string, string> = {};
  const skipped: string[] = [];
  let league = false;

  const todo: { read: () => Promise<Blob>; key: string; baseName: string }[] = [];
  for (const entry of entries) {
    if (entry.directory || !entry.getData) continue;
    const name = entry.filename;
    const baseName = name.split('/').pop() ?? '';
    if (name.startsWith('__MACOSX') || baseName.startsWith('.')) continue;
    if (!/\.(png|jpg|jpeg|gif|svg|webp)$/i.test(name)) { skipped.push(baseName); continue; }
    const of = leagueFromFilename(name);
    if (of) {
      // The logo of the league is kept apart; the ones of other leagues are not for this app.
      if (of !== LEAGUE.name) continue;
      try {
        await saveLeagueLogo(await entry.getData(new BlobWriter(/\.svg$/i.test(name) ? 'image/svg+xml' : undefined)));
        league = true;
      } catch {
        skipped.push(baseName);
      }
      continue;
    }
    const parsed = parseLogoFilename(name);
    if (!parsed) continue;
    if (!known.has(parsed.slug)) { skipped.push(baseName); continue; }
    const getData = entry.getData.bind(entry);
    todo.push({ read: () => getData(new BlobWriter()), key: logoKey(parsed), baseName });
  }

  // A few at a time: phones decode images much faster in parallel.
  let done = 0;
  onProgress?.(0, todo.length);
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      const { read, key, baseName } = todo[next++];
      try {
        const blob = await read();
        const logo = await blobToLogo(blob);
        logos[key] = logo.small;
        big[key] = logo.big;
      } catch {
        skipped.push(baseName);
      }
      onProgress?.(++done, todo.length);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));

  await reader.close();
  return { logos, big, result: { imported: Object.keys(logos).length, skipped, league } };
}

interface TeamLookValue {
  season?: SeasonId;
  /** `real`: as the team was known in the real NBA that season (moves you may not have made yet). */
  getLook: (teamId: string, atSeason?: SeasonId, real?: boolean) => TeamLook | null;
  fullName: (teamId: string, real?: boolean) => string;
  hasCustomLogo: (teamId: string) => boolean;
  setLogo: (teamId: string, dataUrl: string) => boolean;
  clearLogo: (teamId: string) => void;
  /** Adds logos read by importLogosFromZip (shared by every era). */
  importHistoricLogos: (logos: Record<string, string>, big: Record<string, string>) => Promise<boolean>;
  /** Logos imported from a zip (all eras) plus ones set by hand in this era. */
  logoCount: number;
  /** Teams of this era that have a logo for the given season. */
  teamsWithLogo: (season?: SeasonId) => number;
  clearAllLogos: () => void;
}

const TeamLookContext = createContext<TeamLookValue | null>(null);

type IdentityData = { teamMap: typeof TEAM_MAP; seasons: typeof SEASONS };

export function resolveIdentity(teamId: string, season: SeasonId, real = false, data?: IdentityData) {
  const teamMap = data?.teamMap ?? TEAM_MAP;
  const seasons = data?.seasons ?? SEASONS;
  const seasonIndex = (id: SeasonId) => seasons.findIndex((s) => s.id === id);
  const team = teamMap[teamId];
  if (!team) return null;
  const current = seasonIndex(season);
  let look = { primary: team.primaryColor, secondary: team.secondaryColor, city: team.city, name: team.name, abbr: team.id };
  if (current < 0) return look;
  let best = -1;
  for (const c of IDENTITY_CHANGES) {
    if (c.teamId !== teamId || (c.realOnly && !real)) continue;
    const idx = seasonIndex(c.from);
    if (idx < 0 || idx > current || idx < best) continue;
    best = idx;
    look = { primary: c.primary, secondary: c.secondary, city: c.city ?? team.city, name: c.name ?? team.name, abbr: c.abbr ?? team.id };
  }
  return look;
}

/** "City Name" as the team was known in a given season of the active era. */
export function teamFullName(teamId: string, season: SeasonId, real = false): string {
  const look = resolveIdentity(teamId, season, real);
  return look ? `${look.city} ${look.name}` : teamId;
}

export function TeamLookProvider({ season, children }: { season: SeasonId; children: ReactNode }) {
  // Hand-picked crests (per era, localStorage) win over the imported history.
  const [logos, setLogos] = useState<Record<string, string>>(loadLogos);
  const [historic, setHistoric] = useState<Record<string, string>>({});
  const prefix = `${ERA.id}:`;

  useEffect(() => {
    let alive = true;
    void loadHistoricLogos().then((h) => alive && setHistoric(h));
    return () => {
      alive = false;
    };
  }, []);

  const historicIndex = useMemo(() => indexLogos(Object.keys(historic)), [historic]);

  const getLook = useCallback(
    (teamId: string, atSeason?: SeasonId, real?: boolean): TeamLook | null => {
      const at = atSeason ?? season;
      const identity = resolveIdentity(teamId, at, real);
      if (!identity) return null;
      let logo = logos[prefix + teamId];
      let logoKey: string | undefined;
      if (!logo) {
        const key = pickLogoKey(historicIndex[canonicalTeamSlug(`${identity.city} ${identity.name}`)], seasonEndYear(at));
        if (key) {
          logo = historic[key];
          logoKey = key;
        }
      }
      return { id: teamId, ...identity, logo, logoKey };
    },
    [season, logos, prefix, historic, historicIndex]
  );

  const value = useMemo<TeamLookValue>(
    () => ({
      season,
      getLook,
      fullName: (teamId, real) => teamFullName(teamId, season, real),
      hasCustomLogo: (teamId) => Boolean(logos[prefix + teamId]),
      setLogo: (teamId, dataUrl) => {
        const next = { ...logos, [prefix + teamId]: dataUrl };
        if (!saveLogos(next)) return false;
        setLogos(next);
        return true;
      },
      clearLogo: (teamId) => {
        const next = { ...logos };
        delete next[prefix + teamId];
        saveLogos(next);
        setLogos(next);
      },
      importHistoricLogos: async (incoming, big) => {
        // A team in the new zip replaces all of that team's earlier logos, so renamed ranges don't linger.
        const slugs = new Set(Object.keys(incoming).map((k) => k.split('@')[0]));
        const next = { ...Object.fromEntries(Object.entries(historic).filter(([k]) => !slugs.has(k.split('@')[0]))), ...incoming };
        if (!(await saveHistoricLogos(next, true))) return false;
        await saveBigLogos(big);
        setHistoric(next);
        return true;
      },
      logoCount: Object.keys(historic).length + Object.keys(logos).filter((k) => k.startsWith(prefix)).length,
      teamsWithLogo: (at) => Object.keys(TEAM_MAP).filter((id) => getLook(id, at)?.logo).length,
      clearAllLogos: () => {
        const next = Object.fromEntries(Object.entries(logos).filter(([k]) => !k.startsWith(prefix)));
        saveLogos(next);
        setLogos(next);
        void saveHistoricLogos({}, true);
        void clearBigLogos();
        setHistoric({});
      },
    }),
    [getLook, logos, prefix, season, historic]
  );

  return <TeamLookContext.Provider value={value}>{children}</TeamLookContext.Provider>;
}

export function useTeamLook(): TeamLookValue {
  const ctx = useContext(TeamLookContext);
  if (ctx) return ctx;
  return {
    getLook: (teamId) => {
      const team = TEAM_MAP[teamId];
      return team
        ? { id: teamId, abbr: teamId, city: team.city, name: team.name, primary: team.primaryColor, secondary: team.secondaryColor }
        : null;
    },
    fullName: (teamId) => {
      const team = TEAM_MAP[teamId];
      return team ? `${team.city} ${team.name}` : teamId;
    },
    hasCustomLogo: () => false,
    importHistoricLogos: async () => false,
    logoCount: 0,
    teamsWithLogo: () => 0,
    clearAllLogos: () => undefined,
    setLogo: () => false,
    clearLogo: () => undefined,
  };
}

/**
 * A team's logo for the header: the big one, or the small one while there is no other. `small` says that it was
 * imported before the app kept big ones, so importing the zip again makes it sharper.
 */
export function useBigLogo(look: TeamLook | null | undefined): { src?: string; small: boolean } {
  const { logo, logoKey } = look ?? {};
  const [big, setBig] = useState<{ of: string; src: string | null } | null>(null);
  useEffect(() => {
    if (!logo || !logoKey) return;
    let alive = true;
    void loadBigLogo(logoKey).then((src) => alive && setBig({ of: logo, src }));
    return () => {
      alive = false;
    };
  }, [logo, logoKey]);
  const mine = logoKey && big?.of === logo ? big : null;
  return { src: mine?.src ?? logo, small: Boolean(mine && !mine.src) };
}
