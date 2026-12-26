#!/usr/bin/env node
/**
 * Builds the player profiles used by Game Day (match preview: your starting five vs the rival's).
 *
 * Source: the career tables and honors of the players' articles on English Wikipedia (CC BY-SA 4.0).
 *
 *   node scripts/build-game-day.mjs               # downloads what is not cached yet
 *   ONLY=modern node scripts/build-game-day.mjs   # one era only
 *
 * Output: src/data/gameDay/{era}-{season}.json
 *   players[normalizedName] = [ovr, ptsPerGame, ftPercent, ftaPerGame, ...scores, rebPerGame, astPerGame]
 *   previous[normalizedName] = [seasonId, ...same row]: players who did not play that season,
 *   from their last season played (up to LOOK_BACK seasons before). Wikipedia only updates the
 *   career tables when a season ends, so the season in progress is all «previous».
 *   rookies[normalizedName] = ovr (season in progress only)
 *   scores = percentiles (0–99) against the league that season (players with 15+ min/game), in
 *   SKILLS order.
 *
 * The tables have averages and percentages, not attempts, so free-throw attempts and how the points
 * split between the paint, mid-range and threes are estimated from position and percentages.
 * The OVR is the app's own estimate: production, minutes, shooting and the honors of that season.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPlayers } from './lib/player-seasons.mjs';
import { ROOT, seasonId } from './lib/wikipedia.mjs';

/** Seasons to build, by era (year the season starts). */
const TARGETS = [
  { era: 'magic', year: 1983 },
  { era: 'jordan', year: 1991 },
  { era: 'kobe', year: 2002 },
  { era: 'lebron', year: 2010 },
  { era: 'steph', year: 2016 },
  { era: 'modern', year: 2026, inProgress: true },
].filter((t) => !process.env.ONLY || t.era === process.env.ONLY);
const SKILLS = ['paint', 'mid', 'three', 'reb', 'ast', 'blk', 'stl', 'def', 'score'];
const POOL_MIN_MPG = 15;
/** How many seasons back to look for players who did not play the target season (injured, retired...). */
const LOOK_BACK = 4;

/** Same normalisation as src/utils/gameDay.ts (normName). */
const normName = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

/** Share of a player's points scored close to the rim, by position, before looking at his shooting. */
const INSIDE = { PG: 0.3, SG: 0.32, SF: 0.42, PF: 0.55, C: 0.7 };
/** How much each position shoots from three, early in the three-point era and today. */
const FROM_THREE = { PG: [0.5, 1], SG: [0.6, 1], SF: [0.4, 0.9], PF: [0.12, 0.7], C: [0.05, 0.4] };

function skillsOf(p, s, y) {
  const per36 = 36 / Math.max(s.mpg, 12);
  const pts = s.pts * per36;
  const modern = clamp((y - 1983) / 35, 0, 1);
  // Percentages of players who hardly shoot from there say little: pull the extreme ones in.
  const tp = clamp(s.tp, 0, 0.42);
  const volume = FROM_THREE[p.pos][0] * (1 - modern) + FROM_THREE[p.pos][1] * modern;
  const threeShare = s.tp > 0.2 ? clamp(volume * (1 - 2.5 * Math.max(0, s.fg - 0.47)), 0.02, 1) * (0.15 + 0.35 * modern) : 0;
  const inside = clamp(INSIDE[p.pos] + 1.8 * (s.fg - 0.46) - 0.6 * (s.ft - 0.75), 0.12, 0.95);
  const team = (list, y) => (list.includes(y) ? 1 : 0);
  const h = p.honors;
  return {
    paint: s.pts * (1 - threeShare) * inside * clamp(s.fg / 0.47, 0.8, 1.25) + 0.25 * s.reb * INSIDE[p.pos],
    mid: s.pts * (1 - threeShare) * (1 - inside) * clamp(1 + 2 * (s.ft - 0.75), 0.5, 1.4),
    three: threeShare * Math.sqrt(pts * s.pts) * Math.max(0, tp - 0.28),
    reb: s.reb * per36,
    ast: s.ast * per36,
    blk: s.blk * per36,
    stl: s.stl * per36,
    def: s.stl * per36 + 0.9 * s.blk * per36 + 0.12 * s.reb * per36 + 0.02 * s.mpg
      + 2 * team(h.dpoy, y) + 1.6 * team(h.def1, y) + 1.1 * team(h.def2, y),
    score: s.pts,
  };
}

const stats = (list) => {
  const mean = list.reduce((a, b) => a + b, 0) / list.length;
  return { mean, sd: Math.sqrt(list.reduce((a, b) => a + (b - mean) ** 2, 0) / list.length) || 1 };
};

