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
 *   node scripts/build-real-rosters.mjs --offline  # only uses scripts/.cache/wikipedia
 *
 * Output: src/data/real/magic.json, jordan.json, kobe.json and lebron.json
 *   seasons[seasonId][teamId] = { w, l, playoffs, players: [name, pos, games, gamesStarted, minutesPerGame][] }
 *   The first 5 players are the most frequent starters (by games started, ordered PG→C);
 *   the rest are the next players by total minutes played for that team.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'scripts', '.cache', 'wikipedia');
const API = 'https://en.wikipedia.org/w/api.php';
const USER_AGENT = 'nba-eras-real-rosters/1.0 (open-data build script; https://github.com/)';
const OFFLINE = process.argv.includes('--offline');
const ROTATION_SIZE = 9;
const SOURCE = 'Wikipedia (CC BY-SA 4.0): team-season and player articles';

/** Seasons are named by the year they start (1991 = 1991-92). */
const ERAS = {
  magic: { from: 1983, to: 1990 },
  jordan: { from: 1991, to: 2001 },
  kobe: { from: 2002, to: 2009 },
  lebron: { from: 2010, to: 2010 },
};

/** App team id → Wikipedia franchise name for a season, or null if the team did not play then. */
function franchise(id, y, era) {
  const always = {
    ATL: 'Atlanta Hawks', BOS: 'Boston Celtics', CHI: 'Chicago Bulls', CLE: 'Cleveland Cavaliers',
    DAL: 'Dallas Mavericks', DEN: 'Denver Nuggets', DET: 'Detroit Pistons', GSW: 'Golden State Warriors',
    HOU: 'Houston Rockets', IND: 'Indiana Pacers', LAL: 'Los Angeles Lakers', MIL: 'Milwaukee Bucks',
    NJN: 'New Jersey Nets', NYK: 'New York Knicks', PHI: 'Philadelphia 76ers', PHX: 'Phoenix Suns',
    POR: 'Portland Trail Blazers', SAS: 'San Antonio Spurs', UTA: 'Utah Jazz',
  };
  if (always[id]) return always[id];
  switch (id) {
    case 'LAC': return y <= 1983 ? 'San Diego Clippers' : 'Los Angeles Clippers';
    case 'SAC': return y <= 1984 ? 'Kansas City Kings' : 'Sacramento Kings';
    case 'WAS': return y <= 1996 ? 'Washington Bullets' : 'Washington Wizards';
    // The Kobe era keeps Oklahoma City under the Seattle team id; the LeBron era uses OKC.
    case 'SEA': return era === 'lebron' ? null : y <= 2007 ? 'Seattle SuperSonics' : 'Oklahoma City Thunder';
    case 'OKC': return era === 'lebron' ? 'Oklahoma City Thunder' : null;
    case 'MIA': return y >= 1988 ? 'Miami Heat' : null;
    case 'CHA': return y >= 1988 && y <= 2001 ? 'Charlotte Hornets' : y >= 2004 ? 'Charlotte Bobcats' : null;
    case 'MIN': return y >= 1989 ? 'Minnesota Timberwolves' : null;
    case 'ORL': return y >= 1989 ? 'Orlando Magic' : null;
    case 'TOR': return y >= 1995 ? 'Toronto Raptors' : null;
    // The Jordan era keeps the 2001-02 Memphis Grizzlies under the Vancouver team id.
    case 'VAN': return era === 'jordan' && y >= 1995 ? (y <= 2000 ? 'Vancouver Grizzlies' : 'Memphis Grizzlies') : null;
    case 'MEM': return (era === 'kobe' || era === 'lebron') && y >= 2001 ? 'Memphis Grizzlies' : null;
    case 'NOH': return y >= 2002 ? (y === 2005 || y === 2006 ? 'New Orleans/Oklahoma City Hornets' : 'New Orleans Hornets') : null;
    default: return null;
  }
}
const TEAM_IDS = ['ATL', 'BOS', 'CHA', 'CHI', 'CLE', 'DAL', 'DEN', 'DET', 'GSW', 'HOU', 'IND', 'LAC', 'LAL', 'MEM', 'MIA',
  'MIL', 'MIN', 'NJN', 'NOH', 'NYK', 'OKC', 'ORL', 'PHI', 'PHX', 'POR', 'SAC', 'SAS', 'SEA', 'TOR', 'UTA', 'VAN', 'WAS'];

