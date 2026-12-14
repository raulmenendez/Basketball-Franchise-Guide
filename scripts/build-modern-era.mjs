#!/usr/bin/env node
/**
 * Builds the data of the Modern Era (NBA 2K MyNBA Eras: the current 2026–27 season).
 *
 * Sources:
 *   - English Wikipedia (CC BY-SA 4.0): each team's roster template ("Template:New York Knicks roster")
 *     for players, jerseys and positions; "List of 2026–27 NBA season transactions" for the moves
 *     made after Opening Night; each team-season article ("2026–27 New York Knicks season") for the
 *     full 82-game schedule with the results played so far.
 *   - Basketball-Reference season stats (Player Per Game.csv, via the public
 *     sumitrodatta/bball-reference-datasets repository) for games started and minutes, used to
 *     pick each team's starting five and rotation. Wikipedia only publishes those at season end.
 *
 *   node scripts/build-modern-era.mjs            # downloads what is not cached yet
 *   node scripts/build-modern-era.mjs --offline  # only uses scripts/.cache/modern
 *
 * Output:
 *   src/data/modern/openingNight.json   rosters on Opening Night (Oct 20, 2026) by team, plus the
 *                                       signings made since then (players on a roster today)
 *   src/data/real/modern.json           real 2026–27 starters + rotation to date, and record
 *   src/data/gameDay/schedule-modern-2026-27.json   real schedule: [day, rival, away, pts?, oppPts?]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'scripts', '.cache', 'modern');
const OFFLINE = process.argv.includes('--offline');
const USER_AGENT = 'Mozilla/5.0 (compatible; nba-eras-modern/1.0; open-data build script)';
const SEASON = '2026-27';
const YEAR = 2027; // dataset year = the year the season ends
const OPENING_NIGHT = '2026-10-20';
const ROTATION_SIZE = 9;

/** App team id → franchise name used by Wikipedia. */
const TEAMS = {
  ATL: 'Atlanta Hawks', BOS: 'Boston Celtics', BKN: 'Brooklyn Nets', CHA: 'Charlotte Hornets',
  CHI: 'Chicago Bulls', CLE: 'Cleveland Cavaliers', DAL: 'Dallas Mavericks', DEN: 'Denver Nuggets',
  DET: 'Detroit Pistons', GSW: 'Golden State Warriors', HOU: 'Houston Rockets', IND: 'Indiana Pacers',
  LAC: 'Los Angeles Clippers', LAL: 'Los Angeles Lakers', MEM: 'Memphis Grizzlies', MIA: 'Miami Heat',
  MIL: 'Milwaukee Bucks', MIN: 'Minnesota Timberwolves', NOP: 'New Orleans Pelicans', NYK: 'New York Knicks',
  OKC: 'Oklahoma City Thunder', ORL: 'Orlando Magic', PHI: 'Philadelphia 76ers', PHX: 'Phoenix Suns',
  POR: 'Portland Trail Blazers', SAC: 'Sacramento Kings', SAS: 'San Antonio Spurs', TOR: 'Toronto Raptors',
  UTA: 'Utah Jazz', WAS: 'Washington Wizards',
};
const BY_NAME = Object.fromEntries(Object.entries(TEAMS).map(([id, name]) => [name, id]));
/** Short names used in the game logs ("@ Boston", "L.A. Lakers"). */
const SHORT = {
  Atlanta: 'ATL', Boston: 'BOS', Brooklyn: 'BKN', Charlotte: 'CHA', Chicago: 'CHI', Cleveland: 'CLE',
  Dallas: 'DAL', Denver: 'DEN', Detroit: 'DET', 'Golden State': 'GSW', Houston: 'HOU', Indiana: 'IND',
  'L.A. Clippers': 'LAC', 'LA Clippers': 'LAC', 'L.A. Lakers': 'LAL', 'LA Lakers': 'LAL', Memphis: 'MEM',
  Miami: 'MIA', Milwaukee: 'MIL', Minnesota: 'MIN', 'New Orleans': 'NOP', 'New York': 'NYK',
  'Oklahoma City': 'OKC', Orlando: 'ORL', Philadelphia: 'PHI', Phoenix: 'PHX', Portland: 'POR',
  Sacramento: 'SAC', 'San Antonio': 'SAS', Toronto: 'TOR', Utah: 'UTA', Washington: 'WAS',
};
/** Basketball-Reference team codes → app ids. */
const BBREF = { BRK: 'BKN', CHO: 'CHA', PHO: 'PHX' };

