import type { Conference, SeasonId } from '../types/nba';
import { seriesHeadline } from './gameHeadline';
import { cap, type DatedGame, lastOnes, pair, placeWord, runs, type Voice, wordIn, wlText } from './gameNews';
import type { RealGame } from './gameDay';
import { allSeries, type Bracket, homeCourt, type PlayoffRun, type Series, seedOrder } from './playoffs';
import { gamesOf, type LeagueTeam, placeIn, progress } from './progress';
import { placesOf, simPower } from './realLeague';
import { aliveIn, nextRivalLines, pathLine, roundName, type SeriesInput, scoreLine, stakesLine, threadLines, twinOf } from './seriesNews';
import { compareWithReal, conferenceCuts, conferenceOrder, gamesBehind, rowsOf, type SeasonStandings, weekBefore, winPct, type WL } from './standings';

/**
 * Your league told as the front page of a newspaper: its stories, the strongest teams and the closest
 * races, or the series once the playoffs begin. Sentences by rules from what your save knows.
 */

export interface Story {
  team: string;
  title: string;
  text: string;
  /** Wins in your save and in real life after the same games, when the story is about that. */
  versus?: [number, number];
  /** Teams to show instead of `team`: the ones that may come next. */
  teams?: string[];
}
export interface PowerRow {
  id: string;
  place: number;
  /** Places up (+) or down (−) in about a week; missing when there is nothing to compare with. */
  move?: number;
  why: string;
}
export interface Race {
  id: string;
  title: string;
  text: string;
  /** What the teams under the line miss. */
  cut?: string;
  rows: { id: string; wl: WL; out?: boolean }[];
}
export interface FrontPage {
  lead?: Story;
  /** About your team. */
  mine?: Story;
  more: Story[];
  power: PowerRow[];
  /** The closest first; yours goes ahead when it is close. */
  races: Race[];
  /** Day of the standings the arrows compare with. */
  since?: string;
  /** Teams without a W-L yet. */
  missing: string[];
  /** Every W-L is there, but some teams have played too little to tell anything. */
  young: boolean;
}

export interface LeagueInput extends Voice {
  season: SeasonId;
  teams: LeagueTeam[];
  /** Your standings, with your results so far. */
  saved: SeasonStandings | null;
  /** Average OVR of each starting five. */
  ovrs: Record<string, number>;
  real: Record<string, RealGame[]> | null;
  myTeam: string | null;
  /** Your games of the regular season, oldest first. */
  games: DatedGame[];
  /** Day your save is on. */
  day: string;
  /** What only a league with every result knows (the real one): see realStory.ts. */
  known?: {
    facts: (id: string) => Fact[];
    /** Its own power ranking, best first: today, and on the day of the older standings. */
    ranking: (day: string) => { id: string }[];
    why: (id: string) => string;
  };
}

type Kind = 'climb' | 'playoffs' | 'pace' | 'roster' | 'real' | 'power' | 'first' | 'runaway' | 'leader' | 'streak' | 'star' | 'rout' | 'margin' | 'venue';
/** Something worth telling about a team. `titles` are to be translated, with {x} as its name. */
export interface Fact {
  kind: Kind;
  up: boolean;
  score: number;
  titles: string[];
  text: string;
  versus?: [number, number];
}

/** Games every team needs before the league has stories. */
export const MIN_GAMES = 10;
/** Games ahead of the second that make a conference look decided. */
const CLEAR = 5;
/** Games behind the last place of a race that still count as being in it. */
const NEAR = 2;

const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
/** «2½». */
export const halves = (n: number) => (n % 1 ? `${Math.floor(n) || ''}½` : String(n));

