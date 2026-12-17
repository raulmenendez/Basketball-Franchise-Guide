/**
 * Reads Wikipedia's "List of 2026–27 NBA season transactions" (wikitext) into plain rows: trades,
 * signings (free agents and two-way contracts) and waivers. Used in the browser to keep the
 * Modern Era in step with the real NBA while the season is played (see ./live.ts). The build
 * script scripts/build-modern-era.mjs reads the same page in the same way.
 */

/** Wikipedia franchise name → app team id. */
export const WIKI_TEAMS: Record<string, string> = {
  'Atlanta Hawks': 'ATL', 'Boston Celtics': 'BOS', 'Brooklyn Nets': 'BKN', 'Charlotte Hornets': 'CHA',
  'Chicago Bulls': 'CHI', 'Cleveland Cavaliers': 'CLE', 'Dallas Mavericks': 'DAL', 'Denver Nuggets': 'DEN',
  'Detroit Pistons': 'DET', 'Golden State Warriors': 'GSW', 'Houston Rockets': 'HOU', 'Indiana Pacers': 'IND',
  'Los Angeles Clippers': 'LAC', 'Los Angeles Lakers': 'LAL', 'Memphis Grizzlies': 'MEM', 'Miami Heat': 'MIA',
  'Milwaukee Bucks': 'MIL', 'Minnesota Timberwolves': 'MIN', 'New Orleans Pelicans': 'NOP', 'New York Knicks': 'NYK',
  'Oklahoma City Thunder': 'OKC', 'Orlando Magic': 'ORL', 'Philadelphia 76ers': 'PHI', 'Phoenix Suns': 'PHX',
  'Portland Trail Blazers': 'POR', 'Sacramento Kings': 'SAC', 'San Antonio Spurs': 'SAS', 'Toronto Raptors': 'TOR',
  'Utah Jazz': 'UTA', 'Washington Wizards': 'WAS',
};

