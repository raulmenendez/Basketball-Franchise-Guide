/**
 * Marks which historical moves are "key": the ones that touch a starter or rotation player
 * (the real top 9 by team that the reality % compares against).
 *
 *   npx tsx scripts/build-key-moves.ts
 *
 * Run it again after changing any era's trades, signings, retirements or real rosters.
 * Output: src/data/keyMoves.generated.ts
 *
 * - Trade or signing: key if a player it moves is in the real rotation of the team that
 *   receives him in any season from the move until his next move (or retirement).
 * - Retirement: key if the player was in a real rotation that season or the one before
 *   (for an era's first season, "the one before" comes from the previous era's real data).
 * - Always key: any move of a Legend/HOF player (playerHonors), and any first-season move of
 *   a player who starts in the 2K starting lineup (isStarter), since the real data of the
 *   season before the era may not show him (e.g. Magic Johnson retiring in Nov 1991).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ERA_DATASETS, type EraId } from '../src/data/eras';
import { ALIASES, buildNameIndex, normalizeName, type NameIndex } from '../src/utils/realRosters';
import type { Player } from '../src/types/nba';
import { getPlayerHonor } from '../src/data/playerHonors';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ERAS: EraId[] = ['magic', 'jordan', 'kobe', 'lebron', 'steph'];
type RealSeasons = Record<string, Record<string, { players: [string, ...unknown[]][] }>>;
const REAL: Record<string, RealSeasons> = Object.fromEntries(
  ERAS.map((e) => [e, JSON.parse(readFileSync(join(root, `src/data/real/${e}.json`), 'utf8')).seasons])
);

/** Every app player with that real name (namesakes included). */
function playersNamed(index: NameIndex, name: string): Player[] {
  const norm = normalizeName(name);
  const key = index.has(norm) ? norm : (ALIASES[norm] ?? norm);
  const out: Player[] = [];
  for (let n = 1, p = index.get(key); p; p = index.get(`${key}#${++n}`)) out.push(p);
  return out;
}

const result: Record<string, string[]> = {};
for (const era of ERAS) {
  const d = ERA_DATASETS[era];
  const real = REAL[era];
  const seasons = d.seasons.map((s) => s.id as string);
  const index = buildNameIndex(d.players);

  // season -> "TEAM|playerId" and season -> playerId, for real rotation players.
  const rotTeam = new Map<string, Set<string>>();
  const rotAny = new Map<string, Set<string>>();
  for (const s of seasons) {
    const byTeam = new Set<string>();
    const any = new Set<string>();
    for (const [team, ts] of Object.entries(real[s] ?? {})) {
      for (const row of ts.players) {
        for (const p of playersNamed(index, row[0])) {
          byTeam.add(`${team}|${p.id}`);
          any.add(p.id);
        }
      }
    }
    rotTeam.set(s, byTeam);
    rotAny.set(s, any);
  }
  // Rotation of the season just before the era, from whichever era's real data has it.
  const prevSeason = (() => {
    const [a] = seasons[0].split('-').map(Number);
    return `${a - 1}-${String(a % 100).padStart(2, '0')}`;
  })();
  const prevAny = new Set<string>();
  for (const other of ERAS) {
    for (const ts of Object.values(REAL[other][prevSeason] ?? {})) {
      for (const row of ts.players) for (const p of playersNamed(index, row[0])) prevAny.add(p.id);
    }
  }
  const rotIn = (k: number, pid: string) => (k < 0 ? prevAny.has(pid) : !!rotAny.get(seasons[k])?.has(pid));
  const starters = new Set(d.players.filter((p) => p.isStarter && p.entrySeason === seasons[0]).map((p) => p.id));
  const always = (pid: string, season: string) =>
    !!getPlayerHonor(pid) || (season === seasons[0] && starters.has(pid));

  // Every dated move of each player, to know how long a move "lasts".
  const moves = new Map<string, { date: string; season: string }[]>();
  const addMove = (pid: string, date: string, season: string) => {
    if (!moves.has(pid)) moves.set(pid, []);
    moves.get(pid)!.push({ date, season });
  };
  for (const t of d.trades) for (const l of t.legs) for (const p of l.playersIn) addMove(p, t.date, t.season);
  for (const s of d.signings) addMove(s.playerId, s.date, s.season);
  for (const r of d.retirements) addMove(r.playerId, r.date, r.season);
  for (const list of moves.values()) list.sort((a, b) => a.date.localeCompare(b.date));

  const stays = (pid: string, team: string, date: string, season: string) => {
    const next = moves.get(pid)?.find((m) => m.date > date);
    const from = seasons.indexOf(season);
    const to = next ? seasons.indexOf(next.season) : seasons.length - 1;
    for (let i = Math.max(from, 0); i <= to && i < seasons.length; i++) {
      if (rotTeam.get(seasons[i])?.has(`${team}|${pid}`)) return true;
    }
    return false;
  };

  const ids: string[] = [];
  for (const t of d.trades) {
    if (t.legs.some((l) => l.playersIn.some((p) => always(p, t.season) || stays(p, l.receivingTeamId, t.date, t.season))))
      ids.push(t.id);
  }
  for (const s of d.signings) {
    if (always(s.playerId, s.season) || stays(s.playerId, s.toTeamId, s.date, s.season)) ids.push(s.id);
  }
  for (const r of d.retirements) {
    const i = seasons.indexOf(r.season);
    if (always(r.playerId, r.season) || [i - 1, i].some((k) => rotIn(k, r.playerId))) ids.push(r.id);
  }
  result[era] = ids.sort();
  const total = d.trades.length + d.signings.length + d.retirements.length;
  console.log(`${era}: ${ids.length} key moves of ${total}`);
}

const body = ERAS.map((e) => `  ${e}: ${JSON.stringify(result[e])},`).join('\n');
writeFileSync(
  join(root, 'src/data/keyMoves.generated.ts'),
  `// Generated by scripts/build-key-moves.ts — do not edit by hand.\n` +
    `// Historical moves that touch a starter or rotation player.\n` +
    `export const KEY_MOVE_IDS: Record<'magic' | 'jordan' | 'kobe' | 'lebron' | 'steph', string[]> = {\n${body}\n};\n`
);