export function frontPage(x: LeagueInput): FrontPage {
  const { t, lang, nameOf: name, season, teams, saved, ovrs, real, myTeam: me, day } = x;
  const word = wordIn(lang);
  const rows = saved?.rows ?? {};
  /** «2½ games». */
  const games = (n: number) => t(n <= 1 ? '{n} game' : '{n} games', { n: halves(n) });
  const conf = (c: Conference) => t(c);
  const ids = teams.map((y) => y.id);
  const missing = ids.filter((id) => !rows[id]);
  const wholeLeague = !missing.length && ids.every((id) => gamesOf(rows[id]) >= MIN_GAMES);
  const order = conferenceOrder(rows, season);
  const confOf = (id: string) => teams.find((y) => y.id === id)!.conference;
  const full = (c: Conference) => teams.every((y) => y.conference !== c || gamesOf(rows[y.id]) >= MIN_GAMES);
  const moves = progress(x, saved, teams, saved?.rows, season, day);

  /* Power ranking ---------------------------------------------------------- */
  const ranked: { id: string }[] = x.known?.ranking(day) ?? simPower(ids, saved?.rows, ovrs);
  const place = placesOf(ranked);
  const earlier = weekBefore(saved);
  const old = earlier && rowsOf(earlier);
  const comparable = old && ids.every((id) => !rows[id] === !old[id]) ? old : undefined;
  const was = comparable ? placesOf(x.known?.ranking(earlier!.day) ?? simPower(ids, comparable, ovrs)) : {};
  const moveOf = (id: string) => (was[id] ? was[id] - place[id] : undefined);
  const rated = ids.filter((id) => ovrs[id]).sort((a, b) => ovrs[b] - ovrs[a]);
  const rosterPlace = rated.length === teams.length ? placesOf(rated.map((id) => ({ id }))) : {};

  /** Games of the first of each conference over the second. */
  const leads = new Map<string, number>();
  for (const c of ['East', 'West'] as const) if (full(c) && order[c].length > 1) leads.set(order[c][0].id, gamesBehind(order[c][0].wl, order[c][1].wl));

  const at = (id: string) => placeIn(teams, rows, season, id);
  const placeName = (id: string) => {
    const p = at(id);
    return p && t('{place} in the {conf}', { place: p.rank === p.size ? t('last') : placeWord(lang, p.rank), conf: conf(p.conference) });
  };

  const why = (id: string): string => {
    const lead = leads.get(id);
    if (lead) return t('First in the {conf}, {games} ahead', { conf: conf(confOf(id)), games: games(lead) });
    if (x.known) return x.known.why(id);
    if (rosterPlace[id] === 1) return t('The best starting five in the league');
    if (rosterPlace[id] <= 3) return t('Number {n} starting five in the league', { n: rosterPlace[id] });
    const wl = rows[id];
    const p = placeName(id);
    if (wl) return p ? `${wlText(wl)}, ${p}` : wlText(wl);
    return ovrs[id] ? t('Average OVR {n}', { n: Math.round(ovrs[id]) }) : '';
  };
  const power = ranked.slice(0, 5).map((r, i): PowerRow => ({ id: r.id, place: i + 1, move: moveOf(r.id), why: why(r.id) }));

  /* Stories ---------------------------------------------------------------- */
  // What does not change from one day to the next takes turns, so that the front page is not the same for months.
  const turn = Math.floor(Date.parse(`${day}T12:00:00Z`) / (7 * 864e5));
  const lasting = (id: string, kind: Kind, score: number) => score + (hash(`${id}${kind}${turn}`) % 5) * 4;
  const byWins = [...ids].filter((id) => rows[id]).sort((a, b) => winPct(rows[b]) - winPct(rows[a]));

  const factsOf = (id: string): Fact[] => {
    const wl = rows[id];
    const vars = { x: name(id) };
    const out: Fact[] = [];
    const add = (kind: Kind, up: boolean, score: number, titles: string[], text: string, versus?: [number, number]) => out.push({ kind, up, score, titles: titles.map((s) => t(s, vars)), text, versus });

    if (wholeLeague) {
      const better = ids.filter((y) => winPct(rows[y]) > winPct(wl)).length;
      const worse = ids.filter((y) => confOf(y) === confOf(id) && winPct(rows[y]) < winPct(wl)).length;
      const five = rosterPlace[id];
      if (five <= 6 && worse <= 4) {
        const best = five === 1 ? t('They have the best starting five in the league') : t('They have the number {n} starting five in the league', { n: five });
        add('roster', false, lasting(id, 'roster', 36), ['What is wrong with the {x}?', 'Nothing works for the {x}'],
          `${best}${worse ? t(worse === 1 ? ', but only one team in the {conf} is doing worse.' : ', but only {n} teams in the {conf} are doing worse.', { n: word(worse), conf: conf(confOf(id)) }) : t(', but nobody in the {conf} is doing worse.', { conf: conf(confOf(id)) })}`);
      }
      if (five > teams.length * 0.75 && better <= 7) {
        add('roster', true, lasting(id, 'roster', 34), ['The {x} are defying the odds', 'Nobody saw the {x} coming'],
          `${t('Their starting five is number {n} in the league', { n: five })}${better ? t(better === 1 ? ', but only one team is doing better.' : ', but only {n} teams are doing better.', { n: word(better) }) : t(', but nobody is doing better.')}`);
      }
      if (id === byWins[0]) add('leader', true, 8, ['The {x} lead the league'], t('Nobody has a better record: {wl}.', { wl: wlText(wl) }));
    }
    const cmp = gamesOf(wl) >= 20 ? compareWithReal(wl, real?.[id]) : null;
    if (cmp && !cmp.partial && Math.abs(cmp.diff) >= 7) {
      const up = cmp.diff > 0;
      add('real', up, lasting(id, 'real', 16 + 2 * Math.abs(cmp.diff)), up ? ['The {x} are the big surprise', 'These {x} are hard to recognise'] : ['What is wrong with the {x}?', 'The {x} are the big letdown'],
        t(up ? 'They have {w} wins, {n} more than the real ones after the same games.' : 'They have {w} wins, {n} fewer than the real ones after the same games.', { w: wl.w, n: Math.abs(cmp.diff) }), [wl.w, cmp.real.w]);
    }
    const move = moveOf(id);
    if (move && place[id] === 1) {
      const before = ranked.find((y) => was[y.id] === 1)!;
      add('first', true, 38, ['The {x} are the new number one'], t('They take first place in the power ranking from the {x}.', { x: name(before.id) }));
    } else if (move && Math.abs(move) >= 4 && wholeLeague) {
      add('power', move > 0, 20 + 2 * Math.abs(move), move > 0 ? ['The {x} are climbing'] : ['The {x} are losing ground'],
        t(move > 0 ? 'They go up from {a} to {b} in the power ranking.' : 'They go down from {a} to {b} in the power ranking.', { a: was[id], b: place[id] }));
    }
    const climb = moves.climb(id);
    if (climb) {
      add('climb', climb.up, 24 + 4 * climb.size, climb.up ? (leads.has(id) ? ['The {x} storm into first place'] : ['The {x} are on the way back', 'The {x} keep climbing']) : ['The {x} are fading', 'The fall of the {x}'], climb.text);
    }
    const cross = moves.playoffs(id);
    if (cross) {
      const inside = cross.up ? ['The {x} move up towards the playoffs'] : ['The {x} see the playoffs slip away'];
      add('playoffs', cross.up, 26 + 2 * cross.size, inside, cross.text);
    }
    const pace = moves.pace(id);
    if (pace) add('pace', pace.up, 20 + Math.round(50 * pace.size), pace.up ? ['The {x} are a different team', 'The {x} shift gears'] : ['The season is turning on the {x}', 'The {x} lose their way'], pace.text);
    const lead = leads.get(id) ?? 0;
    if (lead >= CLEAR) add('runaway', true, lasting(id, 'runaway', 16 + 2 * lead), ['Nobody keeps up with the {x}'], t('They lead the {conf} by {games}.', { conf: conf(confOf(id)), games: games(lead) }));
    for (const f of x.known?.facts(id) ?? []) out.push({ ...f, titles: f.titles.map((s) => t(s, vars)) });
    return out.sort((a, b) => b.score - a.score);
  };

  // One line about the last weeks is enough, and one about places: two would tell the same with other numbers.
  const about = (k: Kind) => (k === 'climb' || k === 'playoffs' ? 'places' : k === 'streak' ? 'pace' : k);
  const told = byWins.filter((id) => id !== me).map((id) => ({ id, facts: factsOf(id) })).filter((y) => y.facts.length).sort((a, b) => b.facts[0].score - a.facts[0].score);
  const tell = ({ id, facts }: (typeof told)[number], extra: number): Story => {
    const [first, ...rest] = facts;
    // The rest of the story points the same way, or it would contradict its headline.
    const also: Fact[] = [];
    for (const f of rest) if (f.up === first.up && f.kind !== 'leader' && ![first, ...also].some((y) => about(y.kind) === about(f.kind))) also.push(f);
    const lines = [first, ...also].slice(0, 1 + extra).map((f) => f.text);
    const p = placeName(id);
    if (lines.length < 2 && p && !['leader', 'runaway', 'climb'].includes(first.kind)) lines.push(t('They are {place} ({wl}).', { place: p, wl: wlText(rows[id]) }));
    return { team: id, title: first.titles[hash(`${id}${turn}`) % first.titles.length], text: lines.join(' '), versus: facts.find((f) => f.versus && f.up === first.up && lines.includes(f.text))?.versus };
  };
  const picked: typeof told = [];
  for (const y of told) {
    const same = picked.filter((z) => z.facts[0].kind === y.facts[0].kind && z.facts[0].up === y.facts[0].up).length;
    if (picked.length < 4 && same < 1 + Number(picked.length > 2)) picked.push(y);
  }

  /* Races ------------------------------------------------------------------ */
  const races: (Race & { gap: number })[] = [];
  const cuts = conferenceCuts(season);
  const row = (id: string, out?: boolean) => ({ id, wl: rows[id], ...(out ? { out } : {}) });
  /** Your conference in seed order, when it is whole. */
  let seeds: string[] | undefined;
  for (const c of ['East', 'West'] as const) {
    if (!full(c) || order[c].length < 3) continue;
    const list = order[c].map((y) => y.id);
    const [a, b] = list;
    const gap = leads.get(a)!;
    const vars = { conf: conf(c), a: name(a), b: name(b), games: games(gap) };
    const shown = list.slice(0, 3);
    races.push({
      id: `top${c}`,
      gap: gap - (me && shown.includes(me) ? 2 : 0),
      title: t(!gap ? '{conf}: tied at the top' : gap <= NEAR ? '{conf}: {games} between the top two' : gap < CLEAR ? '{conf}: the {a} lead the way' : '{conf}: the {a} pull away', vars),
      text: t(gap > NEAR ? '{games} ahead of the {b}' : 'The {b} are chasing the {a}', vars),
      rows: (me && confOf(me) === c && !shown.includes(me) ? [...shown, me] : shown).map((id) => row(id)),
    });
    const seeded = seedOrder(teams.filter((y) => y.conference === c).map((y) => ({ id: y.id, division: y.division, wl: rows[y.id] })), season);
    if (me && confOf(me) === c) seeds = seeded;
    for (const last of [cuts.direct, cuts.playIn]) {
      if (!last || seeded.length <= last) continue;
      const holder = seeded[last - 1];
      const behind = (id: string) => gamesBehind(rows[holder], rows[id]);
      const outside = seeded.slice(last);
      const near = outside.filter((id) => behind(id) <= NEAR).slice(0, 4);
      const list2 = near.length ? near : outside.slice(0, 1);
      const end = list2[list2.length - 1];
      const spread = Math.max(0, behind(end));
      const direct = Boolean(cuts.playIn) && last === cuts.direct;
      const what = t(direct ? 'the last direct place' : cuts.playIn ? 'the last play-in place' : 'the last playoff place');
      races.push({
        id: `cut${c}${last}`,
        gap: Math.max(0, behind(outside[0])) + (direct ? 0.25 : 0) - (me && (holder === me || list2.includes(me)) ? 2 : 0),
        title: near.length ? t('{conf}: {n} teams for {what}', { conf: conf(c), n: word(near.length + 1), what }) : cap(t('{what} in the {conf} is taken', { conf: conf(c), what })),
        text: t(spread ? '{games} between the {a} and the {b}' : 'The {a} and the {b} are level', { games: games(spread), a: name(holder), b: name(end) }),
        cut: t(direct ? 'Play-in' : 'Out of the playoffs'),
        rows: [row(holder), ...list2.map((id) => row(id, true))],
      });
    }
  }
  races.sort((a, b) => a.gap - b.gap);

  /* Your team -------------------------------------------------------------- */
  const mineOf = (): Story | undefined => {
    const wl = me ? rows[me] : undefined;
    if (!me || !wl) return undefined;
    const p = placeName(me);
    const [run] = runs(lastOnes(x.games.filter(([d, g]) => d < day || g.result)));
    const form = [
      run.n >= 3 ? t(run.won ? 'They have won {n} in a row.' : 'They have lost {n} in a row.', { n: word(run.n) }) : '',
      (moves.playoffs(me) ?? moves.pace(me))?.text,
    ];
    const line = moves.climb(me)?.text ?? (p ? t('They are {place} ({wl}).', { place: p, wl: wlText(wl) }) : t('Their record is {wl}.', { wl: wlText(wl) }));
    const say = (title: string, ...lines: (string | undefined)[]): Story => ({ team: me, title, text: [...lines, ...form].filter(Boolean).join(' ') });
    const rank = seeds?.indexOf(me) ?? -1;
    if (!seeds || rank < 0) return say(t('How the {x} are doing', { x: name(me) }), line);
    const vars = { conf: conf(confOf(me)) };
    const lead = leads.get(me);
    const behind = (id: string) => Math.max(0, gamesBehind(rows[id], wl));
    const inside = (last: number): string | undefined => {
      const next = seeds![last];
      if (!next) return undefined;
      const margin = Math.max(0, gamesBehind(wl, rows[next]));
      return margin ? t('{games} clear of the {x}, the first team below.', { games: games(margin), x: name(next) }) : t('The {x}, the first team below, are level with them.', { x: name(next) });
    };
    const chase = (last: number, what: string): string => {
      const holder = seeds![last - 1];
      return t('The {x} hold {what} ({wl}), {games} ahead.', { x: name(holder), what: t(what), wl: wlText(rows[holder]), games: games(behind(holder)) });
    };
    if (lead !== undefined) return say(t('First in the {conf}', vars), line, lead ? t('They are {games} ahead of the second.', { games: games(lead) }) : t('The second team is level with them.'));
    if (rank < cuts.direct) return say(t(cuts.playIn ? 'In a direct playoff place' : 'In a playoff place'), line, inside(cuts.direct));
    if (cuts.playIn && rank < cuts.playIn) return say(behind(seeds[cuts.direct - 1]) ? t('In the play-in, {games} from a direct place', { games: games(behind(seeds[cuts.direct - 1])) }) : t('In the play-in, level with a direct place'), line, inside(cuts.playIn));
    const last = cuts.playIn ?? cuts.direct;
    const gap = behind(seeds[last - 1]);
    return say(gap ? t(cuts.playIn ? 'Out of the play-in by {games}' : 'Out of the playoffs by {games}', { games: games(gap) }) : t(cuts.playIn ? 'Out of the play-in on the tiebreaker' : 'Out of the playoffs on the tiebreaker'), line, gap ? chase(last, cuts.playIn ? 'the last play-in place' : 'the last playoff place') : undefined);
  };

  return {
    lead: picked[0] && tell(picked[0], 2),
    mine: mineOf(),
    more: picked.slice(1).map((y) => tell(y, 1)),
    power: saved ? power : [],
    races: races.map(({ gap: _, ...r }) => r),
    since: comparable && earlier?.day,
    missing,
    young: !missing.length && !wholeLeague,
  };
}

