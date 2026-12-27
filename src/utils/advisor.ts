import { useEffect, useState } from 'react';
import { FREE_AGENT_ID, HISTORICAL_RETIREMENTS, HISTORICAL_SIGNINGS, SEASONS } from '../data/era';
import type { EraId } from '../data/eras';
import { getPlayerHonor } from '../data/playerHonors';
import type { FreeAgentEntry, LeagueLedgerState, Player, SeasonId, TeamRosterSnapshot } from '../types/nba';
import type { Contract } from './gameDay';
import { isTeamActiveInSeason, teamAlignment } from './rosterEngine';
import type { WL } from './standings';

/**
 * The signings advisor (Trades → Advisor): which positions of your five to improve first, whom to
 * go after (free agents and trades), what to offer for each, whom to sell and whose contract to
 * renew. Same idea as the advisor of the baseball app, with basketball's rules: five starters,
 * players who cover the next position, a salary cap and salaries that must match in a trade.
 *
 * It works on the live rosters of your save. OVR, age and real-life ceiling come from
 * src/data/advisor (scripts/build-advisor.ts) and what you type from your 2K wins over them.
 * Prices and salaries are estimates: the game has the last word.
 */

export type Pos = Player['pos'];
export const POSITIONS: Pos[] = ['PG', 'SG', 'SF', 'PF', 'C'];
export type Strategy = 'win' | 'balanced' | 'rebuild';
export const STRATEGIES: Strategy[] = ['win', 'balanced', 'rebuild'];
export type Direction = 'contending' | 'middle' | 'rebuilding';

/** Text to translate: English source with {vars}. `money` is millions, formatted by the view. */
export interface Note {
  text: string;
  vars?: Record<string, string | number>;
  tone?: 'good' | 'bad';
}

/** A player as the advisor sees him this season. */
export interface Rated {
  player: Player;
  ovr: number;
  /** The OVR was typed by you (or read from a photo of your 2K). */
  ovrFromUser: boolean;
  /** No data at all: the OVR is a guess for a deep-bench player. */
  unknown: boolean;
  /** Best OVR he reached in real life in the next five seasons (or a guess by age). */
  ceiling: number;
  /** 0 = unknown */
  age: number;
  /** Millions of dollars a year. */
  salary: number;
  salaryFromUser: boolean;
  /** Seasons left with this one, only if you typed it. */
  yearsLeft?: number;
}

export interface AdvisorData {
  seasons: SeasonId[];
  players: Record<string, number[]>;
}

const LOAD: Record<EraId, () => Promise<{ default: unknown }>> = {
  magic: () => import('../data/advisor/magic.json'),
  jordan: () => import('../data/advisor/jordan.json'),
  kobe: () => import('../data/advisor/kobe.json'),
  lebron: () => import('../data/advisor/lebron.json'),
  steph: () => import('../data/advisor/steph.json'),
  modern: () => import('../data/advisor/modern.json'),
};
const cache: Partial<Record<EraId, AdvisorData>> = {};

