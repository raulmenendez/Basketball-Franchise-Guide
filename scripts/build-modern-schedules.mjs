#!/usr/bin/env node
/**
 * Builds the real regular-season schedule of the first season of the Modern Era in each NBA 2K
 * edition. MyNBA Eras starts the Modern Era in the season that was being played when the game came
 * out, with the real schedule: 2K23 → 2022–23, 2K24 → 2023–24, 2K25 → 2024–25, 2K26 → 2025–26.
 * (2K27 → 2026–27 is built by build-modern-era.mjs, with the results played so far.)
 *
 * Source: English Wikipedia (CC BY-SA 4.0), each team-season article's game log
 * ("2024–25 Atlanta Hawks season").
 *
 *   node scripts/build-modern-schedules.mjs            # downloads what is not cached yet
 *   node scripts/build-modern-schedules.mjs --offline  # only uses scripts/.cache/modern
 *   ONLY=2024-25 node scripts/build-modern-schedules.mjs
 *
 * Output: src/data/gameDay/schedule-modern-{season}.json
 *   teams[teamId] = [[YYYY-MM-DD, rivalId, away (1|0), points, rival points], ...]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'scripts', '.cache', 'modern');
const OFFLINE = process.argv.includes('--offline');
const USER_AGENT = 'Mozilla/5.0 (compatible; nba-eras-modern/1.0; open-data build script)';
const SEASONS = ['2022-23', '2023-24', '2024-25', '2025-26'].filter((s) => !process.env.ONLY || s === process.env.ONLY);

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
  'Oklahoma City': 'OKC', Oklahoma: 'OKC', Orlando: 'ORL', Philadelphia: 'PHI', Phoenix: 'PHX', Portland: 'POR',
  Sacramento: 'SAC', 'San Antonio': 'SAS', Toronto: 'TOR', Utah: 'UTA', Washington: 'WAS',
};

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

const unlink = (s) => s.replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1');
const stripRefs = (s) => s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<!--[\s\S]*?-->/g, '');
const MONTHS = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 };

for (const season of SEASONS) {
  const y = Number(season.slice(0, 4));
  const wiki = `${y}–${season.slice(5)}`;
  /** "November 25" → YYYY-11-25 (Jul–Dec of the first year, Jan–Jun of the second). */
  const isoDay = (text) => {
    const m = text.match(/(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})/);
    if (!m) return null;
    const month = MONTHS[m[1]];
    return `${month >= 7 ? y : y + 1}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  };
  /** Each team's own log: [day, rival, away, pf, pa, won by its running record, arena]. */
  const logs = {};
  for (const [id, name] of Object.entries(TEAMS)) {
    const text = stripRefs(await raw(`${wiki} ${name} season`));
    // Every game log on the page (preseason, regular season, NBA Cup, playoffs): keep the regular
    // season games by their NBA game id (002…), once a day.
    const games = [];
    const seen = new Set();
    for (const m of text.matchAll(/\{\{NBA game log start\|[^}]*\}\}/g)) {
      const end = text.indexOf('{{NBA game log end', m.index);
      let prevWins = 0;
      for (const block of text.slice(m.index, end).split(/\n\|-/).slice(1)) {
        const cells = block
          .split('\n')
          .filter((l) => l.startsWith('|'))
          .map((l) => l.replace(/^\|\s?/, '').replace(/^scope="row"\s*\|\s*/, '').trim());
        if (cells.length < 4 || !/^\d+$/.test(cells[0])) continue;
        const rec = cells.map((c) => c.match(/^(\d+)[–-](\d+)$/)).filter(Boolean).pop();
        const wins = rec ? Number(rec[1]) : null;
        const won = wins === null ? null : wins > prevWins;
        if (wins !== null) prevWins = wins;
        // Some ids on Wikipedia lose their leading zero or repeat: the day tells the games apart.
        const gid = cells[3].match(/id=(\d+)/)?.[1]?.padStart(10, '0');
        const day = isoDay(unlink(cells[1]));
        if (!gid?.startsWith('002') || seen.has(day)) continue;
        seen.add(day);
        const opp = unlink(cells[2]).replace(/^\|+/, '').trim();
        const away = /^(@|at )/.test(opp);
        // The link to the rival's season article names it best ("[[2022–23 Utah Jazz season|Utah]]").
        const linked = cells[2].match(/\d{4}–\d{2} (.+?) season[|\]]/)?.[1];
        const rival = BY_NAME[linked] ?? SHORT[opp.replace(/^(@|at )\s*/, '').replace(/\s*\(.*\)$/, '').trim()];
        const score = cells[3].match(/pf=(\d+)\|pa=(\d+)/);
        if (!day || !rival || !score) throw new Error(`${season} ${id}: cannot read game ${cells[0]}: ${cells[1]} / ${cells[2]} / ${cells[3]}`);
        const arena = unlink(cells[7] ?? '').split('<br')[0].trim();
        games.push([day, rival, away, Number(score[1]), Number(score[2]), won, arena, gid]);
      }
    }
    if (games.length < 70 || games.length > 84) throw new Error(`${season} ${id}: ${games.length} games`);
    logs[id] = games;
  }

  // Wikipedia logs have a few typos (a game missing, "@" on the wrong side, a wrong score). Every
  // game is in two logs: when they disagree, the arena tells who was home and the running record
  // tells which score is right.
  const views = new Map();
  for (const [id, games] of Object.entries(logs)) {
    for (const [day, rival, away, pf, pa, won, arena, gid] of games) {
      const pair = [id, rival].sort().join('-');
      const key = `${pair}|${day}`;
      const home = away ? rival : id;
      const [hp, ap] = away ? [pa, pf] : [pf, pa];
      const ok = won === null || won === pf > pa;
      if (!views.has(key)) views.set(key, []);
      views.get(key).push({ day, pair, gid, home, visitor: home === id ? rival : id, hp, ap, ok, arena });
    }
  }
  // A game whose day was mistyped in one log: join it to the same matchup a day away at most.
  const singles = [...views].filter(([, v]) => v.length === 1);
  for (const [key, [a]] of singles) {
    if (!views.has(key)) continue;
    const near = singles.find(
      ([k2, [b]]) => k2 !== key && views.has(k2) && b.pair === a.pair && Math.abs(Date.parse(b.day) - Date.parse(a.day)) <= 86400000
    );
    if (!near) continue;
    views.get(key).push(near[1][0]);
    views.delete(near[0]);
  }
  const agree = (v) => v.length === 2 && v[0].day === v[1].day && v[0].home === v[1].home && v[0].hp === v[1].hp && v[0].ap === v[1].ap;
  // Arenas of each team, from the games both logs agree on (shared arenas are left out).
  const arenaTeams = {};
  for (const v of views.values()) if (agree(v)) for (const x of v) if (x.arena) (arenaTeams[x.arena] ??= new Set()).add(x.home);
  // NBA game ids go up with the date: a day both logs agree on, by id, settles a day in doubt.
  const known = [...views.values()].filter(agree).map((v) => [v[0].gid, v[0].day]).sort();
  const dayFits = (gid, day) => {
    const before = known.filter(([g]) => g < gid).pop();
    const after = known.find(([g]) => g > gid);
    return (!before || before[1] <= day) && (!after || day <= after[1]);
  };
  const fixes = [];
  const final = [];
  for (const [key, v] of views) {
    let [g] = v;
    if (v.length === 1) fixes.push(`${key} ${g.day}: only in one log`);
    else if (!agree(v)) {
      const day = v.find((x) => dayFits(x.gid, x.day))?.day ?? v[0].day;
      const teams = [v[0].home, v[0].visitor];
      const byArena = v
        .map((x) => arenaTeams[x.arena])
        .filter((t) => t?.size === 1)
        .map((t) => [...t][0])
        .find((t) => teams.includes(t));
      const right = v.find((x) => x.ok) ?? v[0];
      const home = byArena ?? right.home;
      const swap = right.home !== home;
      g = { ...right, day, home, visitor: swap ? right.home : right.visitor, hp: swap ? right.ap : right.hp, ap: swap ? right.hp : right.ap };
      fixes.push(`${key}: ${v.map((x) => `${x.day} ${x.visitor}@${x.home} ${x.ap}-${x.hp}`).join(' / ')} → ${g.day} ${g.visitor}@${g.home} ${g.ap}-${g.hp}`);
    }
    final.push(g);
  }
  if (process.env.VERBOSE) fixes.forEach((f) => console.warn(`${season}: ${f}`));
  const schedule = Object.fromEntries(Object.keys(TEAMS).map((id) => [id, []]));
  for (const g of final) {
    schedule[g.home].push([g.day, g.visitor, 0, g.hp, g.ap]);
    schedule[g.visitor].push([g.day, g.home, 1, g.ap, g.hp]);
  }
  for (const games of Object.values(schedule)) games.sort((a, b) => a[0].localeCompare(b[0]));
  const counts = Object.values(schedule).map((g) => g.length);
  const first = Object.values(schedule).map((g) => g[0][0]).sort()[0];
  const last = Object.values(schedule).map((g) => g[g.length - 1][0]).sort().pop();
  console.log(`${season}: ${first} → ${last}, ${final.length} games (${Math.min(...counts)}-${Math.max(...counts)} a team), ${fixes.length} fixed`);
  writeFileSync(
    join(ROOT, 'src', 'data', 'gameDay', `schedule-modern-${season}.json`),
    JSON.stringify({ source: `Wikipedia (CC BY-SA 4.0): ${wiki} team-season game logs`, season, teams: schedule }) + '\n'
  );
}