/* The playoffs ------------------------------------------------------------- */

export interface PlayoffPage {
  /** Yours, or the best of the others. */
  lead: Story;
  /** Who may come next, when it goes well. */
  next?: Story;
  more: Story[];
  /** Series with no game noted. */
  waiting: [string, string][];
}

/** Points a series deserves on the front page. */
function weight(s: Series, upset: boolean): number {
  const [hi, lo] = [Math.max(s.x, s.y), Math.min(s.x, s.y)];
  if (s.winner) return (upset ? 85 : 60) + (lo === 0 ? 10 : 0) + s.round;
  if (hi === s.need - 1) return (lo === hi ? 95 : upset ? 80 : 65) + s.round;
  return 30 + hi * 5 + (upset ? 10 : 0) + s.round;
}

/** The front page in the playoffs; nothing until it is known who plays whom. */
export function playoffPage(x: Omit<SeriesInput, 'game'>, b: Bracket, run: PlayoffRun | null, rows: Record<string, WL> | undefined): PlayoffPage | undefined {
  const { t, nameOf: name, myTeam: me, season } = x;
  const all = allSeries(b).filter((s) => s.a && s.b);
  if (!all.length) return undefined;
  const s = run?.series;
  const join = (list: (string | false | undefined)[]) => list.filter(Boolean).join(' ');
  const after = (y: Series): Series | undefined => (y.round === 4 ? undefined : y.round === 3 ? b.final : b.rounds[y.conf!][y.round][Number(y.key.slice(2)) >> 1]);
  const started = (y: Series | undefined) => Boolean(y && y.x + y.y > 0);

  let own: Story | undefined;
  let next: Story | undefined;
  const rivals = (from: Series) => {
    const twin = twinOf(from, b);
    return twin && aliveIn(twin, b);
  };
  const story = (y: Series, played: DatedGame[], score: [number, number]) => ({ s: y, b, before: score, games: played, latest: true });
  if (run && s && run.rival) {
    const input: SeriesInput = { ...x, game: { rival: run.rival } };
    const [w, l] = run.score;
    const known = run.played.length === w + l ? run.played : [];
    const names = { me: name(me), them: name(run.rival), wl: pair(Math.max(w, l), Math.min(w, l)), round: roundName(input, s.round, s.conf) };
    const it = story(s, known, run.score);
    const path = pathLine(input, it, me);
    const news = [stakesLine(input, it, run.score), ...threadLines(input, known)].filter(Boolean);
    if (run.stage === 'playing') {
      const head = seriesHeadline({ me: names.me, them: names.them, n: w + l + 1, score: run.score, need: s.need, round: s.round, home: !run.next?.game.away });
      own = {
        team: me,
        title: t(head.text, head.vars),
        text: w + l
          ? join([scoreLine(input, run.score), ...(news.length ? news : [path])])
          : join([s.round === 4 ? '' : t('The {me} and the {them} begin {round}, best of {n}.', { ...names, n: s.need * 2 - 1 }), path]),
      };
      if (w > l || w === s.need - 1) {
        const lines = join(nextRivalLines(input, it, false));
        if (lines) next = { team: me, title: t('If they go through'), text: lines, teams: rivals(s) };
      }
    } else if (run.stage === 'champion') own = { team: me, title: t('The {me} are the NBA champions', names), text: join([t('The {me} win the Finals {wl}.', names), path]) };
    else own = { team: me, title: t('The end of the road'), text: join([t(s.round === 4 ? 'The {them} win the Finals {wl}.' : 'The {them} win the series {wl}.', names), t(s.round === 4 ? 'The {me} fall one step short of the title.' : 'The {me} are out in {round}.', names), path]) };
  } else if (run?.stage === 'waiting' && s) {
    const won = all.filter((y) => y.winner === me).sort((p, q) => q.round - p.round)[0];
    const input: SeriesInput = { ...x, game: { rival: won ? (won.a === me ? won.b! : won.a!) : '' } };
    own = { team: me, title: t('The {me} await their rival', { me: name(me) }), text: won ? pathLine(input, story(s, [], [0, 0]), me) : t('They are in the playoffs.') };
    const lines = won ? join(nextRivalLines(input, story(won, [], [won.need, 0]), true)) : '';
    if (lines) next = { team: me, title: t('The next rival'), text: lines, teams: rivals(won) };
  } else if (run?.stage === 'playIn' && run.playIn) {
    const { a, b: c } = run.playIn;
    own = { team: me, title: t('The {me} are in the play-in', { me: name(me) }), text: t('They face the {them}.', { them: name(a === me ? c! : a!) }) };
  }

  // The others: the ones being played and the ones just over, until their winner starts the next one.
  const told = next && run?.feeders.length === 1 ? run.feeders[0].key : undefined;
  const base: SeriesInput = { ...x, game: { rival: '' } };
  const stories = all
    .filter((y) => y.key !== s?.key && y.key !== told && started(y) && !(y.winner && (y.winner === me || started(after(y)))))
    .map((y) => {
      const [a, z, hi, lo] = y.x >= y.y ? [y.a!, y.b!, y.x, y.y] : [y.b!, y.a!, y.y, y.x];
      const upset = hi > lo && homeCourt(y, b, season, rows) === z;
      const vars = { a: name(a), b: name(z), wl: pair(hi, lo), round: roundName(base, y.round, y.conf), next: roundName(base, y.round + 1, y.conf) };
      const last = y.need - 1;
      const title = y.winner
        ? y.round === 4 ? 'The {a} are the NBA champions' : lo === 0 ? 'The {a} sweep the {b}' : upset ? 'Upset: the {a} knock out the {b}' : 'The {a} knock out the {b}'
        : lo === last ? '{a} and {b} play it all in one game' : hi === last ? 'The {b} are on the ropes against the {a}' : hi === lo ? '{a} and {b}, level at {wl}' : upset ? 'The {a} are giving the {b} a scare' : 'The {a} take the lead over the {b}';
      const text = y.winner ? 'They win the series {wl} in {round}.'
        : lo === last ? (y.round === 4 ? 'The winner is the champion.' : 'The winner goes through to {next}.')
          : hi === last ? 'The {a} lead {wl} in {round} and need one more win.' : hi === lo ? 'Nobody is ahead in {round}.' : 'They lead {wl} in {round}.';
      return { team: a, title: t(title, vars), text: join([t(text, vars), upset && t('The {b} had home-court advantage.', vars)]), score: weight(y, upset) };
    })
    .sort((p, q) => q.score - p.score);
  const lead = own ?? stories.shift();
  if (!lead) return undefined;
  return { lead, next, more: stories.map(({ score: _, ...y }) => y), waiting: all.filter((y) => y.key !== s?.key && !started(y)).map((y) => [y.a!, y.b!]) };
}
