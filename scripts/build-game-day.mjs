#!/usr/bin/env node
/**
 * Builds the player profiles used by Game Day (match preview: your starting five vs the rival's).
 *
 * Source: Basketball-Reference season stats, as published in the public
 * sumitrodatta/bball-reference-datasets repository (Player Per Game.csv, Advanced.csv,
 * Player Shooting.csv — shot zones only exist from 1996-97).
 *
 *   node scripts/build-game-day.mjs                       # downloads the CSVs
 *   node scripts/build-game-day.mjs pergame.csv adv.csv shooting.csv
 *   ONLY=modern node scripts/build-game-day.mjs   # one era only
 *
 * Output: src/data/gameDay/{era}-{season}.json
 *   players[normalizedName] = [ovr, ptsPerGame, ftPercent, ftaPerGame, ...scores, rebPerGame, astPerGame]
 *   previous[normalizedName] = [seasonId, ...same row]: players who did not play that season,
 *   from their last season played (up to LOOK_BACK seasons before).
 *   scores = percentiles (0–99) against the league that season (players with 15+ min/game), in
 *   SKILLS order. OVR is an estimate from PER and BPM: the app has no 2K ratings.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/';
/** Seasons to build, by era (dataset year = the year the season ends). */
const TARGETS = [
  { era: 'magic', year: 1984 },
  { era: 'jordan', year: 1992 },
  { era: 'kobe', year: 2003 },
  { era: 'lebron', year: 2011 },
  { era: 'steph', year: 2017 },
  { era: 'modern', year: 2027 }, // season in progress: rebuild to refresh
].filter((t) => !process.env.ONLY || t.era === process.env.ONLY);
export const SKILLS = ['paint', 'mid', 'three', 'reb', 'ast', 'blk', 'stl', 'def', 'score'];
const POOL_MIN_MPG = 15;

async function load(arg, file) {
  if (arg) return readFileSync(arg, 'utf8');
  const res = await fetch(BASE + encodeURIComponent(file));
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return res.text();
}

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

/** Same normalisation as src/utils/gameDay.ts (normName). */
export const normName = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const n = (v) => Number(v) || 0;
const seasonId = (y) => `${y - 1}-${String(y % 100).padStart(2, '0')}`;
const isCombined = (team) => /^(TOT|\dTM)$/.test(team);

const [pgArg, advArg, shArg] = process.argv.slice(2);
const perGame = parseCsv(await load(pgArg, 'Player Per Game.csv')).filter((r) => r.lg === 'NBA');
const advanced = parseCsv(await load(advArg, 'Advanced.csv')).filter((r) => r.lg === 'NBA');
const shooting = parseCsv(await load(shArg, 'Player Shooting.csv')).filter((r) => r.lg === 'NBA');

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'gameDay');
mkdirSync(outDir, { recursive: true });