/** Compares team-season titles across spellings: "1977-78 …", "1977–78 …", "1999–2000 …". */
const seasonKey = (title) => title.trim().replace(/^(\d{4})[-–](\d{2}|\d{4})/, (_, y) => `${y}`).replace(/_/g, ' ').toLowerCase();
const seasonId = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
// Wikipedia writes the turn of the century in full: "1999–2000 Atlanta Hawks season".
const seasonTitle = (y, name) => `${y}–${y === 1999 ? 2000 : String((y + 1) % 100).padStart(2, '0')} ${name} season`;

/**
 * Wikipedia names that differ from the names used by the app (and by NBA 2K rosters).
 * Keys are Wikipedia names (or article titles, for namesakes); values are the app's names.
 */
const NAME_FIXES = {
  'Penny Hardaway': 'Anfernee Hardaway', 'David Greenwood': 'Dave Greenwood', 'Dino Rađa': 'Dino Radja',
  'Micheal Ray Richardson': 'Michael Ray Richardson', 'Cadillac Anderson': 'Greg Anderson',
  'Metta Sandiford-Artest': 'Metta World Peace', 'Louis Williams': 'Lou Williams', 'Joe C. Meriweather': 'Joe Meriweather',
  'Akeem Olajuwon': 'Hakeem Olajuwon', 'Dwayne Washington': 'Pearl Washington', 'John "Hot Rod" Williams': 'Hot Rod Williams',
  'John Williams (basketball, born 1962)': 'Hot Rod Williams', 'Aleksandar Pavlović': 'Sasha Pavlović',
  'Michael Sweetney': 'Mike Sweetney', 'Louis Amundson': 'Lou Amundson', 'George L. Johnson': 'George Johnson',
  'Predrag Danilović': 'Sasha Danilović', 'Slava Medvedenko': 'Stanislav Medvedenko', 'Michael Batiste': 'Mike Batiste',
  'Flip Murray': 'Ronald Murray', 'Saša Vujačić': 'Sasha Vujačić', 'Victor Khryapa': 'Viktor Khryapa',
  'Nene Hilario': 'Nenê', 'Maurice Williams': 'Mo Williams', 'Predrag Stojaković': 'Peja Stojaković', 'Bill Walker': 'Henry Walker',
};
function appName(name, title, teamId) {
  const plainName = name.replace(/\s*\([^)]*\)$/, '');
  // Two John Williamses: "Hot Rod" played for Cleveland, Phoenix and Dallas.
  if (plainName === 'John Williams' && ['CLE', 'PHX', 'DAL'].includes(teamId)) return 'Hot Rod Williams';
  return NAME_FIXES[title] ?? NAME_FIXES[name] ?? NAME_FIXES[plainName] ?? plainName;
}

// ---------------------------------------------------------------- Wikipedia access (cached)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cacheFile = (title) => join(CACHE, `${title.replace(/[^\p{L}\p{N}]+/gu, '_')}.json`);

