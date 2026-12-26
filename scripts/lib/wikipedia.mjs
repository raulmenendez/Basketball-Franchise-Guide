/**
 * Reading basketball data from English Wikipedia (text under CC BY-SA 4.0,
 * https://creativecommons.org/licenses/by-sa/4.0/): cached downloads, team-season articles and the
 * career tables of player articles. Used by the build-*.mjs scripts.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CACHE = join(ROOT, 'scripts', '.cache', 'wikitext');
const USER_AGENT = 'open-data-build-script/2.0';
const OFFLINE = process.argv.includes('--offline');

/** App team id → Wikipedia franchise name for a season, or null if the team did not play then. */
export function franchise(id, y, era) {
  const always = {
    ATL: 'Atlanta Hawks', BOS: 'Boston Celtics', CHI: 'Chicago Bulls', CLE: 'Cleveland Cavaliers',
    DAL: 'Dallas Mavericks', DEN: 'Denver Nuggets', DET: 'Detroit Pistons', GSW: 'Golden State Warriors',
    HOU: 'Houston Rockets', IND: 'Indiana Pacers', LAL: 'Los Angeles Lakers', MIL: 'Milwaukee Bucks',
    NYK: 'New York Knicks', PHI: 'Philadelphia 76ers', PHX: 'Phoenix Suns',
    POR: 'Portland Trail Blazers', SAS: 'San Antonio Spurs', UTA: 'Utah Jazz',
  };
  if (always[id]) return always[id];
  switch (id) {
    case 'BKN': return era === 'steph' ? 'Brooklyn Nets' : null;
    case 'NOP': return era === 'steph' ? 'New Orleans Pelicans' : null;
    case 'NJN': return era === 'steph' ? null : y >= 2012 ? 'Brooklyn Nets' : 'New Jersey Nets';
    case 'LAC': return y <= 1983 ? 'San Diego Clippers' : 'Los Angeles Clippers';
    case 'SAC': return y <= 1984 ? 'Kansas City Kings' : 'Sacramento Kings';
    case 'WAS': return y <= 1996 ? 'Washington Bullets' : 'Washington Wizards';
    // The Kobe era keeps Oklahoma City under the Seattle team id; the LeBron era uses OKC.
    case 'SEA': return era === 'lebron' || era === 'steph' ? null : y <= 2007 ? 'Seattle SuperSonics' : 'Oklahoma City Thunder';
    case 'OKC': return era === 'lebron' || era === 'steph' ? 'Oklahoma City Thunder' : null;
    case 'MIA': return y >= 1988 ? 'Miami Heat' : null;
    case 'CHA': return y >= 1988 && y <= 2001 ? 'Charlotte Hornets' : y >= 2014 ? 'Charlotte Hornets' : y >= 2004 ? 'Charlotte Bobcats' : null;
    case 'MIN': return y >= 1989 ? 'Minnesota Timberwolves' : null;
    case 'ORL': return y >= 1989 ? 'Orlando Magic' : null;
    case 'TOR': return y >= 1995 ? 'Toronto Raptors' : null;
    // The Jordan era keeps the 2001-02 Memphis Grizzlies under the Vancouver team id.
    case 'VAN': return era === 'jordan' && y >= 1995 ? (y <= 2000 ? 'Vancouver Grizzlies' : 'Memphis Grizzlies') : null;
    case 'MEM': return (era === 'kobe' || era === 'lebron' || era === 'steph') && y >= 2001 ? 'Memphis Grizzlies' : null;
    case 'NOH': return era === 'steph' ? null : y >= 2013 ? 'New Orleans Pelicans' : y >= 2002 ? (y === 2005 || y === 2006 ? 'New Orleans/Oklahoma City Hornets' : 'New Orleans Hornets') : null;
    default: return null;
  }
}
export const TEAM_IDS = ['ATL', 'BKN', 'BOS', 'CHA', 'CHI', 'CLE', 'DAL', 'DEN', 'DET', 'GSW', 'HOU', 'IND', 'LAC', 'LAL', 'MEM', 'MIA',
  'MIL', 'MIN', 'NJN', 'NOH', 'NOP', 'NYK', 'OKC', 'ORL', 'PHI', 'PHX', 'POR', 'SAC', 'SAS', 'SEA', 'TOR', 'UTA', 'VAN', 'WAS'];

