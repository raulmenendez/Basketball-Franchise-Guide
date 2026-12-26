#!/usr/bin/env node
/**
 * Builds the "Draft" view data: for every draft held at the end of a season of the eras, the top 5
 * picks plus every later pick who became an All-Star, made an All-NBA team, entered the Hall of Fame
 * or had a long career: LONG_CAREER games played or REGULAR_STARTER games started.
 *
 * Source: English Wikipedia (CC BY-SA 4.0): the «{year} NBA draft» articles and, for each pick, his
 * article (honors and career table).
 *
 *   node scripts/build-draft-stars.mjs            # downloads what is not cached yet
 *
 * Output: src/data/draftPicks.json
 *   { [draftYear]: [pick, round, team, name, pos, college, allStar, allNba, hof, debutYear, debutTeam][] }
 *   Teams are three-letter codes of that year (mapped to app ids per era at runtime); debutYear is
 *   the season end year of the first NBA season (0 = never played).
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { appName, fetchPages, parsePlayer, parseTable, plain, playerCell, num, ROOT, SHORT_POS } from './lib/wikipedia.mjs';

const FROM = 1984;
const TO = 2026;
const LONG_CAREER = 900; // games
const REGULAR_STARTER = 450; // games started

/** Franchise name → code, as each team was called at the time. */
const CODES = {
  'Atlanta Hawks': 'ATL', 'Boston Celtics': 'BOS', 'Brooklyn Nets': 'BRK', 'New Jersey Nets': 'NJN', 'Charlotte Bobcats': 'CHA',
  'Chicago Bulls': 'CHI', 'Cleveland Cavaliers': 'CLE', 'Dallas Mavericks': 'DAL', 'Denver Nuggets': 'DEN', 'Detroit Pistons': 'DET',
  'Golden State Warriors': 'GSW', 'Houston Rockets': 'HOU', 'Indiana Pacers': 'IND', 'Kansas City Kings': 'KCK', 'Sacramento Kings': 'SAC',
  'San Diego Clippers': 'SDC', 'Los Angeles Clippers': 'LAC', 'Los Angeles Lakers': 'LAL', 'Vancouver Grizzlies': 'VAN', 'Memphis Grizzlies': 'MEM',
  'Miami Heat': 'MIA', 'Milwaukee Bucks': 'MIL', 'Minnesota Timberwolves': 'MIN', 'New Orleans Hornets': 'NOH', 'New Orleans Pelicans': 'NOP',
  'New Orleans/Oklahoma City Hornets': 'NOK', 'New York Knicks': 'NYK', 'Oklahoma City Thunder': 'OKC', 'Seattle SuperSonics': 'SEA',
  'Orlando Magic': 'ORL', 'Philadelphia 76ers': 'PHI', 'Phoenix Suns': 'PHO', 'Portland Trail Blazers': 'POR', 'San Antonio Spurs': 'SAS',
  'Toronto Raptors': 'TOR', 'Utah Jazz': 'UTA', 'Washington Bullets': 'WSB', 'Washington Wizards': 'WAS',
};
const codeOf = (name, y) => (name === 'Charlotte Hornets' ? (y <= 2002 ? 'CHH' : 'CHO') : CODES[name] ?? '');

/** "A. C. Green" → "A.C. Green", as the app writes it. */
const shortName = (n) => n.replace(/\b([A-Z])\. (?=[A-Z]\.)/g, '$1.');

const draftTitle = (y) => `${y} NBA draft`;
const YEARS = Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i);
const pages = await fetchPages(YEARS.map(draftTitle));

const drafts = {};
for (const y of YEARS) {
  const text = pages[draftTitle(y)].text.replace(/<!--[\s\S]*?-->/g, '');
  // The selections: the first table with a «Pick» column.
  let rows = null;
  let cols = null;
  for (let at = text.indexOf('{|'); at >= 0 && !rows; at = text.indexOf('{|', at + 2)) {
    const table = parseTable(text.slice(at));
    const head = (table?.find((r) => r.filter((c) => c.h).length >= 5) ?? []).map((c) => (c.v.match(/\{\{\s*(?:tooltip|abbr)\s*\|\s*([^|}]+)/i)?.[1] ?? plain(c.v)).toLowerCase());
    const col = (re) => head.findIndex((h) => re.test(h));
    if (col(/^pick/) < 0 || col(/^player/) < 0) continue;
    rows = table;
    cols = { round: col(/^r(n)?d|^round/), pick: col(/^pick/), player: col(/^player/), pos: col(/^pos/), team: col(/team$/), school: col(/school|college/) };
    if (cols.team === cols.school) cols.team = head.findIndex((h, i) => /team/.test(h) && i !== cols.school);
  }
  if (!rows) throw new Error(`${y}: no table of selections`);
  drafts[y] = rows.flatMap((r) => {
    const pick = num(r[cols.pick]?.v ?? '');
    const who = r[cols.player] && playerCell(r[cols.player].v);
    if (!pick || !who || pick > 60 && y > 2004) return [];
    const team = [...r[cols.team].v.matchAll(/\[\[([^|\]]+)(?:\|([^\]]*))?/g)]
      .map((m) => codeOf((m[2] ?? '').trim(), y) || codeOf(m[1].replace(/^\d{4}[-–]\d{2,4} | season$/g, '').trim(), y)).find(Boolean) ?? '';
    const school = plain((r[cols.school]?.v ?? '').replace(/<small>[\s\S]*?<\/small>|\{\{\s*(?:small|flagicon|efn|refn)[\s\S]*$/gi, '')).replace(/\s*\(.*$/, '').trim();
    return [{ pick, round: num(r[cols.round]?.v ?? '') ?? 1, who, team, school, pos: plain(r[cols.pos]?.v ?? '') }];
  });
}

const articles = await fetchPages(YEARS.flatMap((y) => drafts[y].map((d) => d.who.title)));
const out = {};
for (const y of YEARS) {
  out[y] = drafts[y].flatMap((d) => {
    const p = parsePlayer(articles[d.who.title]?.text ?? null);
    const h = p?.honors ?? { allStar: 0, allNba: 0, hof: false };
    const seasons = (p?.seasons ?? []).filter((s) => s.y >= y);
    const games = seasons.reduce((n, s) => n + s.g, 0);
    const starts = seasons.reduce((n, s) => n + s.gs, 0);
    if (d.pick > 5 && !h.allStar && !h.allNba && !(h.hof && games) && games < LONG_CAREER && starts < REGULAR_STARTER) return [];
    // Rookies have no line in the table until the season ends: their team is in the infobox.
    const stay = p?.teams.find((t) => t.y >= y && codeOf(t.team, t.y));
    const first = seasons[0] ?? (stay && { y: stay.y, link: stay.team });
    const pos = p?.pos ?? SHORT_POS[d.pos.split('/')[0].toUpperCase()] ?? '';
    return [[d.pick, d.round, d.team, shortName(appName(articles[d.who.title]?.title ?? d.who.name, articles[d.who.title]?.title ?? '', '')), pos, d.school, h.allStar, h.allNba, h.hof && games ? 1 : 0,
      first ? first.y + 1 : 0, first ? codeOf(first.link ?? '', first.y) || d.team : '']];
  });
}

writeFileSync(join(ROOT, 'src', 'data', 'draftPicks.json'), JSON.stringify(out).replace(/\],\[/g, '],\n[').replace(/\]\],"/g, ']],\n"') + '\n');
console.log(Object.entries(out).map(([y, l]) => `${y}:${l.length}`).join(' '));