/** Returns { title → { title, text, missing } } for the requested titles, following redirects. */
async function fetchPages(titles) {
  mkdirSync(CACHE, { recursive: true });
  const out = {};
  const todo = [];
  for (const t of new Set(titles)) {
    if (existsSync(cacheFile(t))) out[t] = JSON.parse(readFileSync(cacheFile(t), 'utf8'));
    else todo.push(t);
  }
  if (todo.length && OFFLINE) {
    for (const t of todo) out[t] = { title: t, text: null, missing: true };
    return out;
  }
  for (let i = 0; i < todo.length; i += 50) {
    const batch = todo.slice(i, i + 50);
    const body = new URLSearchParams({
      action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1',
      titles: batch.join('|'), format: 'json', formatversion: '2', maxlag: '5',
    });
    let json;
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(API, { method: 'POST', body, headers: { 'User-Agent': USER_AGENT } });
      if (res.ok) {
        json = await res.json();
        if (!json.error) break;
      }
      if (attempt > 8) throw new Error(`Wikipedia API: HTTP ${res.status}`);
      const wait = Number(res.headers.get('retry-after')) || 5 * (attempt + 1);
      await sleep(wait * 1000);
    }
    const resolve = {};
    for (const n of json.query.normalized ?? []) resolve[n.from] = n.to;
    const redirects = Object.fromEntries((json.query.redirects ?? []).map((r) => [r.from, r.to]));
    const pages = Object.fromEntries(json.query.pages.map((p) => [p.title, p]));
    for (const t of batch) {
      let final = resolve[t] ?? t;
      final = redirects[final] ?? final;
      const p = pages[final];
      const text = p?.revisions?.[0]?.slots?.main?.content ?? null;
      const page = { title: final, text, missing: !text };
      out[t] = page;
      writeFileSync(cacheFile(t), JSON.stringify(page));
    }
    process.stdout.write(`  fetched ${Math.min(i + 50, todo.length)}/${todo.length}\r`);
    await sleep(1000);
  }
  if (todo.length) process.stdout.write('\n');
  return out;
}

