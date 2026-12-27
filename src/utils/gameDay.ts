import { useEffect, useState, useSyncExternalStore } from 'react';
import type { EraId } from '../data/eras';
import { Player, SeasonId, TeamRosterSnapshot } from '../types/nba';
import type { GameBox } from './gameBox';
import type { GameStats } from './gameStats';
import { LIVE_RESULTS_EVENT, LIVE_RESULTS_KEY, playedCount, readLiveResults, refreshLiveResults } from './liveResults';

/**
 * Game Day: a preview of your next game, your starting five against the rival's, with an
 * estimated OVR and the strengths of each starter (from that season's real stats).
 * Data built by scripts/build-game-day.mjs. For now only the first season of the Jordan Era.
 */

export const SKILLS = ['paint', 'mid', 'three', 'reb', 'ast', 'blk', 'stl', 'def', 'score'] as const;
export type Skill = (typeof SKILLS)[number];

/** Label of each strength, in English (translated with t()). */
export const SKILL_LABEL: Record<Skill, string> = {
  paint: 'Paint',
  mid: 'Mid-range',
  three: 'Three',
  reb: 'Rebounding',
  ast: 'Passing',
  blk: 'Shot blocking',
  stl: 'Steals',
  def: 'Defense',
  score: 'Scorer',
};

/** Shorter labels for the chips. */
export const SKILL_CHIP: Record<Skill, string> = { ...SKILL_LABEL, mid: 'Midrange' };

/** The team DNA bars (team average of the starters' percentiles). */
export const DNA_SKILLS: Skill[] = ['paint', 'mid', 'three', 'reb', 'ast', 'def'];

/** A strength shows as a chip from this percentile up. */
const STRENGTH_MIN = 75;
/** Free-throw shooters below this are flagged (min 1.5 attempts a game). */
const POOR_FT = 0.6;

type Row = [ovr: number, pts: number, ftp: number, fta: number, ...scores: number[]];
interface GameDayData {
  season: SeasonId;
  players: Record<string, Row>;
  /** Players who did not play that season, from their last season played. */
  previous?: Record<string, [season: SeasonId, ...row: Row]>;
  /** Estimated OVR of the rookies of the season in progress, who have no averages yet. */
  rookies?: Record<string, number>;
}

const SOURCES: Partial<Record<string, () => Promise<{ default: unknown }>>> = {
  'magic:1983-84': () => import('../data/gameDay/magic-1983-84.json'),
  'jordan:1991-92': () => import('../data/gameDay/jordan-1991-92.json'),
  'kobe:2002-03': () => import('../data/gameDay/kobe-2002-03.json'),
  'lebron:2010-11': () => import('../data/gameDay/lebron-2010-11.json'),
  'steph:2016-17': () => import('../data/gameDay/steph-2016-17.json'),
  'modern:2026-27': () => import('../data/gameDay/modern-2026-27.json'),
};

/** Real regular-season schedule of the first season of each era (2K plays it as is). */
const SCHEDULES: Partial<Record<string, () => Promise<{ default: unknown }>>> = {
  'magic:1983-84': () => import('../data/gameDay/schedule-magic-1983-84.json'),
  'jordan:1991-92': () => import('../data/gameDay/schedule-jordan-1991-92.json'),
  'kobe:2002-03': () => import('../data/gameDay/schedule-kobe-2002-03.json'),
  'lebron:2010-11': () => import('../data/gameDay/schedule-lebron-2010-11.json'),
  'steph:2016-17': () => import('../data/gameDay/schedule-steph-2016-17.json'),
  // Steph Era: the real schedules of 2021–22 to 2025–26 are also known (NBA 2K23–2K26 start years).
  'steph:2021-22': () => import('../data/gameDay/schedule-steph-2021-22.json'),
  'steph:2022-23': () => import('../data/gameDay/schedule-steph-2022-23.json'),
  'steph:2023-24': () => import('../data/gameDay/schedule-steph-2023-24.json'),
  'steph:2024-25': () => import('../data/gameDay/schedule-steph-2024-25.json'),
  'steph:2025-26': () => import('../data/gameDay/schedule-steph-2025-26.json'),
  'modern:2026-27': () => import('../data/gameDay/schedule-modern-2026-27.json'),
};

/** First season of each era, the only one 2K plays with the real schedule. */
const FIRST = Object.fromEntries(Object.keys(SOURCES).map((key) => key.split(':'))) as Partial<Record<EraId, SeasonId>>;

/**
 * Seasons after the first one of an era or of the Current Season: 2K makes up their schedule (seen in
 * the Jordan Era: its 1992–93 has nothing to do with the real one), so you upload it from your save.
 */
export const ownCalendar = (era: EraId, season: SeasonId) => season > (FIRST[era] ?? season);

export const realScheduleAvailable = (era: EraId, season: SeasonId) => Boolean(SCHEDULES[`${era}:${season}`]) && !ownCalendar(era, season);

/** A team's real schedule that season, as games to import (null when there is none). */
export async function loadRealSchedule(era: EraId, season: SeasonId, teamId: string): Promise<[string, Game][] | null> {
  const load = SCHEDULES[`${era}:${season}`];
  if (!load) return null;
  const mod = (await load()).default as { teams: Record<string, RealGame[]> };
  const list = mod.teams[teamId];
  if (!list) return null;
  return list.map(([day, rival, away]) => [day, away ? { rival, away: true } : { rival }]);
}

/**
 * The team's top scorer that night: name, points, and rebounds and assists when he also led the
 * team in them (0 or missing when not). Only in the Modern Era results (Wikipedia game logs).
 */