// ---------- Download (cached) ----------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function raw(title) {
  mkdirSync(CACHE, { recursive: true });
  const file = join(CACHE, `${title.replace(/[^A-Za-z0-9]+/g, '_')}.txt`);
  if (existsSync(file)) return readFileSync(file, 'utf8');
  if (OFFLINE) throw new Error(`Not cached: ${title}`);
  const url = `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(title.replace(/ /g, '_'))}&action=raw`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.ok) {
      const text = await res.text();
      writeFileSync(file, text);
      await sleep(1500);
      return text;
    }
    if (attempt >= 6) throw new Error(`${title}: HTTP ${res.status}`);
    await sleep(attempt * 15000);
  }
}

async function csv(file) {
  const cached = join(CACHE, file.replace(/ /g, '_'));
  if (existsSync(cached)) return readFileSync(cached, 'utf8');
  if (OFFLINE) throw new Error(`Not cached: ${file}`);
  const res = await fetch(`https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/${encodeURIComponent(file)}`);
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  const text = await res.text();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(cached, text);
  return text;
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

// ---------- Helpers ----------

/** Same as normalizeName in src/utils/realRosters.ts. */
const norm = (name) =>
  name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z0-9]/g, '');
const unlink = (s) => s.replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1');
const stripRefs = (s) => s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '');
const MONTHS = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 };
/** "November 25" → 2026-11-25 (Jun–Dec 2026: draft, summer and first half; Jan–May 2027). */
function isoDay(text) {
  const m = text.match(/(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})/);
  if (!m) return null;
  const month = MONTHS[m[1]];
  const year = month >= 6 ? 2026 : 2027;
  return `${year}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}
/** Wikipedia position → app position (used when Basketball-Reference has no row yet). */
const WIKI_POS = { PG: 'PG', SG: 'SG', G: 'SG', GF: 'SF', SF: 'SF', F: 'PF', PF: 'PF', FC: 'PF', C: 'C' };

// ---------- 1. Current rosters (Wikipedia templates) ----------

/** Names Wikipedia writes differently from Basketball-Reference / NBA 2K. */
const NAME_FIXES = { 'Jakob Pöltl': 'Jakob Poeltl', 'Sviatoslav Mykhailiuk': 'Svi Mykhailiuk' };
// "P. J. Washington" → "P.J. Washington", as NBA 2K and Basketball-Reference write it.
const fixName = (n) => NAME_FIXES[n] ?? n.replace(/\b([A-Z])\. (?=[A-Z]\.)/g, '$1.');

// Basketball-Reference spelling of each name ("VJ Edgecombe", "GG Jackson II"): it is also how
// NBA 2K writes them, and Game Day profiles are keyed by it.
const SPELLING = new Map();
for (const r of parseCsv(await csv('Player Per Game.csv'))) {
  if (r.lg === 'NBA' && Number(r.season) >= YEAR - 3) SPELLING.set(norm(r.player), r.player);
}
const spell = (n) => SPELLING.get(norm(n)) ?? n;

const current = {}; // team -> [{ name, jersey, wikiPos, twoWay }]
for (const [id, name] of Object.entries(TEAMS)) {
  const text = await raw(`Template:${name} roster`);
  current[id] = [];
  for (const m of text.matchAll(/\{\{\s*player2\s*\|([^}]*)\}\}/g)) {
    const f = Object.fromEntries(
      m[1].split('|').map((kv) => kv.split('=').map((s) => s.trim())).filter((kv) => kv.length === 2)
    );
    const player = spell(fixName((f.name ?? `${f.first} ${f.last}`).trim()));
    current[id].push({ name: player, jersey: f.num ?? '', wikiPos: f.pos ?? '', twoWay: /TW/.test(f.note ?? '') });
  }
}

// ---------- 2. Moves since Opening Night (Wikipedia transactions list) ----------

const tx = stripRefs(await raw('List of 2026–27 NBA season transactions'));
const section = (title) => {
  const i = tx.indexOf(`===${title}===`);
  const j = tx.indexOf('\n===', i + 5);
  return i < 0 ? '' : tx.slice(i, j < 0 ? undefined : j);
};

// Trades after Opening Night: [{ date, legs: { team: [players] } }]
const trades = [];
{
  let date = null;
  let cur = null;
  let team = null;
  for (const line of section('Trades').split('\n')) {
    const d = line.match(/^\|\s*(?:rowspan=\d+\s*\|\s*)?((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2})/);
    if (d) {
      date = isoDay(d[1]);
      cur = { date, legs: {} };
      if (date > OPENING_NIGHT) trades.push(cur);
    }
    const to = line.match(/To \[\[([^\]|]+)/);
    if (to && cur) {
      team = BY_NAME[to[1]];
      if (cur.legs[team]) { cur = { date, legs: {} }; if (date > OPENING_NIGHT) trades.push(cur); }
      cur.legs[team] = [];
    }
    if (/^\*/.test(line) && team && cur && !/pick|rights|cash|exception/i.test(line)) {
      const p = unlink(line.replace(/^\*\s*/, '')).replace(/\s*\(.*\)\s*$/, '').trim();
      if (p) cur.legs[team].push(spell(fixName(p)));
    }
  }
}

// Signings after Opening Night (free agents and two-way contracts)
const signings = [];
for (const title of ['Free agents', 'Two-way contracts']) {
  let date = null;
  const rows = section(title).split(/\n\|-/);
  for (const row of rows) {
    const name = row.match(/\{\{sortname\|([^|}]+)\|([^|}]+)(?:\|[^}]*)?\}\}/);
    const d = row.match(/align="?center"?\|?\s*((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2})/);
    if (d) date = isoDay(d[1]);
    if (!name || !date || date <= OPENING_NIGHT) continue;
    const teams = [...row.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map((m) => BY_NAME[m[1]]).filter(Boolean);
    if (!teams.length) continue;
    signings.push({
      name: spell(fixName(`${name[1]} ${name[2]}`.trim())),
      date,
      to: teams[0],
      from: teams[1] ?? null,
      twoWay: title === 'Two-way contracts',
      tenDay: /10-day/i.test(row) || /#fec/.test(row),
    });
  }
}

// Draft picks of 2026 (role notes for rookies)
const draft = {};
for (const title of ['First round', 'Second round']) {
  for (const row of section(title).split(/\n\|-/)) {
    const pick = row.match(/^\s*\|\s*(\d{1,2})\s*$/m);
    const player = row.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    if (pick && player) draft[norm(player[2] ?? player[1])] = Number(pick[1]);
  }
}

// ---------- 3. Opening Night rosters ----------

const traded = new Map(); // name -> { from, to, date }
for (const t of trades) {
  const teams = Object.keys(t.legs);
  for (const [to, players] of Object.entries(t.legs)) {
    for (const p of players) {
      // Two-team trade: the player came from the other team; with more teams, from the first other.
      const from = teams.find((x) => x !== to);
      traded.set(norm(p), { from, to, date: t.date });
    }
  }
}
const signedLater = new Map(); // name -> latest signing that put him on his current team
for (const s of signings) {
  const onRoster = current[s.to]?.some((p) => norm(p.name) === norm(s.name));
  if (onRoster) signedLater.set(norm(s.name), s);
}

const opening = {};
const later = []; // players on a roster now who joined after Opening Night
for (const [team, players] of Object.entries(current)) {
  for (const p of players) {
    const key = norm(p.name);
    const s = signedLater.get(key);
    if (s && s.to === team) {
      later.push({ ...p, team, signing: s });
      continue;
    }
    const t = traded.get(key);
    const home = t && t.to === team ? t.from : team;
    (opening[home] ??= []).push(p);
  }
}

// ---------- 4. Starters and rotation (Basketball-Reference per-game stats) ----------

const perGame = parseCsv(await csv('Player Per Game.csv')).filter((r) => r.lg === 'NBA' && Number(r.season) === YEAR);
const stats = new Map(); // `${team}|${norm}` -> row
const anyTeam = new Map(); // norm -> combined or only row
for (const r of perGame) {
  const team = BBREF[r.team] ?? r.team;
  const row = { name: r.player, pos: (r.pos || '').split('-')[0], g: Number(r.g) || 0, gs: Number(r.gs) || 0, mpg: Number(r.mp_per_game) || 0 };
  if (/^(TOT|\dTM)$/.test(r.team)) anyTeam.set(norm(r.player), row);
  else {
    stats.set(`${team}|${norm(r.player)}`, row);
    if (!anyTeam.has(norm(r.player))) anyTeam.set(norm(r.player), row);
  }
}
const POS_ORDER = { PG: 0, SG: 1, SF: 2, PF: 3, C: 4 };
const posOf = (p) => anyTeam.get(norm(p.name))?.pos || WIKI_POS[p.wikiPos] || WIKI_POS[p.wikiPos?.split('/')[0]] || 'SF';
const POS_LABEL = { PG: 'Point Guard', SG: 'Shooting Guard', SF: 'Small Forward', PF: 'Power Forward', C: 'Center' };

const openingOut = {};
for (const team of Object.keys(TEAMS)) {
  const list = (opening[team] ?? []).map((p) => {
    const st = stats.get(`${team}|${norm(p.name)}`);
    return { ...p, pos: posOf(p), gs: st?.gs ?? 0, min: (st?.g ?? 0) * (st?.mpg ?? 0) };
  });
  const starters = new Set(
    [...list].filter((p) => p.gs > 0).sort((a, b) => b.gs - a.gs || b.min - a.min).slice(0, 5).map((p) => p.name)
  );
  const rotation = new Set(
    [...list].filter((p) => !starters.has(p.name) && p.min > 0).sort((a, b) => b.min - a.min).slice(0, ROTATION_SIZE - 5).map((p) => p.name)
  );
  openingOut[team] = list
    .sort((a, b) => Number(starters.has(b.name)) - Number(starters.has(a.name)) || POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.min - a.min)
    .map((p) => {
      const pick = draft[norm(p.name)];
      const role = starters.has(p.name)
        ? `Starting ${POS_LABEL[p.pos]}`
        : pick
          ? `2026 #${pick} Pick`
          : p.twoWay
            ? 'Two-Way Contract'
            : rotation.has(p.name)
              ? 'Rotation Player'
              : '';
      return [p.name, p.pos, p.jersey, starters.has(p.name) ? 1 : 0, role];
    });
}
const laterOut = later.map((p) => ({
  name: p.name,
  pos: posOf(p),
  jersey: p.jersey,
  team: p.team,
  date: p.signing.date,
  from: p.signing.from,
  twoWay: p.signing.twoWay,
  tenDay: p.signing.tenDay,
}));
const tradesOut = trades.map((t) => ({ date: t.date, legs: t.legs }));

