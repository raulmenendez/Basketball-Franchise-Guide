#!/usr/bin/env node
/**
 * Builds the real-life NBA starting fives and rotations used by the "Real" roster view.
 *
 * Source: Basketball-Reference season totals, as published in the public
 * sumitrodatta/bball-reference-datasets repository (Player Totals.csv, Team Summaries.csv).
 *
 *   node scripts/build-real-rosters.mjs                # downloads the CSVs
 *   node scripts/build-real-rosters.mjs totals.csv teams.csv   # uses local copies
 *
 * Output: src/data/real/magic.json, jordan.json and kobe.json
 *   seasons[seasonId][teamId] = { w, l, playoffs, players: [name, pos, games, gamesStarted, minutesPerGame][] }
 *   The first 5 players are the most frequent starters (by games started, ordered PG→C);
 *   the rest are the next players by total minutes played for that team.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/';
const ROTATION_SIZE = 9;

const ERAS = {
  magic: { from: 1984, to: 1991, teams: { PHO: 'PHX', WSB: 'WAS', SDC: 'LAC', KCK: 'SAC', CHH: 'CHA' } },
  // Dataset season = the year the season ends (1992 = 1991-92).
  jordan: { from: 1992, to: 2002, teams: { CHH: 'CHA', PHO: 'PHX', WSB: 'WAS', MEM: 'VAN' } },
  kobe: { from: 2003, to: 2010, teams: { PHO: 'PHX', NOK: 'NOH', OKC: 'SEA' } },
};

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

const seasonId = (y) => `${y - 1}-${String(y % 100).padStart(2, '0')}`;
const POS_ORDER = { PG: 0, SG: 1, SF: 2, PF: 3, C: 4 };
const mainPos = (pos) => {
  const p = (pos || '').split('-')[0];
  return p in POS_ORDER ? p : p === 'G' ? 'SG' : p === 'F' ? 'SF' : 'SF';
};

const [totalsArg, teamsArg] = process.argv.slice(2);
const totals = parseCsv(await load(totalsArg, 'Player Totals.csv')).filter((r) => r.lg === 'NBA');
const summaries = parseCsv(await load(teamsArg, 'Team Summaries.csv')).filter((r) => r.lg === 'NBA');

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'real');
mkdirSync(outDir, { recursive: true });

for (const [era, cfg] of Object.entries(ERAS)) {
  const seasons = {};
  for (let y = cfg.from; y <= cfg.to; y++) {
    const teamId = (abbr) => cfg.teams[abbr] ?? abbr;
    const byTeam = {};
    for (const r of totals) {
      if (Number(r.season) !== y || /^(TOT|\dTM)$/.test(r.team)) continue;
      (byTeam[teamId(r.team)] ??= []).push({
        name: r.player,
        pos: mainPos(r.pos),
        g: Number(r.g) || 0,
        gs: Number(r.gs) || 0,
        mp: Number(r.mp) || 0,
      });
    }
    const season = {};
    for (const [id, players] of Object.entries(byTeam).sort(([a], [b]) => a.localeCompare(b))) {
      const starters = [...players].sort((a, b) => b.gs - a.gs || b.mp - a.mp).slice(0, 5);
      const rest = players.filter((p) => !starters.includes(p)).sort((a, b) => b.mp - a.mp)
        .slice(0, ROTATION_SIZE - 5);
      starters.sort((a, b) => POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.gs - a.gs);
      const s = summaries.find((t) => Number(t.season) === y && teamId(t.abbreviation) === id);
      season[id] = {
        w: s ? Number(s.w) : null,
        l: s ? Number(s.l) : null,
        playoffs: s ? s.playoffs === 'TRUE' : null,
        players: [...starters, ...rest].map((p) => [p.name, p.pos, p.g, p.gs, p.g ? Math.round((p.mp / p.g) * 10) / 10 : 0]),
      };
    }
    seasons[seasonId(y)] = season;
  }
  const file = join(outDir, `${era}.json`);
  writeFileSync(file, JSON.stringify({ source: 'Basketball-Reference (via sumitrodatta/bball-reference-datasets)', seasons }) + '\n');
  const counts = Object.entries(seasons).map(([k, v]) => `${k}:${Object.keys(v).length}`).join(' ');
  console.log(`${era}: ${counts}`);
}
