/**
 * Season averages of every NBA player, read from the career tables of English Wikipedia (CC BY-SA
 * 4.0): one line per player and season, with the seasons split between teams put together.
 */
import { appName, fetchPages, fetchPlayerPages, franchise, parsePlayer, parseTeamSeason, seasonTitle, SHORT_POS, TEAM_IDS } from './wikipedia.mjs';

/** Team-season articles of a season, whatever the era. */
export function teamSeasonTitles(y) {
  const era = y <= 1990 ? 'magic' : y <= 2001 ? 'jordan' : y <= 2009 ? 'kobe' : y <= 2015 ? 'lebron' : 'steph';
  return TEAM_IDS.map((id) => ({ id, name: franchise(id, y, era) })).filter((t) => t.name).map((t) => ({ ...t, y, title: seasonTitle(y, t.name) }));
}

/**
 * Players named in the team-season articles from `from` to `to` (years the seasons start):
 * [{ title, name, pos, honors, seasons: { [year]: { g, gs, mpg, fg, tp, ft, reb, ast, stl, blk, pts, teams } } }]
 */
export async function loadPlayers(from, to, extraTitles = []) {
  const plan = [];
  for (let y = from; y <= to; y++) plan.push(...teamSeasonTitles(y));
  const pages = await fetchPages(plan.map((p) => p.title));
  const titles = new Set(extraTitles);
  const tables = [];
  for (const p of plan) {
    const text = pages[p.title].text;
    if (!text) continue;
    const info = parseTeamSeason(text);
    for (const s of info.stats ?? []) {
      titles.add(s.title);
      tables.push({ ...s, y: p.y, team: p.name, link: p.name });
    }
    for (const t of info.candidates) titles.add(t);
  }
  const articles = await fetchPlayerPages([...titles]);
  const seen = new Set();
  const out = [];
  for (const page of Object.values(articles)) {
    if (!page.text || seen.has(page.title)) continue;
    seen.add(page.title);
    const p = parsePlayer(page.text);
    if (!p?.isNbaPlayer && !p?.seasons.length) continue;
    const seasons = {};
    for (const r of p.seasons) (seasons[r.y] ??= []).push(r);
    out.push({
      title: page.title,
      name: appName(page.title, page.title, ''),
      pos: p.pos ?? 'SF',
      honors: p.honors,
      seasons: Object.fromEntries(Object.entries(seasons).map(([y, rows]) => [y, merge(rows)])),
    });
  }
  // Articles without a career table: their lines in the statistics of each team-season.
  const byTitle = new Map(out.map((p) => [p.title, p]));
  const lines = {};
  for (const r of tables) {
    const title = articles[r.title]?.title ?? r.title;
    if (byTitle.get(title)?.seasons[r.y]) continue;
    ((lines[title] ??= { r, years: {} }).years[r.y] ??= []).push(r);
  }
  for (const [title, { r, years }] of Object.entries(lines)) {
    let p = byTitle.get(title);
    if (!p) out.push((p = { title, name: appName(r.name, title, ''), pos: SHORT_POS[r.pos?.toUpperCase()] ?? 'SF', honors: parsePlayer('x').honors, seasons: {} }));
    for (const [y, rows] of Object.entries(years)) p.seasons[y] = merge(rows);
  }
  return out;
}

const KEYS = ['fg', 'tp', 'ft', 'reb', 'ast', 'stl', 'blk', 'pts'];
/** Tables without shooting percentages: an ordinary shooter. */
const UNKNOWN = { fg: 0.46, ft: 0.74 };
/** Several teams in a season: averages weighted by games. */
function merge(rows) {
  const g = rows.reduce((n, r) => n + r.g, 0);
  const mean = (get) => {
    const known = rows.filter((r) => get(r) != null);
    const w = known.reduce((n, r) => n + r.g, 0);
    return w ? known.reduce((n, r) => n + get(r) * r.g, 0) / w : null;
  };
  return {
    g, gs: rows.reduce((n, r) => n + r.gs, 0), mpg: mean((r) => r.mpg) ?? 0,
    ...Object.fromEntries(KEYS.map((k, i) => [k, mean((r) => r.line[i]) ?? UNKNOWN[k] ?? 0])),
    teams: rows.map((r) => ({ team: r.team, link: r.link, g: r.g, gs: r.gs, mpg: r.mpg })),
  };
}