/** Compares team-season titles across spellings: "1977-78 …", "1977–78 …", "1999–2000 …". */
export const seasonKey = (title) => title.trim().replace(/^(\d{4})[-–](\d{2}|\d{4})/, (_, y) => `${y}`).replace(/_/g, ' ').toLowerCase();
export const seasonId = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
// Wikipedia writes the turn of the century in full: "1999–2000 Atlanta Hawks season".
export const seasonTitle = (y, name) => `${y}–${y === 1999 ? 2000 : String((y + 1) % 100).padStart(2, '0')} ${name} season`;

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
  'Flip Murray': 'Ronald Murray', 'Jakob Pöltl': 'Jakob Poeltl', 'Kenyon Martin Jr.': 'KJ Martin', 'Sviatoslav Mykhailiuk': 'Svi Mykhailiuk', 'Saša Vujačić': 'Sasha Vujačić', 'Victor Khryapa': 'Viktor Khryapa',
  'Nene Hilario': 'Nenê', 'Enes Kanter Freedom': 'Enes Kanter', 'Oleksiy "Alex" Len': 'Alex Len', 'Maurice Williams': 'Mo Williams', 'Predrag Stojaković': 'Peja Stojaković', 'Bill Walker': 'Henry Walker',
};
/**
 * Career-table rows that Wikipedia links to the wrong team-season (player article title → wrong → right,
 * both as seasonKey). Kelvin Ransey's 1985–86 row points to the Lakers; he played that season in New Jersey.
 */
export const CAREER_TEAM_FIXES = {
  'Kelvin Ransey': { '1985 los angeles lakers season': '1985 new jersey nets season' },
};
export function appName(name, title, teamId) {
  const plainName = name.replace(/\s*\([^)]*\)$/, '');
  // Two John Williamses: "Hot Rod" played for Cleveland, Phoenix and Dallas.
  if (plainName === 'John Williams' && ['CLE', 'PHX', 'DAL'].includes(teamId)) return 'Hot Rod Williams';
  // The son, listed in some Houston tables under his father's name.
  if (plainName === 'Kenyon Martin' && teamId === 'HOU') return 'KJ Martin';
  return NAME_FIXES[title] ?? NAME_FIXES[name] ?? NAME_FIXES[plainName] ?? plainName;
}

// ---------------------------------------------------------------- Wikipedia access (cached)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cacheFile = (title) => join(CACHE, `${title.replace(/[^\p{L}\p{N}]+/gu, '_')}.json`);

/** One article as wikitext, following redirects; text = null when it does not exist. */
async function fetchPage(title) {
  const file = cacheFile(title);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  if (OFFLINE) return { title, text: null, missing: true };
  let final = title;
  let text = null;
  for (let hop = 0; hop < 4; hop++) {
    let res;
    for (let attempt = 0; ; attempt++) {
      const url = `https://en.wikipedia.org/w/index.php?action=raw&title=${encodeURIComponent(final.replace(/ /g, '_'))}`;
      res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } }).catch(() => ({ status: 0 }));
      if (res.status === 200 || res.status === 404) break;
      if (attempt > 8) throw new Error(`Wikipedia: HTTP ${res.status} (${final})`);
      await sleep((Number(res.headers?.get('retry-after')) || 3 * (attempt + 1)) * 1000);
    }
    text = res.status === 200 ? await res.text() : null;
    const to = text?.match(/^\s*#REDIRECT\s*:?\s*\[\[([^\]|#]+)/i)?.[1];
    if (!to) break;
    final = to.replace(/_/g, ' ').trim();
  }
  const page = { title: final, text, missing: !text };
  writeFileSync(file, JSON.stringify(page));
  return page;
}

