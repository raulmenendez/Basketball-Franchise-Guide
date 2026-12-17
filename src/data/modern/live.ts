import { HistoricalSigning, HistoricalTrade, Player } from '../../types/nba';
import { normalizeName } from '../../utils/realRosters';
import { ERA_DATASETS } from '../eras';
import { slugify } from '../kobe/rosters2003';
import openingNight from './openingNight.json';
import { MODERN_TEAM_MAP } from './teams2026';
import { parseTransactions, WIKI_TEAMS } from './transactions';

/**
 * Modern Era, live: the 2026–27 season is still being played, so when the user enters the era the
 * app reads Wikipedia's "List of 2026–27 NBA season transactions" and adds the trades and signings
 * made since the app's data was built. They become ordinary pending cards (Agenda, Traspasos,
 * Fichajes) and are kept on this device, so they also work offline afterwards.
 *
 * Source: English Wikipedia (CC BY-SA 4.0), through its REST API (it allows browser requests).
 * Ids: signings use the same id as the build script (`mo-sign-…`), so a later rebuild does not
 * lose the user's decisions; trades use `mo-live-{date}-{teams}` (reuse that id when a trade is
 * written by hand in moves.ts).
 */

const SEASON = '2026-27';
const FIRST_YEAR = 2026;
const OPENING_NIGHT: string = (openingNight as { openingNight: string }).openingNight;
const PAGE = 'List_of_2026–27_NBA_season_transactions';
const REST = 'https://en.wikipedia.org/w/rest.php/v1/page/';
const STORAGE_KEY = 'hoops-era-modern-live-v1';
/** Do not ask Wikipedia again within this time (entering the era again, coming back to the tab). */
const MIN_INTERVAL_MS = 20 * 60 * 1000;
const TEAM_NAME = Object.fromEntries(Object.entries(WIKI_TEAMS).map(([name, id]) => [id, name]));
/** Wikipedia spells a few names differently from Basketball-Reference / NBA 2K. */
const NAME_FIXES: Record<string, string> = { 'Jakob Pöltl': 'Jakob Poeltl', 'Sviatoslav Mykhailiuk': 'Svi Mykhailiuk' };
const WIKI_POS: Record<string, Player['pos']> = { PG: 'PG', SG: 'SG', G: 'SG', GF: 'SF', SF: 'SF', F: 'PF', PF: 'PF', FC: 'PF', C: 'C' };

export interface ModernLive {
  checkedAt: string; // ISO time of the last successful check
  revision?: number; // Wikipedia revision read
  trades: HistoricalTrade[];
  signings: HistoricalSigning[];
  players: Player[];
}

export interface LiveResult {
  /** Moves that are new on this device since the previous check. */
  added: number;
  checkedAt: string;
}

const MODERN = ERA_DATASETS.modern;
// What ships with the app (the live additions are merged into these same arrays).
const STATIC_TRADES = [...MODERN.trades];
const STATIC_SIGNING_IDS = new Set(MODERN.signings.map((s) => s.id));
const STATIC_PLAYER_IDS = new Set(MODERN.players.map((p) => p.id));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const display = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};
const teamLabel = (id: string) => {
  const t = MODERN_TEAM_MAP[id];
  if (!t) return id;
  return t.city === 'Los Angeles' ? `the ${t.name}` : t.city;
};
const list = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;

export function readModernLive(): ModernLive | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ModernLive) : null;
  } catch {
    return null;
  }
}

// Live moves currently merged into the era data (to take back the ones a newer check drops,
// e.g. a signing followed by a waiver).
let appliedTradeIds = new Set<string>();
let appliedSigningIds = new Set<string>();

/** Adds the stored live moves to the Modern Era data (call before the app renders that era). */
export function applyModernLive(live: ModernLive | null = readModernLive()) {
  const keepTrades = new Set((live?.trades ?? []).map((t) => t.id));
  const keepSignings = new Set((live?.signings ?? []).map((s) => s.id));
  const prune = <T extends { id: string }>(arr: T[], applied: Set<string>, keep: Set<string>) => {
    for (let i = arr.length - 1; i >= 0; i--) if (applied.has(arr[i].id) && !keep.has(arr[i].id)) arr.splice(i, 1);
  };
  prune(MODERN.trades, appliedTradeIds, keepTrades);
  prune(MODERN.signings, appliedSigningIds, keepSignings);
  if (!live) return;
  for (const p of live.players) {
    if (MODERN.playerMap[p.id]) continue;
    MODERN.players.push(p);
    MODERN.playerMap[p.id] = p;
  }
  const tradeIds = new Set(MODERN.trades.map((t) => t.id));
  for (const t of live.trades) if (!tradeIds.has(t.id)) MODERN.trades.push(t);
  const signingIds = new Set(MODERN.signings.map((s) => s.id));
  for (const s of live.signings) if (!signingIds.has(s.id)) MODERN.signings.push(s);
  MODERN.trades.sort((a, b) => a.date.localeCompare(b.date));
  MODERN.signings.sort((a, b) => a.date.localeCompare(b.date));
  appliedTradeIds = keepTrades;
  appliedSigningIds = keepSignings;
}