/** Articles with a basketball biography infobox that link to `title` (players of that team-season). */
async function playersLinkingTo(title) {
  const file = join(CACHE, `backlinks_${title.replace(/[^\p{L}\p{N}]+/gu, '_')}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  if (OFFLINE) return [];
  const found = [];
  let cont = {};
  for (;;) {
    const params = new URLSearchParams({
      action: 'query', generator: 'backlinks', gbltitle: title, gblnamespace: '0', gbllimit: '500', gblredirect: '1',
      prop: 'templates', tltemplates: 'Template:Infobox basketball biography', tllimit: '500',
      format: 'json', formatversion: '2', ...cont,
    });
    let json;
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`${API}?${params}`, { headers: { 'User-Agent': USER_AGENT } });
      if (res.ok) { json = await res.json(); if (!json.error) break; }
      if (attempt > 8) throw new Error(`Wikipedia API: HTTP ${res.status}`);
      await sleep((Number(res.headers.get('retry-after')) || 5 * (attempt + 1)) * 1000);
    }
    for (const pg of json.query?.pages ?? []) if (pg.templates?.length) found.push(pg.title);
    if (!json.continue) break;
    cont = json.continue;
  }
  const unique = [...new Set(found)];
  writeFileSync(file, JSON.stringify(unique));
  await sleep(300);
  return unique;
}

// ---------------------------------------------------------------- Wikitext helpers

/** Splits on `sep` only outside [[...]] and {{...}}. */
function splitTop(s, sep) {
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    if (two === '[[' || two === '{{') { depth++; i++; continue; }
    if ((two === ']]' || two === '}}') && depth > 0) { depth--; i++; continue; }
    if (depth === 0 && s.startsWith(sep, i)) { parts.push(s.slice(start, i)); start = i + sep.length; i += sep.length - 1; }
  }
  parts.push(s.slice(start));
  return parts;
}

/** Drops a leading `style="…" |` attribute block from a table cell. */
function cellContent(cell) {
  const parts = splitTop(cell, '|');
  const isAttrs = (a) => /^\s*$/.test(a) || /^\s*(style|align|class|bgcolor|scope|data-sort-value|colspan|rowspan|width)\s*=/i.test(a);
  if (parts.length > 1 && isAttrs(parts[0])) return parts.slice(1).join('|').trim();
  return cell.trim();
}

/** Parses the first wikitable in `text` into rows of cells (header row first). */
function parseTable(text) {
  // {{NBA roster statistics start}} opens a table whose header row comes from the template.
  const tpl = text.search(/\{\{\s*NBA roster statistics start/i);
  const plainStart = text.indexOf('{|');
  if (tpl >= 0 && (plainStart < 0 || tpl < plainStart)) {
    const rows = parseTable(`{|\n${text.slice(text.indexOf('}}', tpl) + 2)}`) ?? [];
    const header = ['Player', 'GP', 'GS', 'MPG', 'FG%', '3P%', 'FT%', 'RPG', 'APG', 'SPG', 'BPG', 'PPG'].map((v) => ({ h: true, v }));
    return [header, ...rows];
  }
  const start = plainStart;
  if (start < 0) return null;
  const ends = [text.indexOf('\n|}', start), text.slice(start).search(/\{\{\s*(NBA roster statistics end|end)\s*\}\}/i)]
    .map((e, i) => (e < 0 ? Infinity : i === 1 ? start + e : e));
  const end = Math.min(text.length, ...ends);
  const body = text.slice(start, end);
  const rows = [];
  for (const chunk of body.split(/\n\|-[^\n]*/).slice(0)) {
    const cells = [];
    for (const line of chunk.split('\n')) {
      if (line.startsWith('{|') || line.startsWith('|+')) continue;
      if (line.startsWith('!')) cells.push(...splitTop(line.slice(1), '!!').flatMap((c) => splitTop(c, '||')).map((c) => ({ h: true, v: cellContent(c) })));
      else if (line.startsWith('|')) cells.push(...splitTop(line.slice(1), '||').map((c) => ({ h: false, v: cellContent(c) })));
      else if (cells.length && line.trim()) cells[cells.length - 1].v += ' ' + line.trim();
    }
    if (cells.length) rows.push(cells);
  }
  return rows;
}

/** Plain text of a cell: links → their label, templates handled for the common cases. */
function plain(s) {
  return s
    .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/<sup>[\s\S]*?<\/sup>|<[^>]+>/g, '')
    .replace(/\{\{\s*[Aa]bbr\s*\|\s*([^|}]+?)\s*\|[^}]*\}\}/g, '$1')
    .replace(/\{\{\s*sort\s*\|[^|}]*\|([^}]*)\}\}/gi, '$1')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/'''?|[†‡*^#~+]/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

/** Player name and article title from a stats-table cell. */
function playerCell(s) {
  s = s.replace(/<sup>[\s\S]*?<\/sup>|<ref[\s\S]*?(\/>|<\/ref>)/g, '');
  const sortname = s.match(/\{\{\s*sortname\s*\|([^}]*)\}\}/i);
  if (sortname) {
    const args = sortname[1].split('|').map((a) => a.trim());
    const pos = args.filter((a) => !a.includes('='));
    const named = Object.fromEntries(args.filter((a) => a.includes('=')).map((a) => a.split('=').map((x) => x.trim())));
    const name = `${pos[0]} ${pos[1]}`.trim();
    let title = pos[2] || name;
    if (named.dab) title = `${name} (${named.dab})`;
    return { name, title };
  }
  const link = s.match(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/);
  if (link) return { name: link[2] ? plain(link[2]) : link[1].replace(/\s*\(.*\)$/, ''), title: link[1].trim() };
  const name = plain(s);
  return name ? { name, title: name } : null;
}

const num = (s) => {
  const v = parseFloat(plain(String(s)).replace(/,/g, ''));
  return Number.isFinite(v) ? v : null;
};

function headerKey(h) {
  const t = plain(h).toUpperCase().replace(/[^A-Z%]/g, '');
  if (t === 'PLAYER' || t === 'NAME') return 'player';
  if (t === 'GP' || t === 'G' || t === 'GAMESPLAYED') return 'gp';
  if (t === 'GS' || t === 'GAMESSTARTED' || t === 'GAMESSTARTER') return 'gs';
  if (t === 'MPG' || t === 'MINUTESPERGAME') return 'mpg';
  if (t === 'MP' || t === 'MIN' || t === 'MINUTES') return 'min';
  if (t === 'POS' || t === 'POSITION') return 'pos';
  return null;
}

function section(text, headingRe) {
  const m = text.match(headingRe);
  if (!m) return null;
  const rest = text.slice(m.index + m[0].length);
  const level = m[0].trim().match(/^=+/)?.[0].length ?? 6;
  const next = rest.search(new RegExp(`\\n={1,${level}}[^=]`));
  return next < 0 ? rest : rest.slice(0, next);
}

// ---------------------------------------------------------------- Team-season article

function parseTeamSeason(text) {
  const field = (k) => text.match(new RegExp(`\\|\\s*${k}\\s*=\\s*([^\\n|]*)`))?.[1]?.trim();
  const w = num(field('wins') ?? '');
  const l = num(field('losses') ?? '');
  const po = text.match(/\|\s*playoffs\s*=\s*([^\n]*)/)?.[1] ?? '';
  const playoffs = po ? !/did not qualify|^\s*$/i.test(plain(po)) : null;

  let stats = null;
  const sec = section(text, /\n==\s*(?:Player |Season )?stat[^=\n]*==/i);
  if (sec) {
    const reg = section(sec, /\n===+\s*Regular season[^=\n]*===+/i) ?? sec;
    const rows = parseTable(reg);
    if (rows?.length) {
      const header = rows[0].filter((c) => c.h).length ? rows[0] : null;
      const keys = header?.map((c) => headerKey(c.v)) ?? [];
      if (keys.includes('player') && keys.includes('gs') && keys.includes('gp')) {
        stats = [];
        for (const row of rows.slice(1)) {
          const get = (k) => row[keys.indexOf(k)]?.v;
          const who = get('player') && playerCell(get('player'));
          const gp = num(get('gp') ?? '');
          if (!who || !gp) continue;
          const gs = num(get('gs') ?? '') ?? 0;
          let mpg = num(get('mpg') ?? '');
          const min = num(get('min') ?? '');
          if (mpg == null && min != null) mpg = min > 60 ? min / gp : min;
          stats.push({ ...who, pos: get('pos') ? plain(get('pos')) : null, g: gp, gs, mpg: mpg ?? 0 });
        }
        if (stats.length < 5) stats = null;
      }
    }
  }
  // Players named in the roster and stats sections, for team-seasons without a usable stats table.
  const scope = [section(text, /\n==\s*(?:Roster|Final roster|Current roster)[^=\n]*==/i), sec].filter(Boolean).join('\n') || text;
  const links = [...scope.matchAll(/\[\[([^|\]#]+)(?:\|[^\]]*)?\]\]/g)].map((m) => m[1].trim());
  const sortnames = [...scope.matchAll(/\{\{\s*sortname\s*\|[^}]*\}\}/gi)].map((m) => playerCell(m[0])?.title).filter(Boolean);
  const named = [...scope.matchAll(/\|\s*(?:first|name)\s*=\s*([^|}\n]+)\|\s*last\s*=\s*([^|}\n]+)/gi)].map((m) => `${m[1].trim()} ${m[2].trim()}`);
  // Plain-text roster tables: a cell that looks like "First Last".
  const plainNames = [...scope.matchAll(/^\|\s*([A-Z][\w.'-]+(?: [A-Z][\w.'-]+){1,2})\s*$/gm)].map((m) => m[1]);
  return { w, l, playoffs, stats, numbers: rosterNumbers(text), candidates: [...new Set([...links, ...sortnames, ...named, ...plainNames])] };
}

/** Jersey numbers from the roster: {{Basketball roster player|num=23|first=…|last=…}} or a plain roster table. */
function rosterNumbers(text) {
  const out = [];
  const isNum = (n) => /^\d{1,2}$/.test(n);
  for (const m of text.matchAll(/\{\{\s*(?:Basketball|NBA)[ _]roster[ _]player\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}/gi)) {
    const named = {};
    for (const a of splitTop(m[1], '|')) {
      const i = a.indexOf('=');
      if (i > 0) named[a.slice(0, i).trim().toLowerCase()] = a.slice(i + 1).trim();
    }
    const n = plain(named.num ?? named.number ?? named.no ?? '');
    const name = `${plain(named.first ?? '')} ${plain(named.last ?? '')}`.trim();
    if (!isNum(n) || !name) continue;
    const title = named.link ? plain(named.link) : named.dab ? `${name} (${plain(named.dab)})` : name;
    out.push({ name, title, num: n });
  }
  if (out.length) return out;
  const sec = section(text, /\n=+\s*(?:Final |Current |Team )?roster\b[^=\n]*=+/i);
  for (const row of (sec && parseTable(sec)) ?? []) {
    const n = row.map((c) => plain(c.v)).find(isNum);
    const who = row.map((c) => c.v).find((v) => /\[\[|\{\{\s*sortname/i.test(v));
    const p = n && who && playerCell(who);
    if (p) out.push({ ...p, num: n });
  }
  return out;
}

// ---------------------------------------------------------------- Player article

const POSITIONS = [
  [/point guard/i, 'PG'], [/shooting guard/i, 'SG'], [/small forward/i, 'SF'], [/power forward/i, 'PF'],
  [/center|centre/i, 'C'], [/guard/i, 'SG'], [/forward/i, 'SF'],
];
/** The first position named in the infobox ("Small forward / power forward" → SF). */
function posFrom(s) {
  if (!s) return null;
  let best = null;
  for (const [re, pos] of POSITIONS) {
    const i = s.search(re);
    if (i >= 0 && (!best || i < best.i)) best = { i, pos };
  }
  return best?.pos ?? null;
}
const SHORT_POS = { PG: 'PG', SG: 'SG', SF: 'SF', PF: 'PF', C: 'C', G: 'SG', F: 'SF', 'G-F': 'SG', 'F-G': 'SF', 'F-C': 'PF', 'C-F': 'C', 'F/C': 'PF', 'G/F': 'SG' };

function parsePlayer(text) {
  if (!text) return null;
  // career_position is the playing position; position can be a later job ("Consultant").
  const infoPos = text.match(/\|\s*career_position\s*=\s*([^\n]*)/)?.[1] ?? text.match(/\|\s*position\s*=\s*([^\n]*)/)?.[1];
  const isNbaPlayer = /\{\{\s*Infobox basketball biography/i.test(text);
  const rows = [];
  const reg = section(text, /\n===+\s*Regular season[^=\n]*===+/i) ?? section(text, /'''Regular season'''/i);
  const table = reg && reg.slice(reg.search(/\{\{\s*NBA player statistics start|\{\|/i));
  if (table) {
    for (const chunk of table.split(/\n\|-[^\n]*/)) {
      const cells = [];
      for (const line of chunk.split('\n')) if (line.startsWith('|') && !line.startsWith('|}')) cells.push(...splitTop(line.slice(1), '||').map(cellContent));
      // The team cell links to the team-season article; the year cell may link to the league season.
      const teamLink = (c) => c.match(/\[\[(\d{4}[-–]\d{2,4} (?!NBA |ABA )[^|\]]+ season)(?:\|[^\]]*)?\]\]/)?.[1];
      const i = cells.findIndex(teamLink);
      if (i < 0 || cells.length < i + 4) continue;
      rows.push({ team: seasonKey(teamLink(cells[i])), g: num(cells[i + 1]), gs: num(cells[i + 2]) ?? 0, mpg: num(cells[i + 3]) ?? 0 });
    }
  }
  // The infobox number only helps when the player wore a single one.
  const infoNum = plain(text.match(/\|\s*number\s*=\s*([^\n]*)/)?.[1] ?? '');
  return { pos: posFrom(infoPos), isNbaPlayer, rows, number: /^\d{1,2}$/.test(infoNum) ? infoNum : null };
}

// ---------------------------------------------------------------- Build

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

const wanted = new Set();
const fallback = plan.filter((p) => p.info && !p.info.stats);
console.log(`Team-seasons without a GS table: ${fallback.length} (looking up the players that link to them)`);
for (const p of fallback) {
  p.info.candidates = [...new Set([...p.info.candidates, ...(await playersLinkingTo(p.title))])];
}
for (const p of plan) {
  if (!p.info) continue;
  if (p.info.stats) p.info.stats.forEach((s) => wanted.add(s.title));
  else p.info.candidates.forEach((t) => wanted.add(t));
}
console.log(`Player articles: ${wanted.size}`);
const playerPages = await fetchPages([...wanted]);
const players = {};
for (const [t, page] of Object.entries(playerPages)) players[t] = parsePlayer(page.text);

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
    list = [];
    const seen = new Set();
    for (const t of p.info.candidates) {
      const pl = players[t];
      if (!pl?.isNbaPlayer || seen.has(playerPages[t].title)) continue;
      seen.add(playerPages[t].title);
      for (const r of pl.rows.filter((r) => r.team === seasonKey(p.title) && r.g)) {
        list.push({ name: appName(playerPages[t].title, playerPages[t].title, p.id), pos: pl.pos ?? 'SF', g: r.g, gs: r.gs, mp: r.g * r.mpg });
      }
    }
    if (list.length >= 5) report.careers++;
    else { list = null; report.missing++; console.log(`  no player data: ${p.title}`); }
  } else report.missing++;

  const season = ((out[p.era] ??= {})[seasonId(p.y)] ??= {});
  if (!list) continue;
  const POS_ORDER = { PG: 0, SG: 1, SF: 2, PF: 3, C: 4 };
  const starters = [...list].sort((a, b) => b.gs - a.gs || b.mp - a.mp).slice(0, 5);
  const rest = list.filter((x) => !starters.includes(x)).sort((a, b) => b.mp - a.mp).slice(0, ROTATION_SIZE - 5);
  starters.sort((a, b) => POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.gs - a.gs);
  season[p.id] = {
    w: p.info.w, l: p.info.l, playoffs: p.info.playoffs,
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
// DEBUG (temporary): how rosters and infobox numbers look in the articles.
for (const t of ['1991–92 Chicago Bulls season', '1983–84 Los Angeles Lakers season', '2010–11 Miami Heat season', '1995–96 Orlando Magic season']) {
  const text = teamPages[t]?.text ?? '';
  const i = text.search(/roster/i);
  console.log(`DEBUG ${t}: roster@${i}\n${text.slice(Math.max(0, i - 200), i + 1800)}\n-----`);
  const j = text.search(/\|\s*num\s*=|\{\{\s*[^|}]*roster/i);
  console.log(`DEBUG2 ${t}: @${j}\n${j >= 0 ? text.slice(j, j + 600) : ''}\n-----`);
}
for (const t of ['Michael Jordan', 'Scottie Pippen', 'Horace Grant', 'B. J. Armstrong']) {
  const text = playerPages[t]?.text ?? '';
  console.log(`DEBUG ${t}: ${(text.match(/\|\s*number\s*=[^\n]*/) ?? [''])[0]} | ${(text.match(/\|\s*(?:team|years)1\s*=[^\n]*/g) ?? []).join(' ')}`);
}
const jerseys = {};
const jerseyReport = {};
for (const p of plan) {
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