export type BestOfNight = [string, number, number?, number?];
/**
 * A game of the real schedule: day, rival, away (1|0), points, rival's points, best player. Games
 * not played yet (the Modern Era season is in progress) have no points.
 */
export type RealGame = [string, string, number, number?, number?, (BestOfNight | null)?, GameDetail?];
/** For the page of a game: top rebounder and passer ("A / B" when tied) and, on the home row, arena and attendance. */
export interface GameDetail {
  r?: [string, number];
  a?: [string, number];
  v?: string;
  n?: number;
}
const isPlayed = (g: RealGame): g is [string, string, number, number, number] => g[3] !== undefined && g[4] !== undefined;

const realCache: Record<string, Record<string, RealGame[]>> = {};

/** The newer of the bundled real schedule and the one read from the live file (Modern Era in progress). */
function withLive(key: string, bundled: Record<string, RealGame[]>): Record<string, RealGame[]> {
  if (key !== LIVE_RESULTS_KEY) return bundled;
  const live = readLiveResults();
  if (!live) return bundled;
  const liveN = playedCount(live.teams);
  const bundledN = playedCount(bundled);
  // Same games: keep the one that knows more about each game (older live files do not).
  if (liveN === bundledN) return bestCount(live.teams) >= bestCount(bundled) ? (live.teams as Record<string, RealGame[]>) : bundled;
  return liveN > bundledN ? (live.teams as Record<string, RealGame[]>) : bundled;
}
const bestCount = (teams: Record<string, RealGame[]>) =>
  Object.values(teams).reduce((n, list) => n + list.reduce((k, g) => k + (g[5] ? 1 : 0) + (g[6] ? 1 : 0), 0), 0);
const bundledCache: Record<string, Record<string, RealGame[]>> = {};

/** The real schedule (with real results) of that season, by team; null when there is none. */
export function useRealSchedule(era: EraId, season: SeasonId): Record<string, RealGame[]> | null {
  const key = `${era}:${season}`;
  const [teams, setTeams] = useState<Record<string, RealGame[]> | null>(realCache[key] ?? null);
  useEffect(() => {
    let alive = true;
    const pickNewest = () => {
      if (!bundledCache[key]) return;
      realCache[key] = withLive(key, bundledCache[key]);
      if (alive) setTeams(realCache[key]);
    };
    if (key === LIVE_RESULTS_KEY) {
      window.addEventListener(LIVE_RESULTS_EVENT, pickNewest);
      void refreshLiveResults();
    }
    if (realCache[key]) setTeams(realCache[key]);
    else {
      const load = SCHEDULES[key];
      if (!load) setTeams(null);
      else
        load().then((m) => {
          bundledCache[key] = (m.default as { teams: Record<string, RealGame[]> }).teams;
          pickNewest();
        });
    }
    return () => {
      alive = false;
      window.removeEventListener(LIVE_RESULTS_EVENT, pickNewest);
    };
  }, [key]);
  return teams;
}

export interface HeadToHead {
  /** What happened that day in real life, when the real schedule had this same game. */
  real?: { pts: number; opp: number; won: boolean; game: number };
  /** Real season series against this rival (all the games). */
  series?: { w: number; l: number; n: number };
  /** Your series against this rival so far, from the results you noted. */
  mine: { w: number; l: number };
}

export function headToHead(realList: RealGame[] | undefined, games: [string, Game][], day: string, rival: string): HeadToHead {
  const mine = record(games.filter(([, g]) => g.rival === rival));
  if (!realList) return { mine };
  const vs = realList.filter((g) => g[1] === rival);
  const played = vs.filter(isPlayed);
  const i = vs.findIndex((g) => g[0] === day);
  const today = i >= 0 ? vs[i] : undefined;
  return {
    mine,
    // Only games already played in real life count (the current season is still going on).
    series: played.length ? { w: played.filter((g) => g[3] > g[4]).length, l: played.filter((g) => g[3] < g[4]).length, n: vs.length } : undefined,
    real: today && isPlayed(today) ? { pts: today[3], opp: today[4], won: today[3] > today[4], game: i + 1 } : undefined,
  };
}

/** Its opening day is not known, so games count from these days before the usual one. */
export const OWN_CALENDAR_MARGIN = 14;

/** Regular-season games of a team. */
export const SEASON_GAMES = 82;

/** Averages to preview the games with: the later seasons go on with the ones of the first. */
const sourceKey = (era: EraId, season: SeasonId) => `${era}:${ownCalendar(era, season) ? FIRST[era] : season}`;

export const gameDayAvailable = (era: EraId, season: SeasonId) => Boolean(SOURCES[sourceKey(era, season)]);

const cache: Record<string, GameDayData> = {};

