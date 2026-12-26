/**
 * Data of the signings advisor (Trades → Advisor): age, estimated OVR and real-life ceiling of
 * every player of the app, season by season.
 *
 *   npx tsx scripts/build-advisor.ts
 *
 * Run it again after build-real-rosters or build-game-day.
 * Output: src/data/advisor/{era}.json
 *   seasons: season ids, in order
 *   players[playerId] = [birth, ...one number per season]
 *     birth  = year of birth with the month as a fraction (0 = unknown)
 *     number = OVR * 100 + ceiling (best OVR of that season and the next five), 0 = no data
 *
 * Sources: dates of birth from Wikidata (CC0). OVR: the seasons Game Day covers use its estimate;
 * the others come from the minutes per game of the real rosters (Wikipedia), moved up or down by how
 * much better or worse than his minutes the player was in the closest season Game Day covers.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ERA_DATASETS, ERA_ORDER } from '../src/data/eras';
import { getPlayerHonor } from '../src/data/playerHonors';
import { ALIASES, normalizeName } from '../src/utils/realRosters';
import type { Player } from '../src/types/nba';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const yearOf = (season: string) => Number(season.slice(0, 4));

/* Dates of birth ----------------------------------------------------- */

const QUERY = `SELECT ?p ?l ?b WHERE { ?p wdt:P2685 ?id; wdt:P569 ?b; PROP ?l. FILTER(lang(?l) IN ("en", "mul")) }`;
// Famous names are often stored once for every language («mul»), not in English.
async function births(prop: string) {
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(QUERY.replace('PROP', prop))}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'generic-data-script/1.0' } });
  if (!res.ok) throw new Error(`Wikidata: HTTP ${res.status}`);
  const rows = ((await res.json()) as { results: { bindings: { l: { value: string }; b: { value: string } }[] } }).results.bindings;
  const map = new Map<string, Set<number>>();
  for (const { l, b } of rows) {
    const m = b.value.match(/^(\d{4})-(\d{2})/);
    if (!m) continue;
    const key = normalizeName(l.value);
    if (!map.has(key)) map.set(key, new Set());
    map.get(key)!.add(Math.round((Number(m[1]) + (Number(m[2]) - 1) / 12) * 100) / 100);
  }
  return map;
}
const byLabel = await births('rdfs:label');
const byAlias = await births('skos:altLabel');

/** Only a sure match counts: with namesakes, the one with an age to play that season; if several, none. */
function birthOf(p: Player): number {
  const key = normalizeName(p.name);
  for (const map of [byLabel, byAlias]) {
    const at = yearOf(p.entrySeason) + 0.8;
    const fits = [...(map.get(key) ?? [])].filter((b) => at - b >= 17.5 && at - b <= 43);
    if (!fits.length) continue;
    if (Math.max(...fits) - Math.min(...fits) < 1) return fits[0];
    // Drafted during the era: the young one is him.
    const young = fits.filter((b) => at - b <= 25);
    return p.entrySeason !== '1983-84' && young.length === 1 && fits.length === 2 && at - Math.min(...fits) > 32 ? young[0] : 0;
  }
  return 0;
}

/* OVR by season ------------------------------------------------------ */

const GAME_DAY = ['magic-1983-84', 'jordan-1991-92', 'kobe-2002-03', 'lebron-2010-11', 'steph-2016-17', 'modern-2026-27'];
const canon = (name: string) => {
  const k = normalizeName(name);
  return ALIASES[k] && ALIASES[k] < k ? ALIASES[k] : k;
};

/** Least-squares line of Game Day's OVR on minutes per game, over its six seasons. */
const fromMinutes = (mpg: number) => 65.4 + 0.46 * mpg;

/** Real minutes per game: name → start year → mpg (a traded player keeps his longest stay). */
const minutes = new Map<string, Map<number, number>>();
for (const era of ERA_ORDER) {
  for (const [season, teams] of Object.entries(json(`src/data/real/${era}.json`).seasons as Record<string, Record<string, { players: [string, string, number, number, number][] }>>)) {
    const games = new Map<string, number>();
    for (const team of Object.values(teams)) for (const [name, , g, , mpg] of team.players) {
      const k = canon(name);
      if (!mpg) continue; // season in progress: no minutes yet
      if ((games.get(k) ?? 0) >= g) continue;
      games.set(k, g);
      if (!minutes.has(k)) minutes.set(k, new Map());
      minutes.get(k)!.set(yearOf(season), mpg);
    }
  }
}

