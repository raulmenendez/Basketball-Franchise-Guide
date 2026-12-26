#!/usr/bin/env node
/**
 * Builds the real-life NBA starting fives and rotations used by the "Real" roster view.
 *
 * Source: English Wikipedia (text under CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/).
 *   1. Each team-season article ("1991–92 Chicago Bulls season") gives the regular-season record,
 *      whether the team made the playoffs and, usually, a player statistics table with games (GP),
 *      games started (GS) and minutes.
 *   2. Each player's article gives the position (infobox) and a career table whose rows link to the
 *      team-season article. Those rows fill in the team-seasons whose article has no GS column.
 *
 *   node scripts/build-real-rosters.mjs            # downloads what is not cached yet
 *   node scripts/build-real-rosters.mjs --offline  # only uses scripts/.cache/wikitext
 *
 * Output: src/data/real/magic.json, jordan.json, kobe.json, lebron.json and steph.json
 *   seasons[seasonId][teamId] = { w, l, playoffs, players: [name, pos, games, gamesStarted, minutesPerGame][] }
 *   The first 5 players are the most frequent starters (by games started, ordered PG→C);
 *   the rest are the next players by total minutes played for that team.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  appName, CAREER_TEAM_FIXES, fetchPages, fetchPlayerPages, franchise, parsePlayer, parseTeamSeason, ROOT, SHORT_POS, seasonId, seasonKey, seasonTitle, TEAM_IDS,
} from './lib/wikipedia.mjs';

const ROTATION_SIZE = 9;
const SOURCE = 'Wikipedia (CC BY-SA 4.0): team-season and player articles';

/** Seasons are named by the year they start (1991 = 1991-92). */
const ERAS = {
  magic: { from: 1983, to: 1990 },
  jordan: { from: 1991, to: 2001 },
  kobe: { from: 2002, to: 2009 },
  lebron: { from: 2010, to: 2015 },
  steph: { from: 2016, to: 2025 },
};

// ---------------------------------------------------------------- Build

/** Playoff teams of each season, from the brackets (scripts/build-playoffs.ts). */
const SEEDS = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'playoffs', 'real.json'), 'utf8'));

const plan = [];
for (const [era, cfg] of Object.entries(ERAS)) {
  for (let y = cfg.from; y <= cfg.to; y++) {
    for (const id of TEAM_IDS) {
      const name = franchise(id, y, era);
      if (name) plan.push({ era, y, id, title: seasonTitle(y, name) });
    }
  }
}

console.log(`Team-season articles: ${plan.length}`);
const teamPages = await fetchPages(plan.map((p) => p.title));
for (const p of plan) {
  const page = teamPages[p.title];
  p.title = page.title;
  p.info = page.text ? parseTeamSeason(page.text) : null;
  if (!p.info) console.log(`  missing article: ${p.title}`);
}

const fallback = plan.filter((p) => p.info && !p.info.stats);
// Every player named in the stats and roster sections. Those who left a team whose article has no
// stats table show up in the article of their other teams, or the years before and after.
const EXTRA = ['Perry Moss (basketball)']; // his plain name leads to someone else
const wanted = new Set(EXTRA.concat(plan.flatMap((p) => [...(p.info?.stats ?? []).map((s) => s.title), ...(p.info?.candidates ?? [])])));
console.log(`Team-seasons without a GS table: ${fallback.length} · player articles: ${wanted.size}`);
const playerPages = await fetchPlayerPages([...wanted]);
const players = {};
for (const [t, page] of Object.entries(playerPages)) players[t] = parsePlayer(page.text);

/** Season line of every player, by the team-season article his career table links to. */
const careers = {};
{
  const seen = new Set();
  for (const [t, page] of Object.entries(playerPages)) {
    if (!players[t]?.isNbaPlayer || seen.has(page.title)) continue;
    seen.add(page.title);
    const fixes = CAREER_TEAM_FIXES[page.title] ?? {};
    for (const r of players[t].rows) if (r.g) (careers[fixes[r.team] ?? r.team] ??= []).push({ title: page.title, pos: players[t].pos, ...r });
  }
}

