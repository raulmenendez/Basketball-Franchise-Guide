#!/usr/bin/env node
/**
 * Builds the "Draft" view data: for every draft held at the end of a season of the
 * Magic, Jordan and Kobe eras, the top 5 picks plus every later pick who became an
 * All-Star, made an All-NBA team, entered the Hall of Fame or reached 40 career win shares.
 *
 * Source: Basketball-Reference data in the public sumitrodatta/bball-reference-datasets
 * repository (Draft Pick History, All-Star Selections, End of Season Teams,
 * Player Career Info, Advanced, Player Totals).
 *
 *   node scripts/build-draft-stars.mjs            # downloads the CSVs
 *   node scripts/build-draft-stars.mjs <dir>      # uses local copies in <dir>
 *
 * Output: src/data/draftPicks.json
 *   { [draftYear]: [pick, round, team, name, pos, college, allStar, allNba, hof, winShares, debutYear, debutTeam][] }
 *   Teams are Basketball-Reference codes of that year (mapped to app ids per era at runtime);
 *   debutYear is the season end year of the first NBA season (0 = never played).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/';
const YEARS = [[1984, 1991], [1992, 2002], [2003, 2016], [2017, 2026]];
const MIN_WIN_SHARES = 40;
const dir = process.argv[2];

async function load(file) {
  if (dir) return readFileSync(join(dir, file), 'utf8');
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

const nba = (rows) => rows.filter((r) => r.lg === 'NBA');
const MULTI = new Set(['TOT', '2TM', '3TM', '4TM', '5TM']);
const POS_ORDER = { PG: 0, SG: 1, SF: 2, PF: 3, C: 4 };
const mainPos = (pos) => {
  const p = (pos || '').split('-')[0];
  return p in POS_ORDER ? p : p === 'G' ? 'SG' : p === 'F' ? 'SF' : 'SF';
};

const [draftCsv, asCsv, teamsCsv, careerCsv, advCsv, totalsCsv] = await Promise.all(
  ['Draft Pick History.csv', 'All-Star Selections.csv', 'End of Season Teams.csv', 'Player Career Info.csv', 'Advanced.csv', 'Player Totals.csv'].map(load),
);

const count = (rows) => rows.reduce((m, r) => m.set(r.player_id, (m.get(r.player_id) ?? 0) + 1), new Map());
const allStar = count(nba(parseCsv(asCsv)));
const allNba = count(nba(parseCsv(teamsCsv)).filter((r) => r.type === 'All-NBA'));
const hof = new Set(parseCsv(careerCsv).filter((r) => r.hof === 'TRUE').map((r) => r.player_id));
const ws = new Map();
for (const r of nba(parseCsv(advCsv))) {
  if (MULTI.has(r.team)) continue;
  ws.set(r.player_id, (ws.get(r.player_id) ?? 0) + (Number(r.ws) || 0));
}
const debut = new Map();
for (const r of nba(parseCsv(totalsCsv)).sort((a, b) => a.season - b.season)) {
  if (MULTI.has(r.team) || debut.has(r.player_id)) continue;
  debut.set(r.player_id, { year: Number(r.season), team: r.team, pos: mainPos(r.pos) });
}

const out = {};
const picks = nba(parseCsv(draftCsv));
for (const [from, to] of YEARS) {
  for (let y = from; y <= to; y++) {
    out[y] = picks
      .filter((r) => Number(r.season) === y)
      .sort((a, b) => a.overall_pick - b.overall_pick)
      .filter((r) => {
        const id = r.player_id;
        return Number(r.overall_pick) <= 5 || allStar.has(id) || allNba.has(id) || hof.has(id) || (ws.get(id) ?? 0) >= MIN_WIN_SHARES;
      })
      .map((r) => {
        const id = r.player_id;
        const d = debut.get(id);
        return [
          Number(r.overall_pick), Number(r.round), r.tm, r.player, d?.pos ?? '', r.college && r.college !== 'NA' ? r.college : '',
          allStar.get(id) ?? 0, allNba.get(id) ?? 0, hof.has(id) ? 1 : 0, Math.round(ws.get(id) ?? 0),
          d?.year ?? 0, d?.team ?? '',
        ];
      });
  }
}

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'draftPicks.json');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, JSON.stringify(out).replace(/\],\[/g, '],\n[').replace(/\]\],"/g, ']],\n"') + '\n');
console.log(Object.entries(out).map(([y, l]) => `${y}:${l.length}`).join(' '));
