import { useEffect, useState } from 'react';
import type { EraId } from '../data/eras';
import { Player, SeasonId } from '../types/nba';

/** [name, position, games, games started, minutes per game] from Wikipedia (see scripts/build-real-rosters.mjs). */
export type RealPlayerRow = [name: string, pos: Player['pos'], games: number, gamesStarted: number, mpg: number];

export interface RealTeamSeason {
  w: number | null;
  l: number | null;
  playoffs: boolean | null;
  /** First 5 = most frequent starters (PG→C); the rest = next players by minutes. */
  players: RealPlayerRow[];
}

export interface RealEraData {
  source: string;
  seasons: Partial<Record<SeasonId, Record<string, RealTeamSeason>>>;
}

const cache: Partial<Record<EraId, RealEraData>> = {};

function loadEra(era: EraId): Promise<RealEraData> {
  const p =
    era === 'modern'
      ? import('../data/real/modern.json')
      : era === 'steph'
      ? import('../data/real/steph.json')
      : era === 'lebron'
      ? import('../data/real/lebron.json')
      : era === 'kobe'
      ? import('../data/real/kobe.json')
      : era === 'magic'
        ? import('../data/real/magic.json')
        : import('../data/real/jordan.json');
  return p.then((m) => (cache[era] = m.default as unknown as RealEraData));
}

/** Real-life rosters for the era, loaded on demand (kept out of the main bundle). */
export function useRealRosters(era: EraId): RealEraData | null {
  const [data, setData] = useState<RealEraData | null>(cache[era] ?? null);
  useEffect(() => {
    if (cache[era]) {
      setData(cache[era]!);
      return;
    }
    let alive = true;
    loadEra(era).then((d) => alive && setData(d)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [era]);
  return data;
}

/** The real season to compare against (every app season maps to itself). */
export function realSeasonFor(season: SeasonId): SeasonId {
  return season;
}

export const normalizeName = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '')
    .replace(/[^a-z0-9]/g, '');

/** Real-roster names that differ from the names used in the app. */
export const ALIASES: Record<string, string> = {
  mettaworldpeace: 'ronartest',
  armengilliam: 'armongilliam',
  // LeBron Era: Wikipedia uses today's names or full names
  ronartest: 'mettaworldpeace',
  eneskanterfreedom: 'eneskanter',
  oleksiyalexlen: 'alexlen',
};

export type NameIndex = Map<string, Player>;

export function buildNameIndex(players: Player[]): NameIndex {
  const index: NameIndex = new Map();
  for (const p of players) {
    const key = normalizeName(p.name);
    if (!index.has(key)) index.set(key, p);
    // Namesakes (two Eddie Johnsons in 1983–84) are kept as key#2, key#3…
    else for (let n = 2; ; n++) if (!index.has(`${key}#${n}`)) { index.set(`${key}#${n}`, p); break; }
  }
  return index;
}

/** Player with that real name; among namesakes, the one in `prefer` (e.g. the team's live roster). */
export function findPlayer(index: NameIndex, realName: string, prefer?: Set<string>): Player | undefined {
  const key = index.has(normalizeName(realName)) ? normalizeName(realName) : ALIASES[normalizeName(realName)] ?? '';
  const first = index.get(key);
  if (first && prefer && !prefer.has(first.id)) {
    for (let n = 2, p = index.get(`${key}#2`); p; p = index.get(`${key}#${++n}`)) if (prefer.has(p.id)) return p;
  }
  return first;
}

/** Location value for players retired in your league. */
export const RETIRED_LOCATION = 'RETIRED';

export type RealMatch = 'starter' | 'rotation';

export interface RealRowComparison {
  row: RealPlayerRow;
  isStarter: boolean;
  player?: Player; // undefined = not tracked by the app
  onRoster: boolean;
  /** Played for this team this season and left in a mid-season move you already made: counts as done. */
  leftMidSeason: boolean;
  liveTeamId?: string; // team in your league, RETIRED_LOCATION, or undefined (free agent)
}

export interface TeamComparison {
  rows: RealRowComparison[];
  startersOnRoster: number;
  startersTracked: number;
  rotationOnRoster: number;
  rotationTracked: number;
  /** Live players found in the real top rotation, by player id. */
  liveMatches: Map<string, RealMatch>;
}

export function compareTeam(
  real: RealTeamSeason,
  liveRosterIds: Set<string>,
  index: NameIndex,
  locations: Record<string, string>,
  /** Ids of players this team moved out in mid-season moves you already made. */
  leftMidSeasonIds: Set<string> = new Set()
): TeamComparison {
  const liveMatches = new Map<string, RealMatch>();
  const rows = real.players.map((row, i) => {
    const player = findPlayer(index, row[0], liveRosterIds);
    const isStarter = i < 5;
    const onRoster = !!player && liveRosterIds.has(player.id);
    if (player && onRoster) liveMatches.set(player.id, isStarter ? 'starter' : 'rotation');
    return {
      row,
      isStarter,
      player,
      onRoster,
      leftMidSeason: !!player && !onRoster && leftMidSeasonIds.has(player.id),
      liveTeamId: player && !onRoster ? locations[player.id] : undefined,
    };
  });
  const done = (r: RealRowComparison) => r.onRoster || r.leftMidSeason;
  const starters = rows.filter((r) => r.isStarter && r.player);
  const all = rows.filter((r) => r.player);
  return {
    rows,
    startersOnRoster: starters.filter(done).length,
    startersTracked: starters.length,
    rotationOnRoster: all.filter(done).length,
    rotationTracked: all.length,
    liveMatches,
  };
}