const report = { table: 0, careers: 0, missing: 0 };
const out = {};
for (const p of plan) {
  let list = null;
  if (p.info?.stats) {
    report.table++;
    list = p.info.stats.map((s) => ({
      name: appName(s.name, s.title, p.id),
      pos: players[s.title]?.pos ?? SHORT_POS[s.pos?.toUpperCase()] ?? 'SF',
      g: s.g, gs: s.gs, mp: s.g * s.mpg,
    }));
  } else if (p.info) {
    list = (careers[seasonKey(p.title)] ?? []).map((r) => ({ name: appName(r.title, r.title, p.id), pos: r.pos ?? 'SF', g: r.g, gs: r.gs, mp: r.g * r.mpg }));
    if (list.length >= 5) report.careers++;
    else { list = null; report.missing++; console.log(`  no player data: ${p.title}`); }
  } else report.missing++;

  // He changed his surname in 2021: the Steph Era uses the new one.
  if (p.era === 'steph') for (const x of list ?? []) if (x.name === 'Enes Kanter') x.name = 'Enes Freedom';

  const season = ((out[p.era] ??= {})[seasonId(p.y)] ??= {});
  if (!list) continue;
  const POS_ORDER = { PG: 0, SG: 1, SF: 2, PF: 3, C: 4 };
  const starters = [...list].sort((a, b) => b.gs - a.gs || b.mp - a.mp).slice(0, 5);
  const rest = list.filter((x) => !starters.includes(x)).sort((a, b) => b.mp - a.mp).slice(0, ROTATION_SIZE - 5);
  starters.sort((a, b) => POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.gs - a.gs);
  season[p.id] = {
    w: p.info.w, l: p.info.l, playoffs: SEEDS[seasonId(p.y)] ? Object.values(SEEDS[seasonId(p.y)].seeds).flat().includes(p.id) : p.info.playoffs,
    players: [...starters, ...rest].map((x) => [x.name, x.pos, x.g, x.gs, x.g ? Math.round((x.mp / x.g) * 10) / 10 : 0]),
  };
}

const outDir = join(ROOT, 'src', 'data', 'real');
mkdirSync(outDir, { recursive: true });
for (const [era, seasons] of Object.entries(out)) {
  const sorted = Object.fromEntries(Object.entries(seasons).map(([s, teams]) => [s, Object.fromEntries(Object.entries(teams).sort(([a], [b]) => a.localeCompare(b)))]));
  writeFileSync(join(outDir, `${era}.json`), JSON.stringify({ source: SOURCE, seasons: sorted }) + '\n');
}
// ---------------------------------------------------------------- Jersey numbers

/**
 * jerseys.json: era → app player name → [[season start year, team id, number], …] from the roster of each
 * team-season article, oldest first, plus [0, '', number] when the player article names a single number.
 */
const jerseys = {};
const jerseyReport = {};
for (const p of plan) {
  if (p.era === 'steph') continue; // its roster files already carry the numbers
  const r = (jerseyReport[p.era] ??= { seasons: 0, withRoster: 0, numbers: 0 });
  r.seasons++;
  if (!p.info?.numbers?.length) continue;
  r.withRoster++;
  for (const x of p.info.numbers) {
    const list = ((jerseys[p.era] ??= {})[appName(x.name, x.title, p.id)] ??= []);
    if (!list.some(([y, t]) => y === p.y && t === p.id)) { list.push([p.y, p.id, x.num]); r.numbers++; }
  }
}
for (const p of plan) {
  if (p.era === 'steph') continue;
  for (const s of p.info?.stats ?? []) {
    const n = players[s.title]?.number;
    const list = ((jerseys[p.era] ??= {})[appName(s.name, s.title, p.id)] ??= []);
    if (n && !list.some(([y]) => y === 0)) list.push([0, '', n]);
  }
}
const jerseyOut = {};
for (const [era, byName] of Object.entries(jerseys)) {
  jerseyOut[era] = {};
  for (const [name, list] of Object.entries(byName).sort(([a], [b]) => a.localeCompare(b))) {
    if (!list.length) continue;
    list.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
    // Keep a season only when the team or the number changes.
    jerseyOut[era][name] = list.filter((x, i) => {
      const prev = list.slice(0, i).reverse().find((q) => q[1] === x[1] && q[0] > 0);
      return x[0] === 0 || !prev || prev[2] !== x[2];
    });
  }
}
writeFileSync(join(outDir, 'jerseys.json'), JSON.stringify({ source: SOURCE, eras: jerseyOut }) + '\n');
for (const [era, r] of Object.entries(jerseyReport)) {
  console.log(`Jerseys ${era}: rosters in ${r.withRoster}/${r.seasons} team-seasons, ${r.numbers} numbers, ${Object.keys(jerseyOut[era] ?? {}).length} players`);
}

console.log(`From stats tables: ${report.table} · from player careers: ${report.careers} · without data: ${report.missing}`);
