#!/usr/bin/env node
/**
 * Real results of the Modern Era season in progress (2026–27), for Clasificación → NBA real
 * (standings, power ranking and results of each day) and for every «Real» comparison in the app.
 *
 * Source: the game logs of Wikipedia's «2026–27 {team} season» articles (CC BY-SA 4.0), read with
 * index.php?action=raw. Same format as src/data/gameDay/schedule-modern-2026-27.json:
 *   teams[id] = [[day, rival, away (1|0), points?, rival's points?, best?, detail?], ...]
 * best = the team's top scorer that night: [name, points, rebounds?, assists?] (rebounds and
 * assists only when the same player also led the team in them; 0 when not); null when unknown.
 * detail = { r?, a?, v?, n? } for the page of the game: top rebounder and top passer
 * ([name, value], ties joined with " / "), and on the home team's row the arena and attendance.
 *
 *   node scripts/build-real-results.mjs --out out/schedule-modern-2026-27.json
 *   node scripts/build-real-results.mjs --out src/data/gameDay/schedule-modern-2026-27.json   # refresh the bundled copy
 *   node scripts/build-real-results.mjs --previous <url> --out ...   # keeps the previous file when a page fails
 *
 * GitHub Actions runs it every 3 hours (.github/workflows/real-results.yml) and publishes the file
 * alone on the `data-results` branch; the app reads it from there (src/utils/liveResults.ts).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const SEASON = '2026-27';
const USER_AGENT = 'Mozilla/5.0 (compatible; hoops-era-results/1.0; open-data build script)';
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const OUT = arg('--out') ?? 'out/schedule-modern-2026-27.json';
const PREVIOUS = arg('--previous');

const TEAMS = {
  ATL: 'Atlanta Hawks', BOS: 'Boston Celtics', BKN: 'Brooklyn Nets', CHA: 'Charlotte Hornets', CHI: 'Chicago Bulls',
  CLE: 'Cleveland Cavaliers', DAL: 'Dallas Mavericks', DEN: 'Denver Nuggets',
  DET: 'Detroit Pistons', GSW: 'Golden State Warriors', HOU: 'Houston Rockets', IND: 'Indiana Pacers',
  LAC: 'Los Angeles Clippers', LAL: 'Los Angeles Lakers', MEM: 'Memphis Grizzlies', MIA: 'Miami Heat',
  MIL: 'Milwaukee Bucks', MIN: 'Minnesota Timberwolves', NOP: 'New Orleans Pelicans', NYK: 'New York Knicks',
  OKC: 'Oklahoma City Thunder', ORL: 'Orlando Magic', PHI: 'Philadelphia 76ers', PHX: 'Phoenix Suns',
  POR: 'Portland Trail Blazers', SAC: 'Sacramento Kings', SAS: 'San Antonio Spurs', TOR: 'Toronto Raptors',
  UTA: 'Utah Jazz', WAS: 'Washington Wizards',
};
/** Short names used in the game logs ("@ Boston", "L.A. Lakers"). */
const SHORT = {
  Atlanta: 'ATL', Boston: 'BOS', Brooklyn: 'BKN', Charlotte: 'CHA', Chicago: 'CHI', Cleveland: 'CLE',
  Dallas: 'DAL', Denver: 'DEN', Detroit: 'DET', 'Golden State': 'GSW', Houston: 'HOU', Indiana: 'IND',
  'L.A. Clippers': 'LAC', 'LA Clippers': 'LAC', 'L.A. Lakers': 'LAL', 'LA Lakers': 'LAL', Memphis: 'MEM',
  Miami: 'MIA', Milwaukee: 'MIL', Minnesota: 'MIN', 'New Orleans': 'NOP', 'New York': 'NYK',
  'Oklahoma City': 'OKC', Orlando: 'ORL', Philadelphia: 'PHI', Phoenix: 'PHX', Portland: 'POR',
  Sacramento: 'SAC', 'San Antonio': 'SAS', Toronto: 'TOR', Utah: 'UTA', Washington: 'WAS',
};
const MONTHS = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const unlink = (s) => s.replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1');
const stripRefs = (s) => s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '');
/** "November 25" → 2026-11-25 (Jun–Dec 2026; Jan–May 2027). */
function isoDay(text) {
  const m = text.match(/(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})/);
  if (!m) return null;
  const month = MONTHS[m[1]];
  const year = month >= 6 ? 2026 : 2027;
  return `${year}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

async function raw(title) {
  const url = `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(title.replace(/ /g, '_'))}&action=raw`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.ok) {
      const text = await res.text();
      await sleep(1200);
      return text;
    }
    if (attempt >= 5) throw new Error(`${title}: HTTP ${res.status}`);
    await sleep(attempt * 15000);
  }
}

/** "[[Mitchell Robinson|Robinson]]" → "Mitchell Robinson"; plain text stays as written. */
const fullName = (s) =>
  s.replace(/\{\{(?:tooltip|abbr)\|[^|}]*\|([^}]*)\}\}/gi, '$1').replace(/\[\[([^|\]]*)(?:\|[^\]]+)?\]\]/g, (_, target) => target.replace(/\s*\([^)]*\)$/, '')).replace(/<[^>]+>/g, '').replace(/'''?/g, '').trim();
/** A leader cell: "[[Paul George]] (38)" / "Brown, Tatum (25)" → { names, value }. */
function leader(cell) {
  const m = fullName(cell ?? '').match(/^(.+?)\s*\((\d+)\)\s*$/);
  // "three players" (a tie with no names) says nothing about who.
  if (!m || /\bplayers\b/i.test(m[1])) return null;
  return { names: m[1].split(/\s*(?:,|\/)\s*/), value: Number(m[2]) };
}
/** Same player, also when one cell has only the surname ("Tatum" / "Jayson Tatum"). */
const samePlayer = (a, b) => a === b || a.endsWith(` ${b}`) || b.endsWith(` ${a}`);
/** The team's top scorer of the night, with rebounds and assists when he also led them. */
export function bestOfNight(cells) {
  const pts = leader(cells[4]);
  if (!pts) return null;
  const name = pts.names.join(' / ');
  if (pts.names.length > 1) return [name, pts.value];
  const also = (cell) => {
    const l = leader(cell);
    return l && l.names.some((n) => samePlayer(n, pts.names[0])) ? l.value : 0;
  };
  const best = [name, pts.value, also(cells[5]), also(cells[6])];
  while (best.length > 2 && best[best.length - 1] === 0) best.pop();
  return best;
}

/** What the page of a game adds: top rebounder and passer, arena and attendance. */
export function detailOf(cells, away) {
  const detail = {};
  for (const [key, cell] of [['r', cells[5]], ['a', cells[6]]]) {
    const l = leader(cell);
    if (l) detail[key] = [l.names.join(' / '), l.value];
  }
  if (!away) {
    const [arena, crowd] = unlink(cells[7] ?? '').split(/<br\s*\/?>/i);
    if (arena?.trim()) detail.v = arena.replace(/\{\{[^}]*\}\}|<[^>]+>|'''?/g, '').trim();
    const n = Number((crowd ?? '').match(/\d{1,3}(?:,\d{3})+|\d+/)?.[0].replace(/,/g, ''));
    if (n) detail.n = n;
  }
  return Object.keys(detail).length ? detail : null;
}

/** Regular-season games of one team-season article. */
export function parseGameLog(id, wikitext) {
  const text = stripRefs(wikitext);
  const start = text.indexOf('=== Regular season ===') >= 0 ? text.indexOf('=== Regular season ===') : text.indexOf('===Regular season===');
  if (start < 0) throw new Error(`${id}: no regular season game log`);
  const end = text.indexOf('{{NBA game log end', start);
  const log = text.slice(start, end);
  const games = [];
  for (const block of log.split(/\n\|-/).slice(1)) {
    const cells = block.split('\n').filter((l) => l.startsWith('|')).map((l) => l.replace(/^\|\s?/, '').trim());
    if (cells.length < 4 || !/^\d+$/.test(cells[0])) continue;
    const day = isoDay(unlink(cells[1]));
    const opp = unlink(cells[2]);
    const away = opp.startsWith('@');
    const rival = SHORT[opp.replace(/^@\s*/, '').replace(/\s*\(.*\)$/, '').trim()];
    if (!day || !rival) throw new Error(`${id}: cannot read game ${cells[0]}: ${cells[1]} / ${cells[2]}`);
    const score = cells[3].match(/\{\{NBA game\|[^}]*pf=(\d+)\|+pa=(\d+)/);
    const played = score && !cells[3].startsWith('<!--');
    if (!played) {
      games.push([day, rival, away ? 1 : 0]);
      continue;
    }
    const best = bestOfNight(cells);
    const detail = detailOf(cells, away);
    games.push([day, rival, away ? 1 : 0, Number(score[1]), Number(score[2]), ...(detail ? [best, detail] : best ? [best] : [])]);
  }
  return games.sort((a, b) => a[0].localeCompare(b[0]));
}

async function previous() {
  if (!PREVIOUS) return null;
  try {
    const res = await fetch(PREVIOUS);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const prev = await previous();
const teams = {};
const failed = [];
for (const [id, name] of Object.entries(TEAMS)) {
  try {
    teams[id] = parseGameLog(id, await raw(`2026–27 ${name} season`));
  } catch (e) {
    console.warn(String(e));
    if (!prev?.teams?.[id]) throw e;
    teams[id] = prev.teams[id];
    failed.push(id);
  }
}

// A game is played once either side has it: fill the other side's score (pages are edited at different times).
for (const [id, games] of Object.entries(teams)) {
  for (const g of games) {
    if (g.length >= 5) continue;
    const other = teams[g[1]]?.find((o) => o[0] === g[0] && o[1] === id && o.length >= 5);
    if (other) g.push(other[4], other[3]);
  }
}

const played = Object.values(teams).reduce((n, g) => n + g.filter((x) => x.length >= 5).length, 0) / 2;
const last = Object.values(teams).flat().filter((g) => g.length >= 5).map((g) => g[0]).sort().at(-1);
if (prev?.teams) {
  const before = Object.values(prev.teams).reduce((n, g) => n + g.filter((x) => x.length >= 5).length, 0) / 2;
  if (played + 5 < before) throw new Error(`Fewer games played than the last run (${played} < ${before}): not publishing`);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify({
    source: 'Wikipedia (CC BY-SA 4.0): 2026–27 team-season game logs',
    season: SEASON,
    updatedAt: new Date().toISOString(),
    lastDay: last,
    teams,
  }) + '\n',
);
console.log(`${played} games played, last ${last}${failed.length ? `; kept previous for ${failed.join(', ')}` : ''}`);