/** Profiles of every player in the season that starts in `year`, with percentiles against that league. */
function buildSeason(players, year) {
  const rows = players.filter((p) => p.seasons[year]?.g).map((p) => ({ p, s: p.seasons[year], raw: skillsOf(p, p.seasons[year], year) }));
  const pool = rows.filter((r) => r.s.mpg >= POOL_MIN_MPG);
  // Production: points and the rest of the box score, worth a bit more with good shooting for the position.
  const fgOf = Object.fromEntries(Object.keys(INSIDE).map((pos) => [pos, stats(pool.filter((r) => r.p.pos === pos).map((r) => r.s.fg)).mean]));
  const production = ({ p, s }) => s.pts * (1 + 1.5 * clamp(s.fg - fgOf[p.pos], -0.08, 0.08)) + 0.75 * s.reb + 1.05 * s.ast + 1.6 * s.stl + 1.4 * s.blk;
  const perGame = stats(pool.map(production));
  const rate = stats(pool.map((r) => production(r) / r.s.mpg));
  const time = stats(pool.map((r) => r.s.mpg));
  const ovrOf = (r) => {
    const z = 0.5 * ((production(r) - perGame.mean) / perGame.sd) + 0.35 * ((production(r) / r.s.mpg - rate.mean) / rate.sd) * Math.min(1, r.s.mpg / 20) + 0.15 * ((r.s.mpg - time.mean) / time.sd);
    const h = r.p.honors;
    const honor = (h.mvp.includes(year) ? 2 : 0) + (h.nba1.includes(year) ? 3 : h.nba2.includes(year) ? 2 : h.nba3.includes(year) ? 1.5 : 0) + (h.def1.includes(year) ? 1.5 : h.def2.includes(year) ? 1 : 0);
    const small = Math.min(1, r.s.g / 15); // a handful of games says little
    return clamp(Math.round(77.5 + (5.2 * z + honor) * small - 5 * (1 - small)), 58, 98);
  };

  const sorted = Object.fromEntries(SKILLS.map((k) => [k, pool.map((r) => r.raw[k]).sort((a, b) => a - b)]));
  // Mid-rank percentile, so ties (e.g. the many players who never shoot threes) don't all score high.
  const pct = (k, x) => {
    if (x <= 0) return 0;
    const v = sorted[k];
    const below = v.filter((y) => y < x).length;
    const equal = v.filter((y) => y === x).length;
    return Math.min(99, Math.round(((below + equal / 2) / v.length) * 100));
  };

  const out = {};
  for (const r of [...rows].sort((a, b) => b.s.g * b.s.mpg - a.s.g * a.s.mpg)) {
    const key = normName(r.p.name);
    if (r.s.mpg < 5 || out[key]) continue; // of two namesakes, the one who played more
    const fta = r.s.ft ? (r.s.pts * (0.14 + 0.1 * INSIDE[r.p.pos])) / r.s.ft : 0;
    out[key] = [ovrOf(r), round(r.s.pts, 1), round(r.s.ft, 3), round(fta, 1), ...SKILLS.map((k) => pct(k, r.raw[k])), round(r.s.reb, 1), round(r.s.ast, 1)];
  }
  return out;
}

function rookieOvr() {
  const { picks } = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'modern', 'openingNight.json'), 'utf8'));
  const out = {};
  for (const [name, pick] of Object.entries(picks)) out[normName(name)] = Math.round(79 - 2.5 * Math.log(pick));
  return out;
}

const years = TARGETS.flatMap((t) => [t.year - LOOK_BACK, t.year]);
const players = await loadPlayers(Math.min(...years), Math.max(...years));
const outDir = join(ROOT, 'src', 'data', 'gameDay');
mkdirSync(outDir, { recursive: true });

for (const { era, year, inProgress } of TARGETS) {
  const out = inProgress ? {} : buildSeason(players, year);
  // Your save may keep players who did not play that season in real life (e.g. you skipped a
  // retirement): profile them from their last season played, marked with that season.
  const previous = {};
  for (let y = year - 1; y >= year - LOOK_BACK; y--) {
    for (const [name, row] of Object.entries(buildSeason(players, y))) {
      if (!out[name] && !previous[name]) previous[name] = [seasonId(y), ...row];
    }
  }
  // Rookies of the season in progress have no NBA averages yet: an OVR by where they were picked.
  const rookies = inProgress ? rookieOvr() : undefined;
  writeFileSync(
    join(outDir, `${era}-${seasonId(year)}.json`),
    JSON.stringify({ source: 'Wikipedia (CC BY-SA 4.0): career tables and honors of the players’ articles', season: seasonId(year), skills: SKILLS, players: out, previous, rookies }) + '\n'
  );
  console.log(`${era} ${seasonId(year)}: ${Object.keys(out).length} players, ${Object.keys(previous).length} from earlier seasons`);
}