/** Returns { title → { title, text, missing } } for the requested titles, following redirects. */
export async function fetchPages(titles) {
  mkdirSync(CACHE, { recursive: true });
  const out = {};
  const queue = [...new Set(titles)];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let t = queue.shift(); t !== undefined; t = queue.shift()) out[t] = await fetchPage(t);
  }));
  return out;
}

// ---------------------------------------------------------------- Wikitext helpers

/** Splits on `sep` only outside [[...]] and {{...}}. */
export function splitTop(s, sep) {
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
export function cellContent(cell) {
  const parts = splitTop(cell, '|');
  const isAttrs = (a) => /^\s*$/.test(a) || /^\s*(style|align|class|bgcolor|scope|data-sort-value|colspan|rowspan|width)\s*=/i.test(a);
  if (parts.length > 1 && isAttrs(parts[0])) return parts.slice(1).join('|').trim();
  return cell.trim();
}

/** Parses the first wikitable in `text` into rows of cells (header row first). */
export function parseTable(text) {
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
  // Some editors indent the rows: « |align=center| 1».
  const body = text.slice(start, end).replace(/\n[ \t]+(?=[|!])/g, '\n');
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
export function plain(s) {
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
export function playerCell(s) {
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

export const num = (s) => {
  const v = parseFloat(plain(String(s)).replace(/,/g, ''));
  return Number.isFinite(v) ? v : null;
};

/** Per-game columns of the statistics tables, in the order of the career tables. */
export const LINE = ['fg', 'tp', 'ft', 'reb', 'ast', 'stl', 'blk', 'pts'];

function headerKey(h) {
  const t = plain(h).toUpperCase().replace(/[^A-Z%]/g, '');
  if (t === 'PLAYER' || t === 'NAME') return 'player';
  if (t === 'GP' || t === 'G' || t === 'GAMESPLAYED') return 'gp';
  if (t === 'GS' || t === 'GAMESSTARTED' || t === 'GAMESSTARTER') return 'gs';
  if (t === 'MPG' || t === 'MINUTESPERGAME') return 'mpg';
  if (t === 'MP' || t === 'MIN' || t === 'MINUTES') return 'min';
  if (t === 'POS' || t === 'POSITION') return 'pos';
  const perGame = { 'FG%': 'fg', '3P%': 'tp', '3FG%': 'tp', '3PT%': 'tp', 'FT%': 'ft', RPG: 'reb', APG: 'ast', SPG: 'stl', BPG: 'blk', PPG: 'pts' };
  if (perGame[t]) return perGame[t];
  return null;
}

export function section(text, headingRe) {
  const m = text.match(headingRe);
  if (!m) return null;
  const rest = text.slice(m.index + m[0].length);
  const level = m[0].trim().match(/^=+/)?.[0].length ?? 6;
  const next = rest.search(new RegExp(`\\n={1,${level}}[^=]`));
  return next < 0 ? rest : rest.slice(0, next);
}

// ---------------------------------------------------------------- Team-season article

export function parseTeamSeason(text) {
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
          stats.push({ ...who, pos: get('pos') ? plain(get('pos')) : null, g: gp, gs, mpg: mpg ?? 0, line: LINE.map((k) => num(get(k) ?? '')) });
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

/** Jersey numbers from the roster: {{player2 | num = 23 | first = … | last = …}} or a plain roster table. */
function rosterNumbers(text) {
  const out = [];
  const isNum = (n) => /^\d{1,2}$/.test(n);
  for (const m of text.matchAll(/\{\{\s*(?:player2|(?:Basketball|NBA)[ _]roster[ _]player)\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}/gi)) {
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
export const SHORT_POS = { PG: 'PG', SG: 'SG', SF: 'SF', PF: 'PF', C: 'C', G: 'SG', F: 'SF', 'G-F': 'SG', 'F-G': 'SF', 'F-C': 'PF', 'C-F': 'C', 'F/C': 'PF', 'G/F': 'SG' };

/** The regular-season table under headings such as «NBA» or «NBA regular season» (not playoffs nor college). */
function nbaTable(text) {
  for (const m of text.matchAll(/\{\{\s*NBA player statistics start/gi)) {
    const heading = [...text.slice(0, m.index).matchAll(/\n(=+[^=\n]+=+|'''[^'\n]+''')\s*(?=\n)/g)].at(-1)?.[1] ?? '';
    const body = text.slice(m.index, m.index + 1200);
    if (!/playoff|play-in|college|cup|summer/i.test(heading) && /nba ?y(ear)?\s*\||\[\[\d{4}[-–]\d{2}/i.test(body)) return text.slice(m.index);
  }
  return null;
}

/** Teams of the infobox with the year each stay starts, in order: [{ y, team }] */
function infoboxTeams(text) {
  const out = [];
  for (let i = 1; i <= 25; i++) {
    const field = (k) => text.match(new RegExp(`\\|\\s*${k}${i}\\s*=\\s*([^\\n]*)`))?.[1] ?? '';
    const y = Number(field('years').match(/\d{4}/)?.[0]);
    const team = field('team').match(/\[\[([^|\]]+)/)?.[1]?.trim();
    if (y && team) out.push({ y, team });
  }
  return out;
}

/** Honors listed in the infobox: how many times, and in which seasons (by the year they start). */
function parseHonors(text) {
  const high = text.match(/\|\s*highlights\s*=([\s\S]*?)(?=\n\s*\|\s*[a-z_0-9]+\s*=|\n\}\})/i)?.[1] ?? '';
  const out = { allStar: 0, allNba: 0, hof: /\|[ \t]*hof_player[ \t]*=[ \t]*[^\s|]/i.test(text), nba1: [], nba2: [], nba3: [], def1: [], def2: [], mvp: [], dpoy: [] };
  for (const line of high.split('\n')) {
    const label = plain(line.replace(/\{\{[^}]*\}\}/g, ''));
    const times = Number(label.match(/(\d+)\s*[×x]/)?.[1] ?? 1);
    if (/NBA All-Star(?! Game| Weekend)/i.test(label) && !/MVP|Contest|Challenge/i.test(label)) { out.allStar += times; continue; }
    const key = /All-NBA First/i.test(label) ? 'nba1' : /All-NBA Second/i.test(label) ? 'nba2' : /All-NBA Third/i.test(label) ? 'nba3'
      : /NBA All-Defensive First/i.test(label) ? 'def1' : /NBA All-Defensive Second/i.test(label) ? 'def2'
      : /NBA Defensive Player of the Year/i.test(label) ? 'dpoy' : /NBA Most Valuable Player/i.test(label) && !/Finals|All-Star|conference/i.test(label) ? 'mvp' : null;
    if (!key) continue;
    if (key.startsWith('nba')) out.allNba += times;
    const years = [...line.matchAll(/\{\{\s*nba ?y(?:ear)?\s*\|\s*(\d{4})\s*(?:\|\s*(\w+)\s*)?\}\}(\s*[–-])?/gi)];
    years.forEach((m, i) => {
      out[key].push(Number(m[1]));
      if (m[3] && years[i + 1]) for (let y = Number(m[1]) + 1; y < Number(years[i + 1][1]); y++) out[key].push(y);
    });
  }
  return out;
}

export function parsePlayer(text) {
  if (!text) return null;
  // career_position is the playing position; position can be a later job ("Consultant").
  const infoPos = text.match(/\|\s*career_position\s*=\s*([^\n]*)/)?.[1] ?? text.match(/\|\s*position\s*=\s*([^\n]*)/)?.[1];
  const isNbaPlayer = /\{\{\s*Infobox basketball biography/i.test(text);
  const rows = [];
  const reg = section(text, /\n===+\s*Regular season[^=\n]*===+/i) ?? section(text, /'''Regular season'''/i);
  const table = (reg && reg.slice(reg.search(/\{\{\s*NBA player statistics start|\{\|/i))) || nbaTable(text);
  if (table) {
    for (const chunk of table.split(/\n\|-[^\n]*/)) {
      const cells = [];
      for (const line of chunk.split('\n')) if (/^[|!]/.test(line) && !line.startsWith('|}')) cells.push(...splitTop(line.slice(1), '||').map(cellContent));
      // The team cell links to the team-season article; the year cell may link to the league season.
      const teamLink = (c) => c.match(/\[\[(\d{4}[-–]\d{2,4} (?!NBA |ABA )[^|\]]+ season)(?:\|[^\]]*)?\]\]/)?.[1];
      const i = cells.findIndex(teamLink);
      if (i < 0 || cells.length < i + 4) continue;
      rows.push({ team: seasonKey(teamLink(cells[i])), g: num(cells[i + 1]), gs: num(cells[i + 2]) ?? 0, mpg: num(cells[i + 3]) ?? 0, line: LINE.map((_, j) => num(cells[i + 4 + j] ?? '')) });
    }
  }
  // Season lines by the year cell, so rows without a link to a team-season article count too.
  const seasons = [];
  const whole = nbaTable(text) || table;
  const cut = whole ? whole.slice(2).search(/\{\{\s*(?:s-end|end|NBA player statistics end)\s*\}\}|\n\|\}|\n==/i) : -1;
  const main = whole && cut >= 0 ? whole.slice(0, cut + 2) : whole;
  if (main) {
    for (const chunk of main.split(/\n\|-[^\n]*/)) {
      const cells = [];
      for (const line of chunk.split('\n')) if (/^[|!]/.test(line) && !line.startsWith('|}')) cells.push(...splitTop(line.slice(1), '||').map(cellContent));
      const yearOf = (c) => Number(c.match(/\{\{\s*nba ?y(?:ear)?\s*\|\s*(\d{4})/i)?.[1] ?? c.match(/(\d{4})[-–]\d{2}/)?.[1]);
      // Second team of a season: the year cell spans both rows, so the row starts with the team.
      const isTeam = (c) => /\[\[\d{4}[-–]\d{2,4} (?!NBA )[^|\]]+ season/.test(c ?? '');
      const i = isTeam(cells[0]) ? -1 : cells.findIndex(yearOf);
      if ((i < 0 && !isTeam(cells[0])) || i > 1 || cells.length < i + 8 || !num(cells[i + 2])) continue;
      seasons.push({
        y: yearOf(cells[Math.max(i, 0)]), team: plain(cells[i + 1]), link: cells[i + 1].match(/\[\[\d{4}[-–]\d{2,4} ([^|\]]+?) season/)?.[1] ?? null, g: num(cells[i + 2]), gs: num(cells[i + 3]) ?? 0, mpg: num(cells[i + 4]) ?? 0,
        line: LINE.map((_, j) => num(cells[i + 5 + j] ?? '')),
      });
    }
  }
  // The infobox number only helps when the player wore a single one.
  const infoNum = plain(text.match(/\|\s*number\s*=\s*([^\n]*)/)?.[1] ?? '');
  return { pos: posFrom(infoPos), isNbaPlayer, rows, seasons, honors: parseHonors(text), teams: infoboxTeams(text), number: /^\d{1,2}$/.test(infoNum) ? infoNum : null };
}

/**
 * Articles of the players in `titles`. A name that leads to a disambiguation page ("Bobby Jones")
 * brings every basketball player listed there: the career tables tell which one it was.
 */
export async function fetchPlayerPages(titles) {
  const pages = await fetchPages(titles);
  const more = Object.values(pages)
    .filter((p) => p.text && /\{\{\s*(?:[^{}|]*disambig[^{}]*|hndis|human name[^{}]*)\}?\}|may (?:also )?refer to/i.test(p.text.slice(0, 20000)) && !/Infobox basketball/i.test(p.text))
    .flatMap((p) => [...p.text.matchAll(/\[\[([^|\]#]*basketball[^|\]#]*)/gi)].map((m) => m[1].trim()).concat(p.text.split('\n').filter((l) => /^\*.*basketball/i.test(l)).map((l) => l.match(/\[\[([^|\]#]+)/)?.[1]?.trim()).filter(Boolean)));
  return { ...pages, ...(await fetchPages(more)) };
}