/** Game Day's own estimate: name → start year → OVR. */
const anchors = new Map<string, Map<number, number>>();
for (const file of GAME_DAY) {
  const year = Number(file.match(/\d{4}/)![0]);
  // Season in progress: the OVR and minutes of the last one each player played still stand,
  // plus the rookies' estimate.
  const { previous, rookies } = json(`src/data/gameDay/${file}.json`) as { previous: Record<string, [string, number]>; rookies?: Record<string, number> };
  if (rookies) {
    const set = (map: Map<string, Map<number, number>>, k: string, v: number) => (map.get(k) ?? map.set(k, new Map()).get(k)!).set(year, v);
    for (const [name, [season, ovr]] of Object.entries(previous)) {
      const k = canon(name);
      const mpg = minutes.get(k)?.get(yearOf(season));
      set(anchors, k, ovr);
      if (mpg) set(minutes, k, mpg);
    }
    for (const [name, ovr] of Object.entries(rookies)) set(anchors, canon(name), ovr);
  }
  for (const [name, row] of Object.entries(json(`src/data/gameDay/${file}.json`).players as Record<string, number[]>)) {
    const k = canon(name);
    if (!anchors.has(k)) anchors.set(k, new Map());
    anchors.get(k)!.set(year, row[0]);
  }
}

/** Minutes that season; if he is not in that year's rotations (injury, sabbatical), a bit under those of the closest one. */
function minutesAt(k: string, year: number): number | null {
  const m = minutes.get(k);
  if (!m) return null;
  if (m.has(year)) return m.get(year)!;
  for (const gap of [1, 2]) {
    const near = [m.get(year - gap), m.get(year + gap)].filter((x): x is number => x !== undefined);
    if (near.length) return Math.max(8, near.reduce((a, b) => a + b, 0) / near.length - gap * 4);
  }
  return null;
}

const HONOR = { legend: 9, hof: 5 };
function ovrAt(p: Player, year: number, birth: number): number {
  const k = canon(p.name);
  const mpg = minutesAt(k, year);
  const exact = anchors.get(k)?.get(year);
  // A few hot weeks off the bench do not make a star: at most 12 over his minutes.
  if (exact !== undefined) return Math.round(mpg === null ? Math.min(exact, 80) : Math.min(exact, fromMinutes(mpg) + (mpg >= 32 ? 20 : 14)));
  if (mpg === null) return 0;
  const honor = getPlayerHonor(p.id);
  const age = birth ? year + 0.8 - birth : 27;
  const prime = age < 22 ? 0.4 : age < 24 ? 0.8 : age <= 32 ? 1 : age <= 35 ? 0.6 : 0.2;
  const prior = honor ? HONOR[honor] * prime : 0;
  let weight = 0;
  let sum = 0;
  let best = 0;
  for (const [y, ovr] of anchors.get(k) ?? []) {
    const then = minutesAt(k, y);
    if (then === null) continue;
    const w = 0.85 ** Math.abs(y - year);
    weight += w;
    sum += w * (ovr - fromMinutes(then));
    best = Math.max(best, w);
  }
  const edge = weight ? best * (sum / weight) + (1 - best) * prior : prior;
  return Math.round(Math.max(62, Math.min(98, fromMinutes(mpg) + Math.max(-7, Math.min(16, edge)))));
}

mkdirSync(join(root, 'src/data/advisor'), { recursive: true });
for (const era of ERA_ORDER) {
  const { players, seasons } = ERA_DATASETS[era];
  const out: Record<string, number[]> = {};
  let aged = 0;
  for (const p of players) {
    const birth = birthOf(p);
    if (birth) aged++;
    const row = seasons.map((s) => {
      const y = yearOf(s.id);
      const now = ovrAt(p, y, birth);
      if (!now) return 0;
      const later = [1, 2, 3, 4, 5].map((i) => (minutes.get(canon(p.name))?.has(y + i) ? ovrAt(p, y + i, birth) : 0));
      return now * 100 + Math.min(99, Math.max(now, ...later));
    });
    if (birth || row.some(Boolean)) out[p.id] = [birth, ...row];
  }
  writeFileSync(join(root, `src/data/advisor/${era}.json`), JSON.stringify({ seasons: seasons.map((s) => s.id), players: out }) + '\n');
  console.log(`${era}: ${players.length} players, ${aged} with age, ${Object.values(out).filter((r) => r.slice(1).some(Boolean)).length} with OVR`);
}