async function page(title: string): Promise<{ source: string; revision?: number }> {
  const res = await fetch(REST + encodeURIComponent(title.replace(/ /g, '_')), { cache: 'no-store' });
  if (!res.ok) throw new Error(`${title}: HTTP ${res.status}`);
  const json = (await res.json()) as { source?: string; latest?: { id?: number } };
  if (typeof json.source !== 'string') throw new Error(`${title}: no source`);
  return { source: json.source, revision: json.latest?.id };
}

/** Position and number of each player on a team's Wikipedia roster template. */
async function rosterOf(teamId: string): Promise<Map<string, { pos: Player['pos']; jersey: string }>> {
  const out = new Map<string, { pos: Player['pos']; jersey: string }>();
  const name = TEAM_NAME[teamId];
  if (!name) return out;
  try {
    const { source } = await page(`Template:${name} roster`);
    for (const m of source.matchAll(/\{\{\s*player2\s*\|([^}]*)\}\}/g)) {
      const f = Object.fromEntries(
        m[1].split('|').map((kv) => kv.split('=').map((s) => s.trim())).filter((kv) => kv.length === 2)
      );
      const player = (f.name ?? `${f.first} ${f.last}`).trim();
      const wikiPos = f.pos ?? '';
      out.set(normalizeName(player), {
        pos: WIKI_POS[wikiPos] ?? WIKI_POS[wikiPos.split('/')[0]] ?? 'SF',
        jersey: f.num ?? '',
      });
    }
  } catch {
    /* positions are a nicety: fall back to SF with no number */
  }
  return out;
}

/**
 * Checks Wikipedia for moves made since the app's data was built and stores them on this device.
 * Returns null when it did not check (too soon since the last check, or offline / error).
 */