/** Profiles of every player in season `year` (dataset year), with percentiles against that league. */
function buildSeason(year) {
  const key = (r) => `${r.player_id}|${r.team}`;
  const adv = new Map(advanced.filter((r) => n(r.season) === year).map((r) => [key(r), r]));
  const sh = new Map(shooting.filter((r) => n(r.season) === year).map((r) => [key(r), r]));
  const hasZones = sh.size > 0;

  // One row per player: the combined row for traded players, else their only team.
  const rows = perGame.filter((r) => n(r.season) === year);
  const traded = new Set(rows.filter((r) => isCombined(r.team)).map((r) => r.player_id));
  const players = rows
    .filter((r) => (traded.has(r.player_id) ? isCombined(r.team) : true))
    .map((r) => {
      const a = adv.get(key(r)) ?? {};
      const s = sh.get(key(r));
      const pos = (r.pos || '').split('-')[0];
      const big = pos === 'C' ? 1.3 : pos === 'PF' ? 1.2 : pos === 'SF' ? 1 : 0.8;
      const fga = n(r.fga_per_game);
      const made2 = n(r.x2pa_per_game) * n(r.x2p_percent);
      const ftr = n(a.f_tr);
      // Paint and mid-range: real shot zones from 1996-97, otherwise an estimate from
      // 2-point volume, free-throw rate (drawing fouls inside), offensive boards and position.
      const paint = s
        ? fga * n(s.percent_fga_from_x0_3_range) * (n(s.fg_percent_from_x0_3_range) || 0.55)
        : made2 * (0.4 + ftr) * big + n(r.orb_per_game) * 0.5;
      const mid = s
        ? fga * (n(s.percent_fga_from_x10_16_range) + n(s.percent_fga_from_x16_3p_range)) *
          Math.max(0, (n(s.fg_percent_from_x16_3p_range) || 0.4) - 0.3)
        : made2 * Math.max(0.1, 0.6 - ftr) * (2.2 - big);
      const mpg = n(r.mp_per_game);
      // Shrink small samples towards an average PER before estimating the rating.
      const w = Math.min(1, mpg / 20);
      const per = n(a.per) * w + 13 * (1 - w);
      const bpm = n(a.bpm) * w - 2 * (1 - w);
      return {
        name: r.player,
        mpg,
        ovr: Math.max(55, Math.min(99, Math.round(62 + 1.05 * per + 0.6 * bpm))),
        pts: n(r.pts_per_game),
        ftp: n(r.ft_percent),
        fta: n(r.fta_per_game),
        rpg: n(r.trb_per_game),
        apg: n(r.ast_per_game),
        raw: {
          paint,
          mid,
          three: n(r.x3pa_per_game) * Math.max(0, n(r.x3p_percent) - 0.3),
          reb: n(a.trb_percent),
          ast: n(a.ast_percent),
          blk: n(a.blk_percent),
          stl: n(a.stl_percent),
          def: n(a.dbpm),
          score: n(r.pts_per_game),
        },
      };
    });

  const pool = players.filter((p) => p.mpg >= POOL_MIN_MPG);
  const sorted = Object.fromEntries(SKILLS.map((k) => [k, pool.map((p) => p.raw[k]).sort((a, b) => a - b)]));
  // Mid-rank percentile, so ties (e.g. the many players who never shoot threes) don't all score high.
  const pct = (k, x) => {
    if (x <= 0 && k !== 'def') return 0;
    const v = sorted[k];
    const below = v.filter((y) => y < x).length;
    const equal = v.filter((y) => y === x).length;
    return Math.min(99, Math.round(((below + equal / 2) / v.length) * 100));
  };

  const out = {};
  for (const p of players) {
    if (p.mpg < 5) continue;
    out[normName(p.name)] = [p.ovr, p.pts, Math.round(p.ftp * 1000) / 1000, p.fta, ...SKILLS.map((k) => pct(k, p.raw[k])), p.rpg, p.apg];
  }
  return { out, hasZones };
}

/** How many seasons back to look for players who did not play the target season (injured, retired...). */
const LOOK_BACK = 4;

for (const { era, year } of TARGETS) {
  const { out, hasZones } = buildSeason(year);
  // Your save may keep players who did not play that season in real life (e.g. you skipped a
  // retirement): profile them from their last season played, marked with that season.
  const previous = {};
  for (let y = year - 1; y >= year - LOOK_BACK; y--) {
    const { out: older } = buildSeason(y);
    for (const [name, row] of Object.entries(older)) {
      if (!out[name] && !previous[name]) previous[name] = [seasonId(y), ...row];
    }
  }
  const file = join(outDir, `${era}-${seasonId(year)}.json`);
  writeFileSync(
    file,
    JSON.stringify({
      source: 'Basketball-Reference (via sumitrodatta/bball-reference-datasets)',
      season: seasonId(year),
      zones: hasZones,
      skills: SKILLS,
      players: out,
      previous,
    }) + '\n'
  );
  console.log(`${era} ${seasonId(year)}: ${Object.keys(out).length} players, ${Object.keys(previous).length} from earlier seasons${hasZones ? '' : ' (paint/mid estimated)'}`);
}
