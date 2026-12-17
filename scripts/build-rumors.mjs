#!/usr/bin/env node
/**
 * Rumors for the Modern Era (the NBA season being played): reads the public RSS feeds of
 * Hoops Rumors and RealGM's Wiretap and writes a small list of headlines, each with the teams
 * and players of the app it talks about and its kind (trade, signing, injury, other).
 *
 * Only the headline, link, date and source are kept: the article text stays on the source's
 * site (the app links to it). Each run merges with the previous list, so headlines that left
 * the feeds stay for RUMOR_DAYS days.
 *
 * Runs every hour in GitHub Actions (.github/workflows/rumors.yml), which publishes the result
 * on the `data-rumors` branch; the app reads it from raw.githubusercontent.com.
 *
 *   node scripts/build-rumors.mjs [--previous <url|file>] [--out <file>] [--sample <rss-file>]
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RUMOR_DAYS = 14;
const MAX_ITEMS = 250;

export const FEEDS = [
  { source: 'Hoops Rumors', url: 'https://www.hoopsrumors.com/feed' },
  { source: 'RealGM', url: 'https://basketball.realgm.com/rss/wiretap/0/0.xml' },
];

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

// ── Teams ────────────────────────────────────────────────────────────────────────────────────
/** Words that name a team in a headline (case-sensitive: «Heat», «Magic», «Jazz» are common words). */
const TEAM_WORDS = {
  ATL: ['Hawks', 'Atlanta'], BOS: ['Celtics', 'Boston'], BKN: ['Nets', 'Brooklyn'], CHA: ['Hornets', 'Charlotte'],
  CHI: ['Bulls', 'Chicago'], CLE: ['Cavaliers', 'Cavs', 'Cleveland'], DAL: ['Mavericks', 'Mavs', 'Dallas'],
  DEN: ['Nuggets', 'Denver'], DET: ['Pistons', 'Detroit'], GSW: ['Warriors', 'Golden State'],
  HOU: ['Rockets', 'Houston'], IND: ['Pacers', 'Indiana'], LAC: ['Clippers', 'Clips'], LAL: ['Lakers'],
  MEM: ['Grizzlies', 'Memphis'], MIA: ['Heat', 'Miami'], MIL: ['Bucks', 'Milwaukee'],
  MIN: ['Timberwolves', 'Wolves', 'Minnesota'], NOP: ['Pelicans', 'New Orleans'], NYK: ['Knicks', 'New York'],
  OKC: ['Thunder', 'Oklahoma City'], ORL: ['Magic', 'Orlando'], PHI: ['76ers', 'Sixers', 'Philadelphia'],
  PHX: ['Suns', 'Phoenix'], POR: ['Trail Blazers', 'Blazers', 'Portland'], SAC: ['Kings', 'Sacramento'],
  SAS: ['Spurs', 'San Antonio'], TOR: ['Raptors', 'Toronto'], UTA: ['Jazz', 'Utah'],
  WAS: ['Wizards', 'Washington'],
};
const TEAM_RES = Object.entries(TEAM_WORDS).map(([id, words]) => [
  id,
  new RegExp(`(?<![A-Za-z])(?:${words.map((w) => w.replace(/ /g, '\\s+')).join('|')})(?![A-Za-z])`),
]);

export function teamsIn(text) {
  const found = [];
  for (const [id, re] of TEAM_RES) {
    const m = re.exec(text);
    if (m) found.push([m.index, id]);
  }
  return found.sort((a, b) => a[0] - b[0]).map(([, id]) => id);
}

// ── Players (the app's 2026–27 players, with the team they started the season with) ──────────
export const normalizeName = (name) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '')
    .replace(/[^a-z0-9]/g, '');
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SUFFIX = /\s+(Jr\.?|Sr\.?|II|III|IV)$/;

export async function loadPlayers() {
  const data = JSON.parse(await readFile(resolve(ROOT, 'src/data/modern/openingNight.json'), 'utf8'));
  const players = new Map(); // normalized name → { name, team }
  for (const [team, roster] of Object.entries(data.teams)) {
    for (const [name] of roster) players.set(normalizeName(name), { name, team });
  }
  for (const s of data.signings ?? []) {
    const name = s.name ?? s.playerName;
    const team = s.team ?? s.to;
    if (name && !players.has(normalizeName(name))) players.set(normalizeName(name), { name, team });
  }
  return [...players.values()].map((p) => {
    const bare = plain(p.name).replace(SUFFIX, '');
    const parts = bare.split(/\s+/);
    return {
      ...p,
      full: new RegExp(`(?<![A-Za-z])${bare.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?![a-z])`, 'i'),
      last: parts[parts.length - 1],
    };
  });
}

/**
 * Players a headline is about. Full names in the headline count; so does a bare surname
 * («Siegel's Latest: Jones, Missi, Nets…») when exactly one player with that surname is
 * named in full in the article's opening.
 */