export interface TxTrade {
  date: string; // YYYY-MM-DD
  legs: { team: string; players: string[]; picks: string[] }[];
}
export interface TxSigning {
  name: string;
  date: string;
  to: string;
  from: string | null;
  twoWay: boolean;
  tenDay: boolean;
}
export interface TxWaiver {
  name: string;
  date: string;
  team: string;
}
export interface Transactions {
  trades: TxTrade[];
  signings: TxSigning[];
  waivers: TxWaiver[];
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_RE = `(?:${MONTH_NAMES.join('|')}) \\d{1,2}`;

/** "November 25" → "2026-11-25" (June–December belong to the first year of the season). */
export function isoDay(text: string, firstYear: number): string | null {
  const m = text.match(new RegExp(`(${MONTH_NAMES.join('|')}) (\\d{1,2})`));
  if (!m) return null;
  const month = MONTH_NAMES.indexOf(m[1]) + 1;
  const year = month >= 6 ? firstYear : firstYear + 1;
  return `${year}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

const unlink = (s: string) => s.replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1');
const stripRefs = (s: string) =>
  s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<!--[\s\S]*?-->/g, '');
const firstTeam = (row: string) =>
  [...row.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map((m) => WIKI_TEAMS[m[1]]).filter(Boolean);

function section(text: string, title: string) {
  const i = text.search(new RegExp(`\\n===\\s*${title}\\s*===`));
  if (i < 0) return '';
  const j = text.indexOf('\n==', i + title.length + 6);
  return text.slice(i, j < 0 ? undefined : j);
}

/** "2027 LAL second-round pick" → "2027 2nd Rd Pick (LAL)", as the hand-written trades say it. */
function pickLabel(line: string) {
  const s = unlink(line).replace(/\s*\(.*?\)\s*/g, ' ').trim();
  const m = s.match(/^(\d{4})\s+(?:([A-Z]{3})\s+)?(?:protected\s+)?(first|second)-round pick(\s+swap right)?/i);
  if (m) return `${m[1]} ${/first/i.test(m[3]) ? '1st' : '2nd'} Rd Pick${m[4] ? ' swap' : ''}${m[2] ? ` (${m[2]})` : ''}`;
  if (/cash/i.test(s)) return 'Cash';
  return s;
}

export function parseTransactions(wikitext: string, firstYear: number): Transactions {
  const tx = stripRefs(wikitext);
  const dateRe = new RegExp(`^\\|\\s*(?:rowspan=\\d+\\s*\\|\\s*)?(${MONTH_RE})`);

  // Trades. A dated row starts a trade; "To [[Team]]" opens a leg. Rows without a date (multi-team
  // trades, or a second trade on the same day) reuse the last date. "Reported" (not official yet)
  // rows have no date and are skipped.
  const trades: TxTrade[] = [];
  {
    const NUM: Record<string, number> = { three: 3, four: 4, five: 5 };
    let date: string | null = null;
    let cur: TxTrade | null = null; // trade the current table row adds legs to
    let multi: TxTrade | null = null; // open "Four-team trade" and legs still to read
    let multiLeft = 0;
    let leg: TxTrade['legs'][number] | null = null;
    for (const line of section(tx, 'Trades').split('\n')) {
      if (/^\|-/.test(line)) {
        cur = null;
        leg = null;
        continue;
      }
      if (/^!/.test(line)) continue;
      const d = line.match(dateRe);
      if (d) date = isoDay(d[1], firstYear);
      else if (/^\|\s*(?:rowspan=\d+\s*\|\s*)?Reported/i.test(line)) date = null;
      const header = line.match(/'''\s*(Three|Four|Five)-team trade\s*'''/i);
      if (header && date) {
        multi = { date, legs: [] };
        multiLeft = NUM[header[1].toLowerCase()];
        trades.push(multi);
        continue;
      }
      const to = line.match(/To \[\[([^\]|]+)/);
      if (to) {
        const team = WIKI_TEAMS[to[1]];
        if (!team || !date) {
          leg = null;
          continue;
        }
        if (!cur) {
          if (multi && multiLeft > 0) cur = multi;
          else {
            cur = { date, legs: [] };
            trades.push(cur);
          }
        }
        if (cur === multi) multiLeft--;
        leg = { team, players: [], picks: [] };
        cur.legs.push(leg);
        continue;
      }
      if (/^\*/.test(line) && leg) {
        const item = line.replace(/^\*\s*/, '');
        if (/pick|cash|exception|rights/i.test(item)) {
          if (!/draft rights/i.test(item)) leg.picks.push(pickLabel(item));
          continue;
        }
        const p = unlink(item).replace(/\s*\(.*\)\s*$/, '').trim();
        if (p) leg.players.push(p);
      }
    }
  }

  // Signings (free agents and two-way contracts). The cell after the name is the date: empty for
  // players still unsigned; missing (a team instead) when the date above spans several rows.
  const signings: TxSigning[] = [];
  for (const title of ['Free agents', 'Two-way contracts']) {
    let date: string | null = null;
    for (const row of section(tx, title).split(/\n\|-/)) {
      const name = row.match(/\{\{sortname\|([^|}]+)\|([^|}]+)(?:\|[^}]*)?\}\}/);
      if (!name) continue;
      const cells = row.split('\n').filter((l) => /^\|(?!-)/.test(l));
      const dateCell = cells[1] ?? '';
      const d = dateCell.split('[[')[0].match(new RegExp(MONTH_RE));
      if (d) date = isoDay(d[0], firstYear);
      else if (!/\[\[/.test(dateCell)) continue; // not signed yet
      if (!date) continue;
      const teams = firstTeam(row);
      if (!teams.length) continue;
      signings.push({
        name: `${name[1]} ${name[2]}`.trim(),
        date,
        to: teams[0],
        from: teams[1] ?? null,
        twoWay: title === 'Two-way contracts',
        tenDay: /10-day/i.test(row) || /#fec/.test(row),
      });
    }
  }

  // Waivers.
  const waivers: TxWaiver[] = [];
  {
    let date: string | null = null;
    const body = section(tx, 'Waived').split('====')[0];
    for (const row of body.split(/\n\|-/)) {
      const name = row.match(/\{\{sortname\|([^|}]+)\|([^|}]+)(?:\|[^}]*)?\}\}/);
      const d = row.match(new RegExp(`align="?center"?\\|?\\s*(${MONTH_RE})`));
      if (d) date = isoDay(d[1], firstYear);
      if (!name || !date) continue;
      const teams = firstTeam(row);
      if (teams.length) waivers.push({ name: `${name[1]} ${name[2]}`.trim(), date, team: teams[0] });
    }
  }

  return { trades, signings, waivers };
}