export async function refreshModernLive(force = false): Promise<LiveResult | null> {
  const prev = readModernLive();
  if (!force && prev && Date.now() - Date.parse(prev.checkedAt) < MIN_INTERVAL_MS) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

  let fetched: { source: string; revision?: number };
  try {
    fetched = await page(PAGE);
  } catch {
    return null;
  }
  const tx = parseTransactions(fetched.source, FIRST_YEAR);
  const today = new Date().toISOString().slice(0, 10);

  // Player lookup: existing ids by normalized name (Wikipedia writes "Walter Clayton Jr.",
  // the app "Walter Clayton").
  const byName = new Map<string, string>();
  for (const p of MODERN.players) if (STATIC_PLAYER_IDS.has(p.id)) byName.set(normalizeName(p.name), p.id);
  const newPlayers = new Map<string, Player>();
  const rosters = new Map<string, Promise<Map<string, { pos: Player['pos']; jersey: string }>>>();
  const roster = (team: string) => {
    if (!rosters.has(team)) rosters.set(team, rosterOf(team));
    return rosters.get(team)!;
  };
  async function playerId(rawName: string, team: string, origin: string): Promise<string> {
    const name = NAME_FIXES[rawName] ?? rawName.replace(/\b([A-Z])\. (?=[A-Z]\.)/g, '$1.');
    const key = normalizeName(name);
    const known = byName.get(key);
    if (known) return known;
    const id = slugify(name);
    if (!newPlayers.has(id)) {
      const info = (await roster(team)).get(key);
      newPlayers.set(id, {
        id,
        name,
        pos: info?.pos ?? 'SF',
        jersey: info?.jersey ?? '',
        originTeamId: origin,
        entrySeason: SEASON,
        roleNote: origin === 'FA' ? 'Free Agent' : undefined,
      });
      byName.set(key, id);
    }
    return id;
  }

  // Trades after Opening Night that the app does not have yet (same day and a player in common
  // with a trade already in the app = already there).
  const trades: HistoricalTrade[] = [];
  for (const t of tx.trades) {
    if (t.date <= OPENING_NIGHT || t.legs.length < 2) continue;
    const teams = t.legs.map((l) => l.team);
    const legs = [];
    for (const l of t.legs) {
      const from = teams.find((x) => x !== l.team) ?? l.team;
      const ids = [];
      for (const n of l.players) ids.push(await playerId(n, l.team, from));
      legs.push({ receivingTeamId: l.team, playersIn: ids, picksIn: l.picks });
    }
    const moved = new Set(legs.flatMap((l) => l.playersIn));
    if (!moved.size) continue;
    const known = STATIC_TRADES.some(
      (s) => s.date === t.date && s.legs.some((l) => l.playersIn.some((p) => moved.has(p)))
    );
    if (known) continue;
    const name = (id: string) => newPlayers.get(id)?.name ?? MODERN.playerMap[id]?.name ?? id;
    const withPlayers = legs.filter((l) => l.playersIn.length);
    const head = withPlayers[0];
    const other = withPlayers.find((l) => l !== head);
    const title =
      `${list(head.playersIn.map(name))} to ${teamLabel(head.receivingTeamId)}` +
      (other && legs.length === 2 ? ` for ${list(other.playersIn.map(name))}` : '');
    trades.push({
      id: `mo-live-${t.date}-${[...teams].sort().join('-').toLowerCase()}`,
      date: t.date,
      displayDate: display(t.date),
      season: SEASON,
      title,
      significance: moved.size >= 3 ? 'Major' : 'Notable',
      teamsInvolved: teams,
      legs,
      historicalImpact: `Real trade, read from Wikipedia on ${display(today)}.`,
      nba2kExecutionNote: `Execute on ${display(t.date)}${legs.length > 2 ? '' : ' with Trade Override ON'}.`,
    });
  }

  // Signings after Opening Night still in force: not followed by a waiver from the same team,
  // and 10-day contracts only while the 10 days last.
  const signings: HistoricalSigning[] = [];
  const seen = new Set<string>();
  for (const s of tx.signings) {
    if (s.date <= OPENING_NIGHT) continue;
    const key = normalizeName(s.name);
    const waived = tx.waivers.some((w) => normalizeName(w.name) === key && w.team === s.to && w.date >= s.date);
    if (waived) continue;
    const resigned = tx.signings.some((o) => o !== s && normalizeName(o.name) === key && o.date > s.date);
    if (resigned) continue;
    if (s.tenDay) {
      const end = new Date(`${s.date}T12:00:00Z`);
      end.setUTCDate(end.getUTCDate() + 10);
      if (end.toISOString().slice(0, 10) < today) continue;
    }
    const pid = await playerId(s.name, s.to, 'FA');
    const id = `mo-sign-${s.date.slice(0, 4)}-${pid}-${s.to.toLowerCase()}`;
    if (STATIC_SIGNING_IDS.has(id) || seen.has(id)) continue;
    seen.add(id);
    const teamName = MODERN_TEAM_MAP[s.to] ? `${MODERN_TEAM_MAP[s.to].city} ${MODERN_TEAM_MAP[s.to].name}` : s.to;
    const contract = s.twoWay ? 'Two-way contract' : s.tenDay ? '10-day contract' : undefined;
    signings.push({
      id,
      playerId: pid,
      date: s.date,
      displayDate: display(s.date),
      season: SEASON,
      fromTeamId: s.from,
      toTeamId: s.to,
      kind: 'free-agent',
      significance: 'Notable',
      ...(contract ? { contract } : {}),
      summary: `${newPlayers.get(pid)?.name ?? MODERN.playerMap[pid]?.name ?? s.name} signed with ${teamName}${s.twoWay ? ' on a two-way contract' : s.tenDay ? ' on a 10-day contract' : ''}.`,
      nba2kExecutionNote: `Sign him from the free-agent pool${s.twoWay ? ' (two-way spot)' : ''}.`,
    });
  }

  // Only players that a kept move uses.
  const used = new Set([...trades.flatMap((t) => t.legs.flatMap((l) => l.playersIn)), ...signings.map((s) => s.playerId)]);
  const players = [...newPlayers.values()].filter((p) => used.has(p.id));

  const before = new Set([...(prev?.trades ?? []).map((t) => t.id), ...(prev?.signings ?? []).map((s) => s.id)]);
  const added = [...trades, ...signings].filter((m) => !before.has(m.id)).length;
  const next: ModernLive = { checkedAt: new Date().toISOString(), revision: fetched.revision, trades, signings, players };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage full: still apply for this visit */
  }
  applyModernLive(next);
  return { added, checkedAt: next.checkedAt };
}