export function useAdvisorData(era: EraId): { data: AdvisorData | null; failed: boolean } {
  const [data, setData] = useState<AdvisorData | null>(cache[era] ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (cache[era]) return setData(cache[era]!);
    let alive = true;
    LOAD[era]()
      .then((m) => {
        cache[era] = m.default as AdvisorData;
        if (alive) setData(cache[era]!);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [era]);
  return { data, failed };
}

/* ------------------------------------------------------------------ */
/* Salaries                                                            */
/* ------------------------------------------------------------------ */

/** Salary cap by the year the season starts, in millions (Wikipedia, «NBA salary cap»; 2026: NBA). */
const CAP: Record<number, number> = {
  1984: 3.6, 1985: 4.233, 1986: 4.945, 1987: 6.164, 1988: 7.232, 1989: 9.802, 1990: 11.871, 1991: 12.5,
  1992: 14, 1993: 15.175, 1994: 15.964, 1995: 23, 1996: 24.363, 1997: 26.9, 1998: 30, 1999: 34,
  2000: 35.5, 2001: 42.5, 2002: 40.271, 2003: 43.84, 2004: 43.87, 2005: 49.5, 2006: 53.135, 2007: 55.63,
  2008: 58.68, 2009: 57.7, 2010: 58.044, 2011: 58.044, 2012: 58.044, 2013: 58.679, 2014: 63.065, 2015: 70,
  2016: 94.143, 2017: 99.093, 2018: 101.869, 2019: 109.14, 2020: 109.14, 2021: 112.414, 2022: 123.655,
  2023: 136.021, 2024: 140.588, 2025: 154.647, 2026: 164.961,
};
const startYear = (season: SeasonId) => Number(season.slice(0, 4));
/** The year a season ends in: how a contract you type is kept, so it runs down season by season. */
export const endYear = (season: SeasonId) => startYear(season) + 1;
/** Null in 1983–84: the cap came a year later. */
export const capOf = (season: SeasonId): number | null => CAP[startYear(season)] ?? null;

/** Share of the cap a player of that OVR is paid, joined by straight lines. */
const PAY: [ovr: number, share: number][] = [[66, 0.012], [72, 0.03], [76, 0.07], [80, 0.13], [85, 0.21], [90, 0.29], [96, 0.34]];
function payShare(ovr: number) {
  if (ovr <= PAY[0][0]) return PAY[0][1];
  for (let i = 1; i < PAY.length; i++) {
    const [b, y] = PAY[i];
    const [a, x] = PAY[i - 1];
    if (ovr <= b) return x + ((y - x) * (ovr - a)) / (b - a);
  }
  return PAY[PAY.length - 1][1];
}

/** What he is worth a year on the market, in millions. */
export function fairSalary(r: Pick<Rated, 'ovr' | 'age'>, season: SeasonId): number {
  const cap = capOf(season) ?? 3.6;
  return payShare(r.ovr - (r.age >= 34 ? 3 : 0)) * cap;
}
/** What he probably earns now: since the 1995 rookie scale, the first contract of a youngster is cheap. */
function likelySalary(r: Pick<Rated, 'ovr' | 'age'>, season: SeasonId): number {
  const fair = fairSalary(r, season);
  return startYear(season) >= 1995 && r.age > 0 && r.age < 23 ? Math.min(fair, 0.07 * (capOf(season) ?? 3.6)) : fair;
}

/** Over the cap, a team takes back up to 125% of what it sends (a bit more room for estimated salaries). */
function salariesMatch(give: Rated[], get: Rated[], season: SeasonId): boolean {
  const cap = capOf(season);
  if (cap === null) return true;
  const sum = (l: Rated[]) => l.reduce((s, r) => s + r.salary, 0);
  const slack = cap * ([...give, ...get].every((r) => r.salaryFromUser) ? 0.002 : 0.015);
  const a = sum(give);
  const b = sum(get);
  return b <= a * 1.25 + slack && a <= b * 1.25 + slack;
}

/* ------------------------------------------------------------------ */
/* Rating players                                                      */
/* ------------------------------------------------------------------ */

const DEEP_BENCH = 68;

export interface RateInput {
  data: AdvisorData;
  season: SeasonId;
  ovr: Record<string, number>;
  contracts: Record<string, Contract>;
}

/** Age in the middle of that season (0 = unknown). */
export function ageIn(data: AdvisorData, playerId: string, season: SeasonId): number {
  const born = data.players[playerId]?.[0];
  return born ? Math.floor(startYear(season) + 0.85 - born) : 0;
}

export function rate(player: Player, { data, season, ovr: typed, contracts }: RateInput): Rated {
  const row = data.players[player.id];
  const code = row?.[1 + data.seasons.indexOf(season)] ?? 0;
  const est = Math.floor(code / 100);
  const user = typed[player.id];
  const ovr = user ?? (est || DEEP_BENCH);
  const age = ageIn(data, player.id, season);
  // Real life shows how far he got; with no later seasons to look at, youth leaves some room.
  const real = code % 100;
  const byAge = age > 0 && age < 25 ? ovr + Math.round((25 - age) * 1.3) : ovr;
  const last = data.seasons.indexOf(season) === data.seasons.length - 1;
  const ceiling = Math.min(99, Math.max(ovr, last ? Math.max(real, byAge) : real || ovr));
  const c = contracts[player.id];
  const yearsLeft = c?.until !== undefined ? c.until - endYear(season) + 1 : undefined;
  const rated = { player, ovr, ovrFromUser: user !== undefined, unknown: user === undefined && !est, ceiling, age };
  return {
    ...rated,
    salary: c?.salary ?? likelySalary(rated, season),
    salaryFromUser: c?.salary !== undefined,
    yearsLeft: yearsLeft !== undefined && yearsLeft >= 1 ? yearsLeft : undefined,
  };
}

/** His OVR with the coming years in mind, as much as that strategy cares about them. */
export function effectiveOvr(r: Rated, eye: Strategy): number {
  const grow = r.ceiling - r.ovr;
  const past = (from: number, per: number) => (r.age > from ? (r.age - from) * per : 0);
  if (eye === 'win') return r.ovr + Math.min(2, grow * 0.15) - Math.min(4, past(34, 0.7));
  if (eye === 'rebuild') return r.ovr + grow * 0.75 - Math.min(11, past(27, 0.9));
  return r.ovr + grow * 0.45 - Math.min(9, past(30, 0.8));
}

/** Trade value: stars are worth far more than the sum of role players (75 ≈ 13, 80 ≈ 34, 85 ≈ 63, 90 ≈ 100). */
export const tradeValue = (r: Rated, eye: Strategy) => Math.max(0, effectiveOvr(r, eye) - 68) ** 1.8 / 2.6;

const SELLER: Record<Direction, Strategy> = { contending: 'win', middle: 'balanced', rebuilding: 'rebuild' };
/** A first-round pick of yours, for each kind of team. */
const PICK: Record<Direction, number> = { contending: 7, middle: 10, rebuilding: 13 };

/* ------------------------------------------------------------------ */
/* Best five                                                           */
/* ------------------------------------------------------------------ */

const EMPTY_SPOT = 60;
const idx = (p: Pos) => POSITIONS.indexOf(p);
/** OVR lost away from his position: the next one costs little, two away a lot. */
const OFF = [0, 2, 8, 16, 24];
export const offPosition = (own: Pos, slot: Pos) => OFF[Math.abs(idx(own) - idx(slot))];

export interface Five {
  slots: (Rated | undefined)[];
  /** OVR each one gives in that slot. */
  level: number[];
  total: number;
}

/** The five that adds up the most, each one at a position he can play. */
export function bestFive(players: Rated[]): Five {
  const top = [...players].sort((a, b) => b.ovr - a.ovr).slice(0, 11);
  // best[mask] = most OVR filling those slots, adding one player at a time; took[i][mask] = the slot
  // player i fills in it (-1: he is left out). Called thousands of times, so no objects inside.
  const best = new Float64Array(32).fill(-1);
  best[0] = 0;
  const took = new Int8Array(top.length * 32).fill(-1);
  top.forEach((r, i) => {
    const own = idx(r.player.pos);
    for (let mask = 31; mask > 0; mask--) {
      for (let s = 4; s >= 0; s--) {
        if (!(mask & (1 << s))) continue;
        const before = best[mask ^ (1 << s)];
        if (before < 0) continue;
        const v = before + r.ovr - OFF[Math.abs(own - s)];
        if (v > best[mask]) {
          best[mask] = v;
          took[i * 32 + mask] = s;
        }
      }
    }
  });
  let total = -1;
  let full = 0;
  for (let mask = 0; mask < 32; mask++) {
    if (best[mask] < 0) continue;
    let holes = 5;
    for (let s = 0; s < 5; s++) if (mask & (1 << s)) holes--;
    if (best[mask] + holes * EMPTY_SPOT > total) {
      total = best[mask] + holes * EMPTY_SPOT;
      full = mask;
    }
  }
  const slots: (Rated | undefined)[] = Array(5).fill(undefined);
  for (let i = top.length - 1, mask = full; i >= 0; i--) {
    const s = took[i * 32 + mask];
    if (s < 0) continue;
    slots[s] = top[i];
    mask ^= 1 << s;
  }
  const level = slots.map((r, i) => (r ? r.ovr - offPosition(r.player.pos, POSITIONS[i]) : EMPTY_SPOT));
  return { slots, level, total };
}

/** Five plus a bit of bench: what a team loses or wins in a trade. */
function strengthOf(players: Rated[]): number {
  const five = bestFive(players);
  const bench = players
    .filter((r) => !five.slots.includes(r))
    .map((r) => r.ovr)
    .sort((a, b) => b - a);
  return five.total + [0.3, 0.2, 0.1].reduce((s, w, i) => s + w * (bench[i] ?? 64), 0);
}

/* ------------------------------------------------------------------ */
/* Advice                                                              */
/* ------------------------------------------------------------------ */

export interface FreeOption {
  kind: 'free';
  target: Rated;
  gain: number;
  notes: Note[];
}
export interface TradeOption {
  kind: 'trade';
  target: Rated;
  gain: number;
  notes: Note[];
  teamId: string;
  offer: Rated[];
  /** A first-round pick of yours goes with it. */
  pick: boolean;
  salaryOut: number;
  salaryIn: number;
}
export type Option = FreeOption | TradeOption;

export interface Need {
  pos: Pos;
  starter?: Rated;
  level: number;
  /** Average of the league at that position, and your place in it. */
  league: number;
  rank: number;
  of: number;
  urgent: boolean;
  reasons: Note[];
  options: Option[];
}
export interface Sale {
  target: Rated;
  reason: Note;
  teams: string[];
}
export interface Renewal {
  target: Rated;
  keep: boolean;
  reason: Note;
  /** From real life (he changed team that summer) or from the years you typed. */
  source: 'typed' | 'real';
}
export interface Advice {
  needs: Need[];
  sales: Sale[];
  renewals: Renewal[];
  payroll: number;
  cap: number | null;
  mine: Rated[];
}

interface TeamView {
  id: string;
  players: Rated[];
  five: Five;
  direction: Direction;
  untouchable: Set<string>;
}

export interface AdviseInput extends RateInput {
  state: LeagueLedgerState;
  teamId: string;
  rosters: Record<string, TeamRosterSnapshot>;
  freeAgents: FreeAgentEntry[];
  /** Your league's standings, when you have noted them. */
  standings: Record<string, WL>;
  strategy: Strategy;
}

/** OVR points of effective gain, by how much each strategy cares about today. */
const NOW: Record<Strategy, number> = { win: 1.4, balanced: 1, rebuild: 0.6 };
/** Youngsters to build on are not offered. */
const keepsForFuture = (r: Rated, strategy: Strategy) =>
  strategy !== 'win' && r.age > 0 && r.age <= (strategy === 'rebuild' ? 24 : 23) && r.ceiling >= 82 && r.ceiling - r.ovr >= 4;

export function advise(input: AdviseInput): Advice {
  const { state, teamId, season, rosters, strategy } = input;
  const cap = capOf(season);
  const next = SEASONS[SEASONS.findIndex((s) => s.id === season) + 1]?.id;

  /** Real-life retirements still ahead in your save (skipped ones do not count). */
  const retiresIn = (s: SeasonId | undefined) =>
    new Set(HISTORICAL_RETIREMENTS.filter((r) => r.season === s && (state.retirementDecisions?.[r.id] ?? 'pending') === 'pending').map((r) => r.playerId));
  const retiringNow = retiresIn(season);
  const retiringNext = next ? retiresIn(next) : new Set<string>();

  const views = teamViews(input);
  const mine = views.find((v) => v.id === teamId);
  const rivals = views.filter((v) => v.id !== teamId);
  const payroll = mine ? mine.players.reduce((s, r) => s + r.salary, 0) : 0;
  if (!mine || !mine.players.length) return { needs: [], sales: [], renewals: [], payroll, cap, mine: [] };

  const myStrength = strengthOf(mine.players);
  const myPeople = mine.players;
  const without = (gone: Rated[]) => myPeople.filter((r) => !gone.includes(r));
  const myStar = myPeople.reduce((a, b) => (b.ovr > a.ovr ? b : a));
  const pool = myPeople
    .filter((r) => r !== myStar && !mine.untouchable.has(r.player.id) && !keepsForFuture(r, strategy) && !r.unknown)
    .map((r) => ({ r, loss: myStrength - strengthOf(without([r])) }));

  const free = input.freeAgents.filter((f) => !retiringNow.has(f.player.id)).map((f) => rate(f.player, input)).filter((r) => !r.unknown);
  const align = (id: string) => {
    const team = rosters[id]?.team;
    return team ? teamAlignment(team, season) : null;
  };
  const myDivision = align(teamId);
  const sameDivision = (id: string) => {
    const a = align(id);
    return !!a && a.conference === myDivision?.conference && a.division === myDivision.division;
  };

  /** Would he start for that team? (Asked many times for the same pair.) */
  const starts = new Map<string, boolean>();
  const startsFor = (r: Rated, v: TeamView) => {
    const key = `${r.player.id}|${v.id}`;
    let yes = starts.get(key);
    if (yes === undefined) starts.set(key, (yes = bestFive([...v.players, r]).slots.includes(r)));
    return yes;
  };

  /** What another team sees in a player of yours. */
  const theirValue = (r: Rated, v: TeamView) =>
    Math.min(tradeValue(r, SELLER[v.direction]), tradeValue(r, 'balanced') * 1.15) * (r.age >= 35 ? 0.5 : 1);

  /**
   * What to offer for a player: up to 3 of yours (and a first-round pick) worth about what his team
   * asks, with salaries that match, preferring those you miss least. Several role players do not
   * add up to a star, so each extra one counts less.
   */
  function buildOffer(target: Rated, v: TeamView, min: number): { offer: Rated[]; pick: boolean; gain: number } | null {
    // Even a team that rebuilds knows what a good player is worth today.
    const price = Math.max(tradeValue(target, SELLER[v.direction]), tradeValue(target, 'win') * 0.8) * (target.ovr >= 86 ? 1.15 : 1) * (sameDivision(v.id) ? 1.15 : 1);
    if (price < 2) return null;
    const cands = pool
      .map(({ r, loss }) => ({ r, loss, theirs: theirValue(r, v) * (startsFor(r, v) ? 1.15 : 0.9), mine: tradeValue(r, strategy) }))
      .filter((c) => c.theirs <= price * 1.35 && c.theirs >= price * 0.04)
      .sort((a, b) => a.loss - b.loss || b.theirs - a.theirs)
      .slice(0, 13);
    const offers: { list: typeof cands; pick: boolean; cost: number }[] = [];
    const consider = (list: typeof cands) => {
      const values = list.map((c) => c.theirs).sort((a, b) => b - a);
      const total = values.reduce((s, x, i) => s + x * [1, 0.65, 0.35][i], 0);
      // For a star, one of the pieces has to be good.
      if (values[0] < price * (price >= 50 ? 0.55 : 0.4)) return;
      for (const pick of [false, true]) {
        const sum = total + (pick ? PICK[v.direction] : 0);
        if (sum < price || sum > price * 1.35 + 3) continue;
        if (!salariesMatch(list.map((c) => c.r), [target], season)) continue;
        const cost = list.reduce((s, c) => s + c.loss * 4 + c.mine, 0) + (list.length - 1) * 2 + (pick ? { win: 6, balanced: 10, rebuild: 18 }[strategy] : 0);
        offers.push({ list, pick, cost });
        break;
      }
    };
    for (let i = 0; i < cands.length; i++) {
      consider([cands[i]]);
      for (let j = i + 1; j < cands.length; j++) {
        consider([cands[i], cands[j]]);
        for (let k = j + 1; k < cands.length; k++) consider([cands[i], cands[j], cands[k]]);
      }
    }
    offers.sort((a, b) => a.cost - b.cost);
    // The cheapest one that really leaves you a better five, counting who you lose.
    for (const o of offers.slice(0, 12)) {
      const offer = o.list.map((c) => c.r);
      const gain = strengthOf([...without(offer), target]) - myStrength;
      if (gain >= min) return { offer, pick: o.pick, gain };
    }
    return null;
  }

  function notesOn(r: Rated): Note[] {
    const out: Note[] = [];
    if (r.age > 0 && r.age <= 25 && r.ceiling - r.ovr >= 3) out.push({ text: 'Young, with room to grow: up to about {n} OVR', vars: { n: r.ceiling }, tone: 'good' });
    if (r.age >= 33) out.push({ text: 'Veteran ({n}): short-term help', vars: { n: r.age } });
    if (retiringNext.has(r.player.id)) out.push({ text: 'In real life he retires after this season', tone: 'bad' });
    return out;
  }

  /* Needs: every slot of your five against the same slot of the other teams */
  const ranked = POSITIONS.map((pos, i) => {
    const starter = mine.five.slots[i];
    const level = mine.five.level[i];
    const others = rivals.map((v) => v.five.level[i]);
    const league = others.length ? others.reduce((a, b) => a + b, 0) / others.length : level;
    const reasons: Note[] = [];
    let future = 0;
    if (starter && starter.player.pos !== pos) reasons.push({ text: '{name} plays out of position: he is a {pos}', vars: { name: starter.player.name, pos: starter.player.pos } });
    if (starter && retiringNext.has(starter.player.id)) {
      reasons.push({ text: 'In real life {name} retires after this season', vars: { name: starter.player.name } });
      future += 2.5;
    } else if (starter && starter.age >= 33) {
      reasons.push({ text: '{name} is {n}: he will go down', vars: { name: starter.player.name, n: starter.age } });
      future += 1.5;
    }
    if (starter?.yearsLeft === 1) {
      reasons.push({ text: 'His contract ends this season' });
      future += 1;
    }
    const cover = myPeople.filter((r) => !mine.five.slots.includes(r) && offPosition(r.player.pos, pos) <= 2 && r.ovr >= 72).length;
    if (starter && !cover) reasons.push({ text: 'No solid backup at this position' });
    const heir = starter && myPeople.find((r) => r !== starter && r.player.pos === pos && r.age > 0 && r.age <= 23 && r.ceiling > starter.ovr);
    if (heir) reasons.push({ text: '{name} can take over: he may reach {n} OVR', vars: { name: heir.player.name, n: heir.ceiling }, tone: 'good' });
    const score = league - level + (cover ? 0 : 0.5) + future * { win: 0.4, balanced: 1, rebuild: 1.4 }[strategy] - (heir ? 2 : 0);
    return { pos, i, starter, level, league, reasons, score, rank: 1 + others.filter((x) => x > level).length };
  }).sort((a, b) => b.score - a.score);

  const worstLevel = Math.min(...mine.five.level);
  const taken = new Set<string>();
  const needs: Need[] = [];
  for (const n of ranked) {
    const urgent = !n.starter || n.league - n.level >= 1.5;
    const options = optionsFor(n.pos);
    // Where you are fine, only show it if somebody makes you better.
    if (!urgent && !options.length) continue;
    options.forEach((o) => taken.add(o.target.player.id));
    needs.push({ pos: n.pos, starter: n.starter, level: n.level, league: n.league, rank: n.rank, of: rivals.length + 1, urgent, reasons: n.reasons, options });
  }

  /** What your team gains with him as one more, if he takes that slot (or his own next to it). */
  function gainWith(r: Rated, pos: Pos): number {
    if (offPosition(r.player.pos, pos) > 2 || r.ovr <= worstLevel) return 0;
    const slot = POSITIONS.indexOf(pos);
    const five = bestFive([...myPeople, r]);
    const at = five.slots.indexOf(r);
    if (at !== slot) return 0;
    // Better than who plays there now, unless that one is out of position and moves back to his own.
    const now = mine!.five.slots[slot];
    if (now && now.player.pos === pos && five.level[slot] <= mine!.five.level[slot]) return 0;
    return five.total - mine!.five.total;
  }

  function optionsFor(pos: Pos): Option[] {
    const worth = (r: Rated, gain: number) => gain * NOW[strategy] + (effectiveOvr(r, strategy) - r.ovr) * 0.8;
    const min = strategy === 'rebuild' ? 1 : 1.5;

    const signing = free
      .filter((r) => !taken.has(r.player.id))
      .map((r) => ({ r, gain: gainWith(r, pos) }))
      .filter((x) => x.gain >= 1)
      .sort((a, b) => worth(b.r, b.gain) - worth(a.r, a.gain))
      .slice(0, 1)
      .map(({ r, gain }): FreeOption => {
        const notes = notesOn(r);
        const real = HISTORICAL_SIGNINGS.find((s) => s.playerId === r.player.id && s.season === season && !state.signingDecisions?.[s.id]);
        if (real && real.toTeamId !== teamId) notes.push({ text: 'In real life he signs with {team} this season', vars: { team: real.toTeamId } });
        if (cap !== null) notes.push({ text: 'Do not pay more than {money} M$ a year', vars: { money: fairSalary(r, season) } });
        return { kind: 'free', target: r, gain, notes };
      });

    const targets = rivals
      .flatMap((v) =>
        v.players
          .filter((r) => !taken.has(r.player.id) && !r.unknown && !v.untouchable.has(r.player.id) && !retiringNow.has(r.player.id))
          .filter((r) => !(retiringNext.has(r.player.id) && strategy !== 'win'))
          .map((r) => ({ v, r, gain: gainWith(r, pos), bench: !v.five.slots.includes(r) }))
      )
      // A team that rebuilds does so around its young starters.
      .filter(({ v, r, gain, bench }) => gain >= min && (bench || v.direction !== 'rebuilding' || r.age > 25))
      .map((x) => {
        // Players a team can do without come cheaper: on the bench, or veterans of a losing team.
        const easy = x.bench || (x.v.direction === 'rebuilding' && x.r.age >= 28);
        return { ...x, score: worth(x.r, x.gain) - tradeValue(x.r, 'balanced') * 0.06 + (easy ? 3 : 0) - (x.v.direction === 'contending' ? 1.5 : 0) - (sameDivision(x.v.id) ? 2 : 0) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 22);

    const trades: TradeOption[] = [];
    for (const { v, r, bench } of targets) {
      if (trades.length >= 2) break;
      if (trades.some((x) => x.teamId === v.id)) continue;
      const deal = buildOffer(r, v, min);
      if (!deal) continue;
      const notes = notesOn(r);
      if (v.direction === 'rebuilding') notes.push({ text: 'They are rebuilding: they want youth and picks' });
      else if (v.direction === 'contending') notes.push({ text: 'They are contending: they want help right now' });
      if (bench) notes.push({ text: 'He comes off the bench there', tone: 'good' });
      const fills = deal.offer.find((x) => startsFor(x, v));
      if (fills) notes.push({ text: '{name} would start there', vars: { name: fills.player.name }, tone: 'good' });
      if (sameDivision(v.id)) notes.push({ text: 'Division rival: they will ask for more', tone: 'bad' });
      trades.push({
        kind: 'trade', target: r, gain: deal.gain, notes, teamId: v.id, offer: deal.offer, pick: deal.pick,
        salaryOut: deal.offer.reduce((s, x) => s + x.salary, 0),
        salaryIn: r.salary,
      });
    }
    return [...signing, ...trades];
  }

  /* Sell before it is too late */
  const sales = pool
    .map(({ r, loss }) => {
      const starts = mine.five.slots.includes(r);
      const replaceable = loss <= (strategy === 'rebuild' ? 9 : 4);
      const value = tradeValue(r, 'win');
      let reason: Note | null = null;
      if (value < 10) reason = null;
      else if (retiringNext.has(r.player.id) && strategy !== 'win') reason = { text: 'In real life he retires after this season: last chance to get something for him.' };
      else if (r.yearsLeft === 1 && replaceable && (strategy !== 'win' || !starts)) reason = { text: 'His contract ends: if you will not renew him, trade him before the deadline.' };
      else if (r.age >= 31 && strategy !== 'win' && replaceable) reason = { text: 'At {n} his value can only go down, and you have cover.', vars: { n: r.age } };
      else if (!starts && loss <= 4) reason = { text: 'Too good for the bench: he is worth more to another team.' };
      const teams = reason
        ? rivals
            .filter((v) => !(r.age >= 31 && v.direction === 'rebuilding'))
            .map((v) => ({ id: v.id, gain: bestFive([...v.players, r]).total - v.five.total }))
            .filter((x) => x.gain >= 1)
            .sort((a, b) => b.gain - a.gain)
            .slice(0, 3)
            .map((x) => x.id)
        : [];
      return { target: r, reason, teams, value };
    })
    .filter((s): s is typeof s & { reason: Note } => !!s.reason && s.teams.length > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 4)
    .map(({ target, reason, teams }): Sale => ({ target, reason, teams }));

  /* Contracts that end: the ones you typed, and those who changed team that summer in real life */
  const leaving = new Map(
    HISTORICAL_SIGNINGS.filter((s) => s.season === next && s.kind === 'free-agent' && Number(s.date.slice(0, 4)) === endYear(season) && !state.signingDecisions?.[s.id]).map((s) => [s.playerId, s.toTeamId])
  );
  const renewals = myPeople
    .filter((r) => (r.yearsLeft !== undefined ? r.yearsLeft === 1 : leaving.has(r.player.id)) && !retiringNext.has(r.player.id))
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 8)
    .map((r): Renewal => {
      const loss = myStrength - strengthOf(without([r]));
      const source = r.yearsLeft !== undefined ? 'typed' : 'real';
      const base = { target: r, source } as const;
      if (r.age >= 34) return { ...base, keep: false, reason: { text: 'At {n}, one more year at most.', vars: { n: r.age } } };
      if (loss < 1.5) return { ...base, keep: false, reason: { text: 'You have cover: let him go or trade him.' } };
      if (cap === null) return { ...base, keep: true, reason: { text: 'Renew him: your team would miss him.' } };
      return {
        ...base,
        keep: true,
        reason: {
          text: r.age >= 31 ? 'Renew him for up to {money} M$ a year, 2 years at most.' : 'Renew him for up to {money} M$ a year.',
          vars: { money: fairSalary({ ovr: Math.max(r.ovr, effectiveOvr(r, 'balanced')), age: r.age }, season) },
        },
      };
    });

  return { needs, sales, renewals, payroll, cap, mine: [...myPeople].sort((a, b) => b.ovr - a.ovr) };
}

/** Every team of the league as it is now in your save. */
function teamViews(input: AdviseInput): TeamView[] {
  const { rosters, season, teamId, standings } = input;
  const views = Object.values(rosters)
    .filter((s) => s.team.id !== FREE_AGENT_ID && (s.team.id === teamId || (isTeamActiveInSeason(s.team.id, season) && s.activePlayers.length >= 5)))
    .map((s): TeamView => {
      const players = s.activePlayers.map((e) => rate(e.player, input));
      const five = bestFive(players);
      const star = [...players].sort((a, b) => b.ovr - a.ovr)[0];
      const untouchable = new Set(
        players
          .filter((r) => (r === star && r.ovr >= 84 && r.age < 34) || r.ovr >= 92 || (r.ovr >= 86 && r.age < 33 && getPlayerHonor(r.player.id)) || (r.age > 0 && r.age <= 23 && r.ceiling >= 90))
          .map((r) => r.player.id)
      );
      return { id: s.team.id, players, five, direction: 'middle', untouchable };
    });
  // By record once there are games to judge it; before, by what the roster is worth.
  const played = views.every((v) => standings[v.id] && standings[v.id].w + standings[v.id].l >= 15);
  const strength = new Map(views.map((v) => [v.id, played ? standings[v.id].w / (standings[v.id].w + standings[v.id].l) : strengthOf(v.players)]));
  const order = [...views].sort((a, b) => strength.get(b.id)! - strength.get(a.id)!);
  const third = Math.floor(order.length / 3);
  order.forEach((v, i) => {
    v.direction = third && i < third ? 'contending' : third && i >= order.length - third ? 'rebuilding' : 'middle';
  });
  return views;
}