mkdirSync(join(ROOT, 'src', 'data', 'modern'), { recursive: true });
writeFileSync(
  join(ROOT, 'src', 'data', 'modern', 'openingNight.json'),
  JSON.stringify(
    {
      source: 'Wikipedia (CC BY-SA 4.0) team roster templates and 2026–27 transactions; starters by games started from Basketball-Reference',
      openingNight: OPENING_NIGHT,
      teams: openingOut,
      signings: laterOut,
      trades: tradesOut,
    },
    null,
    1
  ) + '\n'
);

// ---------- 5. Schedule and records (Wikipedia team-season game logs) ----------

const schedule = {};
const records = {};
for (const [id, name] of Object.entries(TEAMS)) {
  const text = stripRefs(await raw(`2026–27 ${name} season`));
  const start = text.indexOf('=== Regular season ===') >= 0 ? text.indexOf('=== Regular season ===') : text.indexOf('===Regular season===');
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
    const score = cells[3].match(/\{\{NBA game\|[^}]*pf=(\d+)\|pa=(\d+)/);
    const played = score && !cells[3].startsWith('<!--');
    games.push(played ? [day, rival, away ? 1 : 0, Number(score[1]), Number(score[2])] : [day, rival, away ? 1 : 0]);
  }
  games.sort((a, b) => a[0].localeCompare(b[0]));
  schedule[id] = games;
  const done = games.filter((g) => g.length === 5);
  records[id] = { w: done.filter((g) => g[3] > g[4]).length, l: done.filter((g) => g[3] < g[4]).length };
}
writeFileSync(
  join(ROOT, 'src', 'data', 'gameDay', `schedule-modern-${SEASON}.json`),
  JSON.stringify({ source: 'Wikipedia (CC BY-SA 4.0): 2026–27 team-season game logs', season: SEASON, teams: schedule }) + '\n'
);

