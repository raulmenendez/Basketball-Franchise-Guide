#!/usr/bin/env node
/**
 * Builds the real regular-season schedule of the first season of each era, used by Game Day to
 * fill "Your schedule" on its own (2K MyNBA Eras plays the real schedule in its first season).
 *
 * Source: FiveThirtyEight's NBA game history (nba-elo/nbaallelo.csv, every game since 1946-47,
 * from Basketball-Reference), in the public fivethirtyeight/data repository.
 *
 *   node scripts/build-schedules.mjs              # downloads the CSV (18 MB)
 *   node scripts/build-schedules.mjs nbaallelo.csv
 *
 * Output: src/data/gameDay/schedule-{era}-{season}.json
 *   teams[teamId] = [[YYYY-MM-DD, rivalId, away (1|0), points, rival points], ...]  (real result)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const URL_CSV = 'https://raw.githubusercontent.com/fivethirtyeight/data/master/nba-elo/nbaallelo.csv';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** First season of each era (dataset year = the year the season ends). */
const TARGETS = [
  { era: 'magic', year: 1984 },
  { era: 'jordan', year: 1992 },
  { era: 'kobe', year: 2003 },
  { era: 'lebron', year: 2011 },
].filter((t) => !process.env.ONLY || t.era === process.env.ONLY);

/** Basketball-Reference ids that differ from the app's team ids. */
const IDS = { CHH: 'CHA', PHO: 'PHX', WSB: 'WAS', KCK: 'SAC', SDC: 'LAC' };
const appId = (id) => IDS[id] ?? id;
const seasonId = (y) => `${y - 1}-${String(y % 100).padStart(2, '0')}`;

const arg = process.argv[2];
const text = arg ? readFileSync(arg, 'utf8') : await (await fetch(URL_CSV)).text();
const [head, ...lines] = text.trim().split('\n');
const col = Object.fromEntries(head.split(',').map((h, i) => [h, i]));

for (const { era, year } of TARGETS) {
  const teams = {};
  for (const line of lines) {
    const r = line.split(',');
    if (Number(r[col.year_id]) !== year || r[col.is_playoffs] !== '0' || r[col.lg_id] !== 'NBA') continue;
    const [m, d, y] = r[col.date_game].split('/');
    const day = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    const team = appId(r[col.team_id]);
    (teams[team] ??= []).push([
      day,
      appId(r[col.opp_id]),
      r[col.game_location] === 'A' ? 1 : 0,
      Number(r[col.pts]),
      Number(r[col.opp_pts]),
    ]);
  }
  for (const games of Object.values(teams)) games.sort((a, b) => a[0].localeCompare(b[0]));
  const file = join(root, 'src', 'data', 'gameDay', `schedule-${era}-${seasonId(year)}.json`);
  writeFileSync(file, JSON.stringify({ source: 'Basketball-Reference (via fivethirtyeight/data nba-elo)', season: seasonId(year), teams }) + '\n');
  console.log(`${era} ${seasonId(year)}: ${Object.keys(teams).length} teams, ${Object.values(teams).map((g) => g.length).join('/')}`);
}