export function useGameDayData(era: EraId, season: SeasonId): GameDayData | null {
  const key = sourceKey(era, season);
  const [data, setData] = useState<GameDayData | null>(cache[key] ?? null);
  useEffect(() => {
    if (cache[key]) {
      setData(cache[key]);
      return;
    }
    const load = SOURCES[key];
    if (!load) {
      setData(null);
      return;
    }
    let alive = true;
    load().then((m) => {
      cache[key] = m.default as GameDayData;
      if (alive) setData(cache[key]);
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return data;
}

/** Same normalisation as scripts/build-game-day.mjs. */
export const normName = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** App names that Wikipedia spells differently. */
const ALIASES: Record<string, string> = {
  'armon gilliam': 'armen gilliam',
  'tiny archibald': 'nate archibald',
  'enes freedom': 'enes kanter',
  'ron artest': 'metta world peace',
};

/** Without spaces nor «Jr.»: "J.J. Hickson" = "JJ Hickson", "Mike Dunleavy" = "Mike Dunleavy Jr.". */
const squash = (key: string) => key.replace(/ (jr|sr|ii|iii|iv)$/, '').replace(/ /g, '');
const looseKeys = new WeakMap<GameDayData, Map<string, string>>();
function looseKey(data: GameDayData, key: string): string {
  let index = looseKeys.get(data);
  if (!index) {
    index = new Map();
    // Who played that season goes first, and in each list, who has the exact name.
    for (const k of [...Object.keys(data.previous ?? {}), ...Object.keys(data.players)]) index.set(squash(k), k);
    looseKeys.set(data, index);
  }
  return index.get(squash(key)) ?? '';
}

/** Season the averages belong to: the one played, or the last one finished while it is in progress. */
export function statsSeason(data: GameDayData): SeasonId {
  if (!data.rookies) return data.season;
  const start = Number(data.season.slice(0, 4)) - 1;
  return `${start}-${String(start + 1).slice(2)}` as SeasonId;
}

export interface PlayerProfile {
  player: Player;
  /** Estimated OVR, or the one the user typed from their 2K. */
  ovr: number;
  ovrFromUser: boolean;
  pts: number;
  ftp: number;
  fta: number;
  /** Rebounds and assists per game (real season averages). */
  reb: number;
  ast: number;
  scores: Record<Skill, number>;
  /** Strengths, best first. */
  strengths: Skill[];
  poorFreeThrows: boolean;
  /** No stats that season nor in the seasons before. */
  noData: boolean;
  /** Stats from an earlier season (the player did not play this one in real life). */
  fromSeason?: SeasonId;
  /** Starts in place of this injured teammate (noted by you in the roster). */
  replaces?: Player;
  /** Position he plays in your save's starting five (read from a photo), when there is one. */
  slot?: Player['pos'];
}

export function profileOf(player: Player, data: GameDayData, ovrOverrides: Record<string, number>): PlayerProfile {
  const byName = normName(player.name);
  const keys = [byName, ALIASES[byName] ?? '', player.id.replace(/-/g, ' '), looseKey(data, byName)];
  const current = keys.map((k) => data.players[k]).find(Boolean);
  // Not in that season (you kept a player who retired or sat out in real life): last season played.
  const older = current ? undefined : keys.map((k) => data.previous?.[k]).find(Boolean);
  const row: Row | undefined = current ?? (older ? (older.slice(1) as Row) : undefined);
  const scores = Object.fromEntries(SKILLS.map((k, i) => [k, row ? row[4 + i] : 0])) as Record<Skill, number>;
  // "Scorer" only for real go-to scorers (20+ points a game).
  const strengths = SKILLS.filter((k) => scores[k] >= STRENGTH_MIN && (k !== 'score' || (row?.[1] ?? 0) >= 20)).sort(
    (a, b) => (b === 'score' ? 1 : 0) - (a === 'score' ? 1 : 0) || scores[b] - scores[a]
  );
  const user = ovrOverrides[player.id];
  return {
    player,
    ovr: user ?? row?.[0] ?? data.rookies?.[byName] ?? 60,
    ovrFromUser: user !== undefined,
    pts: row?.[1] ?? 0,
    ftp: row?.[2] ?? 0,
    fta: row?.[3] ?? 0,
    reb: row?.[4 + SKILLS.length] ?? 0,
    ast: row?.[5 + SKILLS.length] ?? 0,
    scores,
    strengths,
    poorFreeThrows: Boolean(row && row[3] >= 1.5 && row[2] < POOR_FT),
    noData: !row,
    fromSeason: older && older[0] !== statsSeason(data) ? older[0] : undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Star duel: the best player of each starting five, face to face      */
/* ------------------------------------------------------------------ */

/** The team's star: best OVR among the starters (points break ties). */
export function starOf(five: PlayerProfile[]): PlayerProfile | undefined {
  return [...five].filter((p) => !p.noData).sort((a, b) => b.ovr - a.ovr || b.pts - a.pts)[0];
}

/** Skills compared in the duel, in display order. */
export const DUEL_SKILLS: Skill[] = ['score', 'paint', 'mid', 'three', 'reb', 'ast', 'blk', 'stl', 'def'];

export interface StarDuel {
  mine: PlayerProfile;
  theirs: PlayerProfile;
  /** Skills where at least one of the two shows something (both under 5 are left out). */
  rows: { skill: Skill; a: number; b: number }[];
  /** Skills won by each (a gap of 5 or less is a draw). */
  wins: [number, number];
  /** The rival star's biggest edge over yours, to plan for it. */
  danger?: Skill;
  /** Your star's biggest edge, to attack with it. */
  edge?: Skill;
}

export function starDuel(mine: PlayerProfile[], theirs: PlayerProfile[]): StarDuel | null {
  const a = starOf(mine);
  const b = starOf(theirs);
  if (!a || !b) return null;
  return pairDuel(a, b);
}

/** Two players face to face, skill by skill (the star duel, or a matchup by position). */
export function pairDuel(a: PlayerProfile, b: PlayerProfile): StarDuel {
  const rows = DUEL_SKILLS.map((skill) => ({ skill, a: a.scores[skill], b: b.scores[skill] })).filter((r) => r.a >= 5 || r.b >= 5);
  const gap = (r: { a: number; b: number }) => r.a - r.b;
  const byGap = [...rows].sort((x, y) => gap(x) - gap(y));
  const danger = byGap[0] && gap(byGap[0]) <= -15 ? byGap[0].skill : undefined;
  const top = byGap[byGap.length - 1];
  const edge = top && gap(top) >= 15 ? top.skill : undefined;
  return {
    mine: a,
    theirs: b,
    rows,
    wins: [rows.filter((r) => gap(r) > 5).length, rows.filter((r) => gap(r) < -5).length],
    danger,
    edge,
  };
}

/** What to do about the rival star's best edge. */
export const DANGER_TIP: Record<Skill, string> = {
  score: '{name} is their scorer: put your best defender on him.',
  paint: '{name} rules the paint: deny him the post and send help.',
  mid: '{name} lives in the mid-range: take away the pull-up jumper.',
  three: '{name} punishes from three: close out on every shot.',
  reb: '{name} owns the glass: box out on every shot.',
  ast: '{name} runs their offense: trap him to cut off the pass.',
  blk: '{name} protects the rim: pull him out with mid-range shots.',
  stl: '{name} jumps passing lanes: move the ball with care.',
  def: '{name} defends hard: move the ball, no long one-on-ones.',
};

/** How to use your star's best edge. */
export const EDGE_TIP: Record<Skill, string> = {
  score: 'Feed {name}: he outscores his rival.',
  paint: 'Attack the rim with {name}.',
  mid: 'Get {name} his mid-range shots.',
  three: 'Find {name} open from three.',
  reb: '{name} can win the boards: crash the glass.',
  ast: 'Run the offense through {name}.',
  blk: '{name} owns the rim on defense.',
  stl: '{name} can force turnovers: press the ball.',
  def: 'Put {name} on their best scorer.',
};

const POS_RANK: Record<Player['pos'], number> = { PG: 0, SG: 1, SF: 2, PF: 3, C: 4 };

/**
 * The team's starting five in your save: its 2K starters still on the team, completed with the
 * best remaining players (by OVR) when trades took some away. Ordered PG → C.
 */
export function startingFive(
  snap: TeamRosterSnapshot | undefined,
  data: GameDayData,
  ovrOverrides: Record<string, number>,
  injured: Record<string, Injury> = {},
  lineup?: Lineup
): PlayerProfile[] {
  if (!snap) return [];
  const team = snap.team.id;
  const out = (id: string) => injured[id]?.team === team;
  const all = snap.activePlayers.filter((e) => !out(e.player.id)).map((e) => profileOf(e.player, data, ovrOverrides));
  if (lineup) return lineupFive(snap, all, lineup, injured);
  // Your save's roster rules: a starter you kept (e.g. a retirement you skipped) still starts.
  const five = all.filter((p) => p.player.isStarter).slice(0, 5);
  // Injured starters: the teammate you picked takes their place (no OVR change, just who starts).
  for (const e of snap.activePlayers) {
    if (!out(e.player.id) || !e.player.isStarter || five.length >= 5) continue;
    const sub = all.find((p) => p.player.id === injured[e.player.id].sub && !five.includes(p));
    if (sub) five.push({ ...sub, replaces: e.player });
  }
  const taken = new Set(five.map((p) => p.player.id));
  const rest = all.filter((p) => !taken.has(p.player.id)).sort((a, b) => b.ovr - a.ovr);
  while (five.length < 5 && rest.length) {
    // Prefer someone for the missing position.
    const missing = (['PG', 'SG', 'SF', 'PF', 'C'] as const).find((pos) => !five.some((p) => p.player.pos === pos));
    const idx = Math.max(0, rest.findIndex((p) => p.player.pos === missing));
    five.push(rest.splice(idx, 1)[0]);
  }
  return five.sort((a, b) => POS_RANK[a.player.pos] - POS_RANK[b.player.pos]);
}

const SLOT_ORDER = ['PG', 'SG', 'SF', 'PF', 'C'] as const;

/** The five read from your save, in its positions (injured: their sub; gone or empty: the best left). */
function lineupFive(snap: TeamRosterSnapshot, all: PlayerProfile[], lineup: Lineup, injured: Record<string, Injury>): PlayerProfile[] {
  const team = snap.team.id;
  const slots: (PlayerProfile | undefined)[] = SLOT_ORDER.map((_, i) => all.find((p) => p.player.id === lineup.ids[i]));
  const used = () => new Set(slots.filter(Boolean).map((p) => p!.player.id));
  SLOT_ORDER.forEach((_, i) => {
    const id = lineup.ids[i];
    if (slots[i] || !id || injured[id]?.team !== team) return;
    const sub = all.find((p) => p.player.id === injured[id].sub && !used().has(p.player.id));
    const player = snap.activePlayers.find((e) => e.player.id === id)?.player;
    if (sub && player) slots[i] = { ...sub, replaces: player };
  });
  SLOT_ORDER.forEach((pos, i) => {
    if (slots[i]) return;
    const taken = used();
    const rest = all.filter((p) => !taken.has(p.player.id)).sort((a, b) => b.ovr - a.ovr);
    slots[i] = rest.find((p) => p.player.pos === pos) ?? rest[0];
  });
  return slots.flatMap((p, i) => (p ? [{ ...p, slot: SLOT_ORDER[i] }] : []));
}

/** Position a starter plays in the five (the one in your save's lineup, else his own). */
export const slotOf = (p: PlayerProfile) => p.slot ?? p.player.pos;

export const teamOvr = (five: PlayerProfile[]) =>
  five.length ? Math.round(five.reduce((s, p) => s + p.ovr, 0) / five.length) : 0;

export const teamDna = (five: PlayerProfile[]) =>
  Object.fromEntries(
    DNA_SKILLS.map((k) => [k, five.length ? Math.round(five.reduce((s, p) => s + p.scores[k], 0) / five.length) : 0])
  ) as Record<Skill, number>;

const lastName = (p: PlayerProfile) => p.player.name.split(' ').slice(1).join(' ') || p.player.name;

export interface GameKey {
  icon: string;
  /** English source text with {vars}, translated with t(). */
  text: string;
  vars: Record<string, string | number>;
}

/** Talking points for the game, from the two starting fives (best first, at most 4). */
export function gameKeys(mine: PlayerProfile[], theirs: PlayerProfile[]): GameKey[] {
  if (mine.length < 5 || theirs.length < 5) return [];
  const keys: GameKey[] = [];
  const best = (list: PlayerProfile[], k: Skill) => [...list].sort((a, b) => b.scores[k] - a.scores[k])[0];

  // Their inside threat.
  const inside = best(theirs, 'paint');
  if (inside.scores.paint >= 85) {
    const myBig = best(mine, 'blk');
    keys.push({
      icon: '🛡️',
      text: '{name} lives in the paint: wall him off with {mine} and send help.',
      vars: { name: lastName(inside), mine: lastName(myBig) },
    });
  }
  // Their shooter → your best perimeter defender.
  const shooter = [...theirs].sort((a, b) => Math.max(b.scores.three, b.scores.mid) - Math.max(a.scores.three, a.scores.mid))[0];
  if (Math.max(shooter.scores.three, shooter.scores.mid) >= 85) {
    const stopper = [...mine]
      .filter((p) => p.player.pos !== 'C')
      .sort((a, b) => b.scores.def + b.scores.stl - (a.scores.def + a.scores.stl))[0];
    keys.push({
      icon: '🎯',
      text: shooter.scores.three >= shooter.scores.mid
        ? '{name} is their shooter: put {mine} on him and close out on threes.'
        : '{name} kills you from mid-range: put {mine} on him.',
      vars: { name: lastName(shooter), mine: lastName(stopper) },
    });
  }
  // Biggest OVR edge for you, position by position.
  const edges = mine.map((p, i) => ({ p, q: theirs[i], d: p.ovr - theirs[i].ovr })).sort((a, b) => b.d - a.d);
  if (edges[0].d >= 5) {
    keys.push({
      icon: '🔥',
      text: 'Attack the {pos} matchup: {mine} ({a}) against {name} ({b}).',
      vars: { pos: slotOf(edges[0].p), mine: lastName(edges[0].p), a: edges[0].p.ovr, name: lastName(edges[0].q), b: edges[0].q.ovr },
    });
  }
  // Rebounding battle.
  const myReb = best(mine, 'reb');
  const theirReb = best(theirs, 'reb');
  if (theirReb.scores.reb >= 85 && keys.length < 4) {
    keys.push({
      icon: '💪',
      text: myReb.scores.reb >= 85
        ? '{mine} vs {name} is the rebounding battle: box out on every shot.'
        : '{name} owns the boards: box out and crash with your forwards.',
      vars: { mine: lastName(myReb), name: lastName(theirReb) },
    });
  }
  // Free throws.
  const hack = theirs.filter((p) => p.poorFreeThrows).sort((a, b) => a.ftp - b.ftp)[0];
  if (hack && keys.length < 4) {
    keys.push({
      icon: '🧠',
      text: '{name} shoots {pct}% from the line: foul him late in close games.',
      vars: { name: lastName(hack), pct: Math.round(hack.ftp * 100) },
    });
  }
  const mineBad = mine.filter((p) => p.poorFreeThrows).sort((a, b) => a.ftp - b.ftp)[0];
  if (mineBad && keys.length < 4) {
    keys.push({
      icon: '⚠️',
      text: '{name} shoots {pct}% from the line: take him out in tight finishes.',
      vars: { name: lastName(mineBad), pct: Math.round(mineBad.ftp * 100) },
    });
  }
  return keys.slice(0, 4);
}

/* ------------------------------------------------------------------ */
/* Saved choices: your schedule (games by day) and OVRs typed from 2K  */
/* ------------------------------------------------------------------ */

export interface Game {
  rival: string;
  away?: boolean;
  /** Result once played: W (win) or L (loss). */
  result?: 'W' | 'L';
  /** Final score, when noted: [your points, rival's points]. */
  score?: [number, number];
  /** Team stats from the end of the game, yours first. */
  stats?: GameStats;
  /** The quarters and the best players, when the stats come from the Box Score. */
  box?: GameBox;
}

/** The stats of a game stay when its result is noted again, against the same rival. */
const keepStats = (game: Game, old: Game | undefined): Game =>
  old?.stats && !game.stats && game.result && old.rival === game.rival ? { ...game, stats: old.stats, ...(old.box ? { box: old.box } : {}) } : game;

/** What you note for one team: your games, your W-L and whether its real schedule was loaded. */
interface TeamSaved {
  /** Your games by day (YYYY-MM-DD). */
  games: Record<string, Game>;
  /** Your team's W-L typed by hand, by season (when you have not noted every game). */
  records: Record<string, Record_>;
  /** Team whose real schedule was loaded on its own, by season (so it loads only once). */
  seeded: Record<string, string>;
}

/** What Game Day shows for the team you play with, plus the OVR you typed (shared by all teams). */
interface Saved extends TeamSaved {
  /** OVR typed by the user from their 2K, by player id. */
  ovr: Record<string, number>;
}

/** An injury you noted in the roster: the player's team and who starts in their place. */
export interface Injury {
  team: string;
  /** Teammate who moves into the starting five (only for injured starters). */
  sub?: string;
}

/**
 * A team's starting five as your save shows it (read from a photo of the lineups before a game):
 * player ids by position PG, SG, SF, PF, C ('' = not set). Only for its season.
 */
export interface Lineup {
  ids: string[];
  season: SeasonId;
  /** Day of your save when it was read (YYYY-MM-DD). */
  day?: string;
}

/** A contract you typed from your 2K, for the signings advisor. */
export interface Contract {
  /** Millions of dollars a year. */
  salary?: number;
  /** Year its last season ends in (1993 = through 1992–93), so it runs down on its own. */
  until?: number;
}

/** Stored per era: the calendar of each team you played with, so changing team starts a clean one. */
interface Stored {
  ovr: Record<string, number>;
  teams: Record<string, TeamSaved>;
  /** Injured players by id (any team). */
  injured?: Record<string, Injury>;
  /** Starting fives from your save, by team. */
  lineups?: Record<string, Lineup>;
  /** Salaries and years you typed, by player id. */
  contracts?: Record<string, Contract>;
}

export interface Record_ {
  w: number;
  l: number;
  /** W-L of the games you had noted when you typed it: results noted later are added on top. */
  base?: { w: number; l: number };
}

/** Your W-L: the one you typed plus the results noted since, else just the noted games. */
export function totalRecord(manual: Record_ | undefined, noted: { w: number; l: number }) {
  if (!manual) return noted;
  if (!manual.base) return { w: manual.w, l: manual.l };
  return {
    w: Math.max(0, manual.w + noted.w - manual.base.w),
    l: Math.max(0, manual.l + noted.l - manual.base.l),
  };
}

const EMPTY_TEAM: TeamSaved = { games: {}, records: {}, seeded: {} };
const EMPTY: Stored = { ovr: {}, teams: {} };
const storeKey = (era: EraId) => `ui-game-day-${era}`;
const listeners = new Set<() => void>();
const snapshots: Record<string, Stored> = {};

function read(era: EraId): Stored {
  if (snapshots[era]) return snapshots[era];
  try {
    const parsed = JSON.parse(localStorage.getItem(storeKey(era)) ?? 'null') as
      | (Partial<TeamSaved> & Partial<Stored> & { rivals?: Record<string, string> })
      | null;
    const teams: Record<string, TeamSaved> = { ...(parsed?.teams ?? {}) };
    if (!parsed?.teams) {
      // Before, one calendar per era: it belongs to the team you were playing with.
      const games: Record<string, Game> = { ...(parsed?.games ?? {}) };
      // First version saved only a rival per day: keep those as home games.
      for (const [day, rival] of Object.entries(parsed?.rivals ?? {})) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && !games[day]) games[day] = { rival };
      }
      const owner = localStorage.getItem(`ui-my-team-${era}`) || Object.values(parsed?.seeded ?? {}).pop() || '';
      if (Object.keys(games).length || Object.keys(parsed?.records ?? {}).length || Object.keys(parsed?.seeded ?? {}).length) {
        teams[owner] = { games, records: parsed?.records ?? {}, seeded: parsed?.seeded ?? {} };
      }
      // Save the move now, so changing team before any new note does not hand it to the new team.
      if (parsed) localStorage.setItem(storeKey(era), JSON.stringify({ ovr: parsed.ovr ?? {}, teams }));
    }
    snapshots[era] = { ovr: parsed?.ovr ?? {}, teams, injured: parsed?.injured ?? {}, lineups: parsed?.lineups ?? {}, contracts: parsed?.contracts ?? {} };
  } catch {
    snapshots[era] = EMPTY;
  }
  return snapshots[era];
}

function write(era: EraId, next: Stored) {
  snapshots[era] = next;
  try {
    localStorage.setItem(storeKey(era), JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

/** Erases every Game Day note of the era: games, results, W-L and the OVR you noted. */
export function clearGameDaySaved(era: EraId) {
  try {
    localStorage.removeItem(storeKey(era));
  } catch {
    /* ignore */
  }
  snapshots[era] = EMPTY;
  listeners.forEach((l) => l());
}

/** Everything Game Day keeps for the era (all teams' games and results, and your OVRs), for a full backup. */
export function gameDayBackup(era: EraId): Stored | null {
  const stored = read(era);
  return Object.keys(stored.teams).length ||
    Object.keys(stored.ovr).length ||
    Object.keys(stored.injured ?? {}).length ||
    Object.keys(stored.lineups ?? {}).length ||
    Object.keys(stored.contracts ?? {}).length
    ? stored
    : null;
}

/** Restores a full backup of Game Day (replaces what the era had). Returns false if it does not look like one. */
export function restoreGameDayBackup(era: EraId, input: unknown): boolean {
  if (!input || typeof input !== 'object') return false;
  const raw = input as Partial<Stored>;
  if (!raw.teams || typeof raw.teams !== 'object') return false;
  const teams: Record<string, TeamSaved> = {};
  for (const [id, tm] of Object.entries(raw.teams)) {
    if (!tm || typeof tm !== 'object') continue;
    teams[id] = {
      games: tm.games && typeof tm.games === 'object' ? tm.games : {},
      records: tm.records && typeof tm.records === 'object' ? tm.records : {},
      seeded: tm.seeded && typeof tm.seeded === 'object' ? tm.seeded : {},
    };
  }
  const injured: Record<string, Injury> = {};
  for (const [id, inj] of Object.entries(raw.injured && typeof raw.injured === 'object' ? raw.injured : {})) {
    if (inj && typeof inj === 'object' && typeof inj.team === 'string')
      injured[id] = typeof inj.sub === 'string' ? { team: inj.team, sub: inj.sub } : { team: inj.team };
  }
  const lineups: Record<string, Lineup> = {};
  for (const [id, l] of Object.entries(raw.lineups && typeof raw.lineups === 'object' ? raw.lineups : {})) {
    if (l && typeof l === 'object' && Array.isArray(l.ids) && typeof l.season === 'string')
      lineups[id] = { ids: l.ids.slice(0, 5).map((x) => (typeof x === 'string' ? x : '')), season: l.season, ...(typeof l.day === 'string' ? { day: l.day } : {}) };
  }
  const contracts: Record<string, Contract> = {};
  for (const [id, c] of Object.entries(raw.contracts && typeof raw.contracts === 'object' ? raw.contracts : {})) {
    if (c && typeof c === 'object')
      contracts[id] = { ...(Number.isFinite(c.salary) ? { salary: c.salary } : {}), ...(Number.isFinite(c.until) ? { until: c.until } : {}) };
  }
  write(era, { ovr: raw.ovr && typeof raw.ovr === 'object' ? raw.ovr : {}, teams, injured, lineups, contracts });
  return true;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const views = new WeakMap<Stored, Map<string, Saved>>();
/** The saved data of one team, as a stable object (same input → same object, for useSyncExternalStore). */
function viewOf(stored: Stored, team: string): Saved {
  let byTeam = views.get(stored);
  if (!byTeam) views.set(stored, (byTeam = new Map()));
  let v = byTeam.get(team);
  if (!v) byTeam.set(team, (v = { ...(stored.teams[team] ?? EMPTY_TEAM), ovr: stored.ovr }));
  return v;
}

const NO_INJURIES: Record<string, Injury> = {};

/** Injured players of the era (noted in the roster) and how to note or clear one. */
export function useInjuries(era: EraId) {
  const injured = useSyncExternalStore(subscribe, () => read(era).injured ?? NO_INJURIES, () => NO_INJURIES);
  const put = (next: Record<string, Injury>) => write(era, { ...read(era), injured: next });
  return {
    injured,
    /** Notes a player as injured (with who starts instead), or clears it with null. */
    setInjury: (playerId: string, injury: Injury | null) => {
      const next = { ...(read(era).injured ?? {}) };
      if (injury) next[playerId] = injury;
      else delete next[playerId];
      // Nobody keeps covering for a player who is back.
      for (const [id, inj] of Object.entries(next)) if (inj.sub === playerId) next[id] = { team: inj.team };
      put(next);
    },
  };
}

const NO_CONTRACTS: Record<string, Contract> = {};
const NO_OVR: Record<string, number> = {};

/** What you typed from your 2K about any player (OVR, salary, years), and how to save it all at once. */
export function usePlayerNotes(era: EraId) {
  const ovr = useSyncExternalStore(subscribe, () => read(era).ovr, () => NO_OVR);
  const contracts = useSyncExternalStore(subscribe, () => read(era).contracts ?? NO_CONTRACTS, () => NO_CONTRACTS);
  return {
    ovr,
    contracts,
    /** Null or an empty contract goes back to the estimate. */
    savePlayer: (playerId: string, value: number | null, contract: Contract) => {
      const stored = read(era);
      const ovrs = { ...stored.ovr };
      if (value === null) delete ovrs[playerId];
      else ovrs[playerId] = Math.max(40, Math.min(99, Math.round(value)));
      const next = { ...(stored.contracts ?? {}) };
      if (contract.salary === undefined && contract.until === undefined) delete next[playerId];
      else next[playerId] = contract;
      write(era, { ...stored, ovr: ovrs, contracts: next });
    },
  };
}

const NO_LINEUPS: Record<string, Lineup> = {};

/** Starting fives you read from photos of your save, and how to save or drop them. */
export function useLineups(era: EraId) {
  const lineups = useSyncExternalStore(subscribe, () => read(era).lineups ?? NO_LINEUPS, () => NO_LINEUPS);
  return {
    lineups,
    /** Saves the starting fives (by team) and the OVRs read with them, all at once. */
    applyLineups: (next: Record<string, Lineup>, ovr: Record<string, number>) => {
      const stored = read(era);
      const ovrs = { ...stored.ovr };
      for (const [id, v] of Object.entries(ovr)) ovrs[id] = Math.max(40, Math.min(99, Math.round(v)));
      write(era, { ...stored, ovr: ovrs, lineups: { ...(stored.lineups ?? {}), ...next } });
    },
    /** Back to the automatic starting five for that team. */
    clearLineup: (team: string) => {
      const stored = read(era);
      const lineups = { ...(stored.lineups ?? {}) };
      delete lineups[team];
      write(era, { ...stored, lineups });
    },
  };
}

/** The team's lineup from your save, when it is for this season. */
export const lineupFor = (lineups: Record<string, Lineup>, team: string | null | undefined, season: SeasonId) =>
  team && lineups[team]?.season === season ? lineups[team] : undefined;

/** The games you noted for a team (with their results), read outside React (e.g. when saving the standings). */
export const notedGamesOf = (era: EraId, team: string): Record<string, Game> => read(era).teams[team]?.games ?? EMPTY_TEAM.games;

/** The W-L you typed by hand for a team that season, if any. */
export const typedRecordOf = (era: EraId, team: string, season: SeasonId): Record_ | undefined => read(era).teams[team]?.records[season];

/** The starting five you read from a photo that season, if any. */
export const savedLineupOf = (era: EraId, team: string, season: SeasonId): Lineup | undefined => {
  const l = read(era).lineups?.[team];
  return l?.season === season ? l : undefined;
};

export const subscribeGameDay = subscribe;

/** Game Day data of the team you play with in the era (team '' = none picked). */
export function useGameDaySaved(era: EraId, team: string) {
  const saved = useSyncExternalStore(subscribe, () => viewOf(read(era), team), () => viewOf(EMPTY, team));
  const mine = () => read(era).teams[team] ?? EMPTY_TEAM;
  const put = (patch: Partial<TeamSaved>) => {
    const stored = read(era);
    write(era, { ...stored, teams: { ...stored.teams, [team]: { ...mine(), ...patch } } });
  };
  return {
    saved,
    /** Adds many games at once; with no result in the import, keeps the one already noted for the same rival. */
    importGames: (list: [string, Game][]) => {
      const games = { ...mine().games };
      for (const [day, g] of list) {
        const old = games[day];
        games[day] = old && old.rival === g.rival && !g.result ? { ...old, away: g.away } : keepStats(g, old);
      }
      put({ games });
    },
    /**
     * Loads a schedule for the season between from and to: drops the games there with no result
     * that are not in it, then imports it (results already noted for the same rival are kept).
     */
    loadSchedule: (season: SeasonId, teamId: string, list: [string, Game][], from: string, to: string) => {
      const keep = new Set(list.map(([d]) => d));
      const games: Record<string, Game> = {};
      for (const [day, g] of Object.entries(mine().games)) {
        if (day >= from && day <= to && !g.result && !keep.has(day)) continue;
        games[day] = g;
      }
      for (const [day, g] of list) {
        if (day < from || day > to) continue;
        const old = games[day];
        games[day] = old && old.rival === g.rival ? { ...old, away: g.away } : g;
      }
      put({ games, seeded: { ...mine().seeded, [season]: teamId } });
    },
    setGame: (day: string, game: Game | null) => {
      const games = { ...mine().games };
      if (game) games[day] = keepStats(game, games[day]);
      else delete games[day];
      put({ games });
    },
    /** Notes the team stats of a game already in the calendar, or takes them out with null. */
    setStats: (day: string, stats: GameStats | null, box?: GameBox) => {
      const { stats: _old, box: _box, ...game } = mine().games[day] ?? {};
      if (!game.rival) return;
      put({ games: { ...mine().games, [day]: { ...(game as Game), ...(stats ? { stats, ...(box ? { box } : {}) } : {}) } } });
    },
    setRecord: (season: SeasonId, rec: { w: number; l: number } | null, noted: { w: number; l: number }) => {
      const records = { ...mine().records };
      if (rec) records[season] = { w: Math.max(0, Math.round(rec.w)), l: Math.max(0, Math.round(rec.l)), base: { ...noted } };
      else delete records[season];
      put({ records });
    },
    setOvr: (playerId: string, value: number | null) => {
      const stored = read(era);
      const ovr = { ...stored.ovr };
      if (value === null) delete ovr[playerId];
      else ovr[playerId] = Math.max(40, Math.min(99, Math.round(value)));
      write(era, { ...stored, ovr });
    },
  };
}

/** Games of the season, by day, sorted. */
export function seasonGames(games: Record<string, Game>, from: string, to: string) {
  return Object.entries(games)
    .filter(([d]) => d >= from && d <= to)
    .sort(([a], [b]) => a.localeCompare(b));
}

/**
 * Reads a pasted schedule, one game per line: `1992-01-21 PHX` (home),
 * `1992-01-22 @CHA` (away), optionally with the result and score:
 * `1991-11-01 PHI L 90-111` (your points first). Blank lines and lines
 * starting with # are skipped.
 */
export function parseSchedule(text: string, teamIds: Set<string>, from: string, to: string) {
  const games: [string, Game][] = [];
  const bad: string[] = [];
  const re = /^(\d{4}-\d{2}-\d{2})\s+(vs\.?\s+|@\s*)?([A-Za-z]{2,3})(?:\s+([WLGP]))?(?:\s+(\d{1,3})\s*[-–]\s*(\d{1,3}))?\s*$/i;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(re);
    const day = m?.[1];
    const rival = m?.[3].toUpperCase();
    if (!m || !day || !rival || !teamIds.has(rival) || day < from || day > to) {
      bad.push(line);
      continue;
    }
    const game: Game = { rival };
    if ((m[2] ?? '').trim().startsWith('@')) game.away = true;
    const letter = m[4]?.toUpperCase();
    if (letter) game.result = letter === 'W' || letter === 'G' ? 'W' : 'L';
    if (m[5] && m[6] && m[5] !== m[6]) {
      game.score = [Number(m[5]), Number(m[6])];
      game.result = game.score[0] > game.score[1] ? 'W' : 'L';
    }
    games.push([day, game]);
  }
  return { games, bad };
}

/**
 * Your games as text in the format «Paste a schedule» reads (one per line, @ when away,
 * result and score when noted), to send them to another device.
 */
export function scheduleText(list: [string, Game][], header: string[]) {
  const lines = header.map((h) => `# ${h}`);
  for (const [day, g] of list) {
    let line = `${day} ${g.away ? '@' : ''}${g.rival}`;
    if (g.result) line += ` ${g.result}`;
    if (g.score) line += ` ${g.score[0]}-${g.score[1]}`;
    lines.push(line);
  }
  return lines.join('\n') + '\n';
}

/** Wins and losses from the results you noted. */
export function record(list: [string, Game][]) {
  return {
    w: list.filter(([, g]) => g.result === 'W').length,
    l: list.filter(([, g]) => g.result === 'L').length,
  };
}

/** Drops what was read from localStorage, after a save from another device was written there. */
export function forgetGameDayCache(era: EraId) {
  delete snapshots[era];
  listeners.forEach((l) => l());
}