// ---------- 6. Real 2026–27 rosters to date ----------

const real = {};
for (const team of Object.keys(TEAMS)) {
  const rows = [...stats.entries()].filter(([k]) => k.startsWith(`${team}|`)).map(([, r]) => r);
  const starters = [...rows].sort((a, b) => b.gs - a.gs || b.g * b.mpg - a.g * a.mpg).slice(0, 5);
  const rest = rows.filter((r) => !starters.includes(r)).sort((a, b) => b.g * b.mpg - a.g * a.mpg).slice(0, ROTATION_SIZE - 5);
  starters.sort((a, b) => (POS_ORDER[a.pos] ?? 2) - (POS_ORDER[b.pos] ?? 2));
  real[team] = {
    ...records[team],
    playoffs: null,
    players: [...starters, ...rest].map((r) => [r.name, POS_ORDER[r.pos] === undefined ? 'SF' : r.pos, r.g, r.gs, r.mpg]),
  };
}
writeFileSync(
  join(ROOT, 'src', 'data', 'real', 'modern.json'),
  JSON.stringify({
    source: 'Season to date: games started and minutes from Basketball-Reference (via sumitrodatta/bball-reference-datasets); records from Wikipedia game logs',
    seasons: { [SEASON]: real },
  }) + '\n'
);

console.log(
  `Opening Night: ${Object.values(openingOut).flat().length} players · signed later: ${laterOut.length} · trades after Opening Night: ${tradesOut.length}`
);
console.log(`Schedule: ${Object.values(schedule).map((g) => g.length).join('/')}`);
console.log(`Stats rows ${YEAR}: ${perGame.length}`);
