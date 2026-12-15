import data from './real/jerseys.json';
import { Player, SeasonId } from '../types/nba';

/**
 * Jersey numbers from the rosters of the Wikipedia team-season articles (see scripts/build-real-rosters.mjs).
 * Per era: player name → [season start year, team id, number], oldest first; year 0 is the single number
 * the player article gives when the rosters have none.
 */
type Entry = [number, string, string];
const ERAS = (data as unknown as { eras: Record<string, Record<string, Entry[]>> }).eras ?? {};

const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b/g, '').replace(/[^a-z0-9]/g, '');

/** App names whose Wikipedia rosters use another name. */
const ALIASES: Record<string, string> = {
  'Metta World Peace': 'Ron Artest', 'Patty Mills': 'Patrick Mills', 'Tiny Archibald': 'Nate Archibald',
  'Ish Smith': 'Ishmael Smith', 'J.J. Barea': 'José Juan Barea',
};

const indexes: Record<string, Map<string, Entry[]>> = {};
/** Name → rosters for one era, or for every era with '*'. */
function index(era: string) {
  if (!indexes[era]) {
    const map = new Map<string, Entry[]>();
    for (const e of era === '*' ? Object.keys(ERAS) : [era]) {
      for (const [name, list] of Object.entries(ERAS[e] ?? {})) {
        const key = norm(name);
        map.set(key, [...(map.get(key) ?? []), ...list].sort((a, b) => a[0] - b[0]));
      }
    }
    indexes[era] = map;
  }
  return indexes[era];
}
const lookup = (era: string, name: string) => {
  for (const n of ALIASES[name] ? [name, ALIASES[name]] : [name]) {
    const list = index(era).get(norm(n)) ?? index('*').get(norm(n));
    if (list?.length) return list;
  }
  return undefined;
};

const startYear = (season?: SeasonId | string) => (season ? parseInt(season.slice(0, 4), 10) : NaN);

/**
 * The number a player wore with `teamId` in `season`: the latest roster up to that season with that team,
 * then his first one with that team, then his number that season anywhere, then the first one we know.
 * Players missing from the era's rosters (waived before the season ended) use the other eras' rosters.
 */
export function jerseyFor(era: string, name: string, teamId?: string, season?: SeasonId | string): string | undefined {
  const list = lookup(era, name);
  if (!list?.length) return undefined;
  const rosters = list.filter((e) => e[0] > 0);
  const y = startYear(season);
  const upTo = (l: Entry[]) => (Number.isFinite(y) ? l.filter((e) => e[0] <= y) : l);
  const withTeam = teamId ? rosters.filter((e) => e[1] === teamId) : [];
  const pick =
    upTo(withTeam).at(-1) ?? withTeam[0] ?? upTo(rosters).at(-1) ?? rosters[0] ?? list.find((e) => e[0] === 0);
  return pick?.[2];
}

/** Fills the players that have no number with the one they wore on their first team of the era. */
export function fillJerseys(era: string, players: Player[]) {
  for (const p of players) {
    if (p.jersey?.trim()) continue;
    const n = jerseyFor(era, p.name, p.originTeamId, p.entrySeason);
    if (n) p.jersey = n;
  }
  return players;
}
