import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { ERA, SEASONS, TEAM_MAP } from './data/era';
import { SeasonId } from './types/nba';

/**
 * Era-accurate team identities. Each entry applies from `from` onward (in the
 * active era's season order) until a later entry for the same team replaces it.
 * Only colours and names: no logos are bundled with the app.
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
}

const LOGO_KEY = 'team-crest-images-v1';
const MAX_LOGO_PX = 128;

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

/** Well-known filename slug → team ID mapping for logo zip imports. */
const SLUG_TO_TEAM: Record<string, string> = {
  'atlanta-hawks': 'ATL', 'boston-celtics': 'BOS', 'charlotte-hornets': 'CHA',
  'charlotte-bobcats': 'CHA', 'chicago-bulls': 'CHI', 'cleveland-cavaliers': 'CLE',
  'dallas-mavericks': 'DAL', 'denver-nuggets': 'DEN', 'detroit-pistons': 'DET',
  'golden-state-warriors': 'GSW', 'houston-rockets': 'HOU', 'indiana-pacers': 'IND',
  'la-clippers': 'LAC', 'los-angeles-clippers': 'LAC',
  'la-lakers': 'LAL', 'los-angeles-lakers': 'LAL',
  'miami-heat': 'MIA', 'milwaukee-bucks': 'MIL', 'minnesota-timberwolves': 'MIN',
  'new-jersey-nets': 'NJN', 'brooklyn-nets': 'NJN',
  'new-orleans-hornets': 'NOH', 'new-orleans-pelicans': 'NOH',
  'new-york-knicks': 'NYK', 'orlando-magic': 'ORL', 'philadelphia-76ers': 'PHI',
  'phoenix-suns': 'PHX', 'portland-trail-blazers': 'POR',
  'sacramento-kings': 'SAC', 'san-antonio-spurs': 'SAS',
  'seattle-supersonics': 'SEA', 'oklahoma-city-thunder': 'SEA',
  'toronto-raptors': 'TOR', 'utah-jazz': 'UTA',
  'vancouver-grizzlies': 'VAN', 'memphis-grizzlies': 'MEM',
  'washington-bullets': 'WAS', 'washington-wizards': 'WAS',
};

function slugFromFilename(name: string): string {
  // Remove directory paths & extension, lowercase, replace spaces/underscores with hyphens
  const base = name.split('/').pop()!.replace(/\.[^.]+$/, '').toLowerCase().replace(/[_ ]+/g, '-');
  return base;
}

/** Convert a Blob/File image to a crest-sized data URL. */
function blobToCrestDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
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
        resolve(canvas.toDataURL('image/png'));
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
  error?: string;
}

/**
 * Import team logos from a zip file. Each image inside is matched to a team ID
 * by its filename slug (e.g. "chicago-bulls.png" → CHI). Images are resized
 * and stored in localStorage, keyed by era.
 */
export async function importLogosFromZip(
  file: File,
  eraPrefix: string,
  currentLogos: Record<string, string>
): Promise<{ logos: Record<string, string>; result: BulkImportResult }> {
  const { BlobReader, ZipReader, BlobWriter } = await import('@zip.js/zip.js');
  const reader = new ZipReader(new BlobReader(file));
  const entries = await reader.getEntries();
  const next = { ...currentLogos };
  const skipped: string[] = [];
  let imported = 0;

  for (const entry of entries) {
    if (entry.directory || !entry.getData) continue;
    const name = entry.filename;
    // Skip non-image files and __MACOSX junk
    if (name.startsWith('__MACOSX') || name.startsWith('.')) continue;
    if (!/\.(png|jpg|jpeg|gif|svg|webp)$/i.test(name)) { skipped.push(name); continue; }
    // Skip files named "nba-logo" or similar (league logo, not a team)
    const slug = slugFromFilename(name);
    if (slug === 'nba-logo' || slug === 'nba') continue;

    const teamId = SLUG_TO_TEAM[slug];
    if (!teamId) { skipped.push(name); continue; }

    try {
      const blob = await entry.getData(new BlobWriter());
      const dataUrl = await blobToCrestDataUrl(blob);
      next[eraPrefix + teamId] = dataUrl;
      imported++;
    } catch {
      skipped.push(name);
    }
  }

  await reader.close();
  return { logos: next, result: { imported, skipped } };
}

interface TeamLookValue {
  season?: SeasonId;
  /** `real`: as the team was known in the real NBA that season (moves you may not have made yet). */
  getLook: (teamId: string, atSeason?: SeasonId, real?: boolean) => TeamLook | null;
  fullName: (teamId: string, real?: boolean) => string;
  hasCustomLogo: (teamId: string) => boolean;
  setLogo: (teamId: string, dataUrl: string) => boolean;
  clearLogo: (teamId: string) => void;
  bulkSetLogos: (logos: Record<string, string>) => boolean;
  logoCount: number;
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
  const [logos, setLogos] = useState<Record<string, string>>(loadLogos);
  const prefix = `${ERA.id}:`;

  const getLook = useCallback(
    (teamId: string, atSeason?: SeasonId, real?: boolean): TeamLook | null => {
      const identity = resolveIdentity(teamId, atSeason ?? season, real);
      if (!identity) return null;
      return { id: teamId, ...identity, logo: logos[prefix + teamId] };
    },
    [season, logos, prefix]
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
      bulkSetLogos: (newLogos) => {
        if (!saveLogos(newLogos)) return false;
        setLogos(newLogos);
        return true;
      },
      logoCount: Object.keys(logos).filter((k) => k.startsWith(prefix)).length,
      clearAllLogos: () => {
        const next = Object.fromEntries(Object.entries(logos).filter(([k]) => !k.startsWith(prefix)));
        saveLogos(next);
        setLogos(next);
      },
    }),
    [getLook, logos, prefix, season]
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
    bulkSetLogos: () => false,
    logoCount: 0,
    clearAllLogos: () => undefined,
    setLogo: () => false,
    clearLogo: () => undefined,
  };
}
