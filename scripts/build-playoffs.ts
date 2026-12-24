/**
 * Real playoff brackets of every season of the app (Standings → Playoffs → Real NBA).
 *
 *   npx tsx scripts/build-playoffs.ts
 *
 * Source: the bracket of each «{year} NBA playoffs» page of Wikipedia (CC BY-SA 4.0), cached in
 * scripts/.cache/playoffs. Run it again when a season's playoffs end (delete its cached page).
 * Output: src/data/playoffs/real.json
 *   [season] = { start: first day of the first round, seeds: { East, West } (1 to 8), series }
 *   series[key] = [wins, wins], keys as in src/utils/playoffs.ts (the upper team of the bracket first)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ERA_DATASETS, ERA_ORDER } from '../src/data/eras';
import { resolveIdentity } from '../src/teamLook';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = join(root, 'scripts/.cache/playoffs');
mkdirSync(cacheDir, { recursive: true });

async function page(year: number) {
  const file = join(cacheDir, `${year}.txt`);
  if (existsSync(file)) return readFileSync(file, 'utf8');
  const res = await fetch(`https://en.wikipedia.org/w/index.php?title=${year}_NBA_playoffs&action=raw`, {
    headers: { 'User-Agent': 'generic-data-script/1.0' },
  });
  if (!res.ok) throw new Error(`${year}: HTTP ${res.status}`);
  const text = await res.text();
  writeFileSync(file, text);
  await new Promise((r) => setTimeout(r, 1000));
  return text;
}

const out: Record<string, { start: string; seeds: { East: string[]; West: string[] }; series: Record<string, [number, number]> }> = {};
// Order of the seeds from top to bottom of each half of the bracket.
const SLOTS = [1, 8, 4, 5, 3, 6, 2, 7];

for (const era of ERA_ORDER) {
  const { seasons, teams, teamMap } = ERA_DATASETS[era];
  for (const { id: season } of seasons) {
    const year = Number(season.slice(0, 4)) + 1;
    const text = await page(year);
    if (/^#REDIRECT/i.test(text)) {
      console.log(`${season}: not played yet`);
      continue;
    }
    const idOf: Record<string, string> = {};
    for (const t of teams) {
      const look = resolveIdentity(t.id, season, true, { teamMap, seasons });
      if (look) idOf[`${look.city} ${look.name}`.replace('LA Clippers', 'Los Angeles Clippers')] = t.id;
    }
    const at = text.search(/\{\{16TeamBracket/);
    const fields: Record<string, string> = {};
    for (const m of text.slice(at).matchAll(/\|\s*(RD\d-(?:seed|team|score))0?(\d+)\s*=(.*)/g)) fields[m[1] + m[2]] ??= m[3];
    // Some pages link the teams only in the first round: later ones go by the name shown there.
    const shown: Record<string, string> = {};
    const label = (raw: string) => raw.replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/\{\{nowrap\||[{}\[\]'*]|<!--.*?-->|<[^>]*>/g, '').trim();
    const team = (round: number, n: number) => {
      const raw = fields[`RD${round}-team${n}`] ?? '';
      const name = raw.match(/\d{4}[–-]\d{2,4} (.+?) season/)?.[1] ?? '';
      const id = idOf[name] ?? shown[label(raw)];
      if (!id) throw new Error(`${season} RD${round} ${n}: unknown team «${raw}»`);
      shown[label(raw)] ??= id;
      return id;
    };
    const wins = (round: number, n: number) => Number((fields[`RD${round}-score${n}`] ?? '').match(/\d/)?.[0]);
    const seed = (n: number) => Number((fields[`RD1-seed${n}`] ?? '').match(/\d/)?.[0]);

    const seeds = { East: [] as string[], West: [] as string[] };
    const series: Record<string, [number, number]> = {};
    // Winners by round, to check that the bracket adds up.
    let alive: string[] = [];
    for (let i = 0; i < 16; i++) {
      const conf = i < 8 ? 'East' : 'West';
      if (seed(i + 1) !== SLOTS[i % 8]) throw new Error(`${season}: seed ${seed(i + 1)} in slot ${i + 1}`);
      seeds[conf][SLOTS[i % 8] - 1] = team(1, i + 1);
      alive.push(team(1, i + 1));
    }
    for (let round = 1; round <= 4; round++) {
      const next: string[] = [];
      const n = 16 >> (round - 1);
      for (let i = 0; i < n; i += 2) {
        const pair = [team(round, i + 1), team(round, i + 2)];
        const score: [number, number] = [wins(round, i + 1), wins(round, i + 2)];
        const need = round === 1 && year < 2003 ? 3 : 4;
        // The page may list a pair the other way round: keep the order of the bracket.
        if (pair[0] === alive[i + 1]) {
          pair.reverse();
          score.reverse();
        }
        if (pair[0] !== alive[i] || pair[1] !== alive[i + 1] || Math.max(...score) !== need || Math.min(...score) >= need)
          throw new Error(`${season} round ${round}: ${pair} ${score} (expected ${alive[i]}, ${alive[i + 1]})`);
        const half = n / 4;
        const key = round === 4 ? 'F' : `${i / 2 < half ? 'E' : 'W'}${round}${(i / 2) % half}`;
        // Finals: West first, as drawn on the phone (West on top).
        series[key] = round === 4 ? [score[1], score[0]] : score;
        next.push(score[0] > score[1] ? pair[0] : pair[1]);
      }
      alive = next;
    }
    const date = text.match(/\n\s*\|\s*dates?\s*=\s*(?:\{\{nowrap\|)?([A-Z][a-z]+\s+\d+)/)?.[1];
    if (!date) throw new Error(`${season}: no dates`);
    const start = new Date(`${date} ${year} 12:00:00 UTC`).toISOString().slice(0, 10);
    out[season] = { start, seeds, series };
    console.log(`${season}: ${start} · champion ${alive[0]}`);
  }
}
mkdirSync(join(root, 'src/data/playoffs'), { recursive: true });
writeFileSync(
  join(root, 'src/data/playoffs/real.json'),
  `{\n${Object.entries(out).map(([s, v]) => `${JSON.stringify(s)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`
);