export function playersIn(title, body, players) {
  const t = plain(title);
  const b = plain(body);
  const out = [];
  const add = (p) => {
    if (!out.includes(p)) out.push(p);
  };
  for (const p of players) if (p.full.test(t)) add(p);
  const words = new Set(t.split(/[^A-Za-z'-]+/).filter((w) => /^[A-Z]/.test(w)));
  for (const w of words) {
    const named = players.filter((p) => p.last === w && p.full.test(b));
    if (named.length === 1) add(named[0]);
  }
  // Keep the headline's order.
  const pos = (p) => {
    const i = t.search(p.full);
    return i >= 0 ? i : t.indexOf(p.last);
  };
  return out.sort((a, b2) => pos(a) - pos(b2));
}

// ── Kind ─────────────────────────────────────────────────────────────────────────────────────
export function kindOf(text) {
  const s = text.toLowerCase();
  if (/\b(trade[sd]?|trading|deal for|acquire[sd]?|swap)\b/.test(s)) return 'trade';
  if (/\b(injur\w*|surgery|sprain\w*|strain\w*|torn|tear|fracture\w*|out for|sidelined|mri|soreness|inflammation|concussion|hamstring|ankle|knee|achilles|cleared for|day-to-day|ruled out|out indefinitely|rehab\w*|re-?evaluat\w*|health and safety)\b/.test(s)) return 'injury';
  if (/\b(sign\w*|free agen\w*|waive[sd]?|release[sd]?|buyout|extension|contract|two-way|10-day)\b/.test(s))
    return 'signing';
  return 'other';
}

// ── RSS ──────────────────────────────────────────────────────────────────────────────────────
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const decode = (s) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? decode(m[1]).trim() : '';
};
const stripHtml = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

export function parseFeed(xml, source, players) {
  const items = [];
  for (const m of xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)) {
    const it = m[0];
    const title = stripHtml(tag(it, 'title'));
    const link = tag(it, 'link');
    const when = new Date(tag(it, 'pubDate') || tag(it, 'dc:date'));
    if (!title || !/^https:\/\//.test(link) || Number.isNaN(when.getTime())) continue;
    const body = stripHtml(tag(it, 'content:encoded') || tag(it, 'description')).slice(0, 1500);
    const who = playersIn(title, body, players);
    const teams = teamsIn(title);
    for (const p of who) if (!teams.includes(p.team)) teams.push(p.team);
    if (!teams.length) teams.push(...teamsIn(body.slice(0, 400)).slice(0, 3));
    // Site promos and chats («Subscriber Chat», «Get your latest news…»): about no team or player.
    if (!teams.length && !who.length) continue;
    if (/subscriber chat|wiretap/i.test(title)) continue;
    const kind = kindOf(`${title} ${body.slice(0, 300)}`);
    // Only market news (trades, signings, rumors): injury reports are left out (Raúl, 17-dic).
    if (kind === 'injury') continue;
    items.push({
      id: link.replace(/^https:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, ''),
      title,
      link,
      date: when.toISOString(),
      source,
      kind,
      teams: teams.slice(0, 5),
      players: who.slice(0, 8).map((p) => p.name),
    });
  }
  return items;
}

async function readPrevious(from) {
  if (!from) return [];
  try {
    const text = /^https?:/.test(from) ? await (await fetch(from)).text() : await readFile(from, 'utf8');
    const json = JSON.parse(text);
    return Array.isArray(json.items) ? json.items : [];
  } catch {
    return [];
  }
}

async function main() {
  const players = await loadPlayers();
  const fresh = [];
  const sources = [];
  const sample = arg('--sample');
  if (sample) {
    fresh.push(...parseFeed(await readFile(sample, 'utf8'), 'Hoops Rumors', players));
  } else {
    for (const feed of FEEDS) {
      try {
        const res = await fetch(feed.url, { headers: { 'User-Agent': 'HoopsEraRumors/1.0 (+GitHub Actions)' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const items = parseFeed(await res.text(), feed.source, players);
        console.log(`${feed.source}: ${items.length} headlines`);
        fresh.push(...items);
        sources.push(feed.source);
      } catch (e) {
        console.warn(`${feed.source}: ${e.message}`);
      }
    }
  }
  const previous = await readPrevious(arg('--previous'));
  if (!fresh.length && !sample) {
    console.error('No feed answered; keeping the previous list.');
    if (!previous.length) process.exit(1);
  }

  const cutoff = Date.now() - RUMOR_DAYS * 86400e3;
  const byId = new Map();
  for (const item of [...previous, ...fresh]) if (item.kind !== 'injury') byId.set(item.id, item); // fresh wins
  const items = [...byId.values()]
    .filter((i) => Date.parse(i.date) >= cutoff)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_ITEMS);

  const out = resolve(arg('--out') ?? resolve(ROOT, 'scripts/.cache/rumors.json'));
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify({ updatedAt: new Date().toISOString(), sources, items }) + '\n');
  console.log(`${items.length} headlines (${fresh.length} read now) → ${out}`);
  for (const i of items.slice(0, 8)) console.log(`  [${i.kind}] ${i.teams.join(',')} | ${i.players.join(', ')} | ${i.title}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
