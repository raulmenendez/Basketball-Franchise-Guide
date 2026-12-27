import { cap, lastOnes, pair, recordOf, runs, wlText, wordIn } from './gameNews';
import { GOAL_IDS, type GoalId, type SeasonGoal } from './goals';
import { halves } from './leagueStory';
import { gamesOf } from './progress';
import { inPlayoffs, type SeasonOutcome } from './seasonHistory';
import { isWin, recordAt, type SeasonView, type Standing, standingAt } from './seasonView';
import { hasPlayIn } from './playoffs';
import { winPct } from './standings';

/**
 * The board of your team: the goal you set for the season, how happy they are with how it goes and
 * their verdict. By rules, from what your save knows; it only gives its opinion.
 */

/** Share of the games each goal takes. */
const PCT: Record<GoalId, number> = { rebuild: 0.3, fight: 0.44, playoffs: 0.53, title: 0.68 };
export const goalTitle: Record<GoalId, string> = {
  title: 'Win the title',
  playoffs: 'Make the playoffs',
  fight: 'Stay in the race',
  rebuild: 'Rebuild',
};
export const goalHint: Record<GoalId, string> = {
  title: 'Anything short of the title will feel like a letdown.',
  playoffs: 'They watch how far you are from the last spot.',
  fight: 'Still be in contention in the last few weeks.',
  rebuild: 'Losing weighs less. What counts are the young players on your roster.',
};
/** The goal in the middle of a sentence. */
export const goalShort: Record<GoalId, string> = {
  title: 'win the title',
  playoffs: 'make the playoffs',
  fight: 'stay in the race',
  rebuild: 'rebuild',
};

/* What the board expects ------------------------------------------------- */

/** The goal that suits a starting five: `place` of `of` teams. */
export function expectedGoal(place: number | undefined, of: number | undefined): GoalId | undefined {
  if (!place || !of) return undefined;
  const top = place / of;
  return top <= 0.14 ? 'title' : top <= 0.54 ? 'playoffs' : top <= 0.8 ? 'fight' : 'rebuild';
}
/** Steps a goal is above (+) or below (−) what the board expected. */
const steps = (id: GoalId, expected: GoalId | undefined) => (expected ? GOAL_IDS.indexOf(id) - GOAL_IDS.indexOf(expected) : 0);
export function goalTag(id: GoalId, expected: GoalId | undefined): string {
  if (!expected) return '';
  const n = steps(id, expected);
  return n === 0 ? 'What the board expects' : n === 1 ? 'Ambitious for your roster' : n > 1 ? 'Very ambitious for your roster' : '';
}

/** Games between two requests; the last one goes up to the end of the season. */
const REQUEST = 10;
const LAST_REQUEST = 70;
/** Games at which the board looks back. The last exam comes with the last game. */
const EXAMS = [20, 40, 60];
/** Games before which the board keeps calm. */
const EARLY = 10;
/** Game up to which the goal can still be changed. */
export const goalLimit = (g: Pick<SeasonGoal, 'from'>) => (g.from < EXAMS[0] ? EXAMS[0] : g.from + REQUEST);

/** Age up to which a player counts as young, and how many the board wants to see in a rebuild. */
export const YOUNG = 23;
const ENOUGH_YOUNG = 4;
/** Games behind the last place at which a team is still in the race. */
const IN_RACE = 3;

/* How they feel ----------------------------------------------------------- */

export type Mood = 1 | 2 | 3 | 4 | 5;
export const MOODS: Record<Mood, string> = { 1: 'At the limit', 2: 'Worried', 3: 'Calm', 4: 'Happy', 5: 'Thrilled' };
const SAY: Record<Mood, string> = {
  1: 'Their patience is running out: they want to see a change now.',
  2: 'This is not what they expected, and they want a response.',
  3: 'They trust the plan, but want no slip-ups.',
  4: 'They like what they see.',
  5: 'They are delighted: the season is going better than they asked for.',
};

export interface Request {
  wins: number;
  /** Games it lasts, and those left of it. */
  size: number;
  left: number;
  /** Wins so far; missing when a result is. */
  have?: number;
  until: string;
  /** Which exam it ends in, if it does. */
  exam?: number;
}
export interface Reason {
  up: boolean;
  text: string;
}
export interface Board {
  mood: Mood;
  lead: string;
  reasons: Reason[];
  request?: Request;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Wins noted in the games `from`..`to` (not included); undefined when a result is missing. */
function winsIn(v: SeasonView, from: number, to: number): number | undefined {
  const list = v.games.slice(from, to);
  return list.every(([, g]) => g.result) ? list.filter(isWin).length : undefined;
}

/** The games of the request number `k`. */
const blockOf = (v: SeasonView, k: number): [from: number, to: number] => [k * REQUEST, k * REQUEST >= LAST_REQUEST ? v.games.length : (k + 1) * REQUEST];
const blockAt = (n: number) => Math.floor(Math.min(n, LAST_REQUEST) / REQUEST);

/** Wins the board asks for in a block of games: the pace of the goal, and a bit more if you are behind it. */
function asked(v: SeasonView, goal: SeasonGoal, [from, to]: [number, number]): number {
  const pct = PCT[goal.id];
  const r = recordAt(v, from);
  const behind = pct * gamesOf(r) - r.w;
  return clamp(Math.floor(pct * (to - from) + clamp(behind / 3, -1, 2)), 2, to - from - 1);
}

/** «2½ games». */
const games = (v: SeasonView, n: number) => v.voice.t(n <= 1 ? '{n} game' : '{n} games', { n: halves(n) });

function placeText(v: SeasonView, s: Standing): string {
  const { t } = v.voice;
  const n = { games: games(v, s.gap) };
  if (s.zone === 2) return s.gap ? t('In a playoff spot, {games} clear', n) : t('In a playoff spot, with no room to spare');
  if (s.zone === 1) return s.gap ? t('In the play-in, {games} from a direct spot', n) : t('In the play-in, level with the last direct spot');
  if (hasPlayIn(v.season)) return s.gap ? t('Out of the play-in, {games} back', n) : t('Out of the play-in, level with the last spot');
  return s.gap ? t('Out of the playoffs, {games} back', n) : t('Out of the playoffs, level with the last spot');
}

const youngText = (v: SeasonView, n: number) => {
  const { t, lang } = v.voice;
  return n === 0 ? t('No players aged {age} or under on the roster', { age: YOUNG })
    : n === 1 ? t('One player aged {age} or under on the roster', { age: YOUNG })
    : t('{n} players aged {age} or under on the roster', { n: cap(wordIn(lang)(n)), age: YOUNG });
};
const youngNow = (v: SeasonView, goal: SeasonGoal) => goal.young ?? v.young;

/** What the board thinks after your first `n` games. */
export function boardAt(v: SeasonView, goal: SeasonGoal, n: number): Board {
  const { t, lang } = v.voice;
  const word = wordIn(lang);
  const pct = PCT[goal.id];
  const soft = goal.id === 'rebuild' ? 0.5 : 1;
  const r = recordAt(v, n);
  const total = gamesOf(r);
  const all = Math.max(v.games.length, 82);
  const factors: { value: number; text: string }[] = [];

  // The whole season so far; the first games count little.
  const pace = (r.w + pct * 10) / (total + 10);
  factors.push({ value: soft * 150 * (pace - pct), text: total >= EARLY ? t('You are on pace for {a} wins; your goal takes about {b}', { a: Math.round(winPct(r) * all), b: Math.round(pct * all) }) : '' });

  // How it goes lately.
  const last = lastOnes(v.games.slice(0, n)).slice(-10);
  if (last.length >= 5) {
    const rec = recordOf(last);
    const [run] = runs(last);
    const value = soft * 35 * (winPct(rec) - pct);
    const text = run.n >= 3 && run.won === value > 0
      ? run.won ? t('{n} wins in a row', { n: cap(word(run.n)) }) : t('{n} losses in a row', { n: cap(word(run.n)) })
      : t('{wl} in the last {n} games', { wl: wlText(rec), n: word(last.length) });
    factors.push({ value, text });
  }

  const at = standingAt(v, n);
  if (at && goal.id !== 'rebuild') {
    const value = at.zone === 2 ? 8 : at.zone === 1 ? { fight: 8, playoffs: 2, title: -8 }[goal.id] : goal.id === 'fight' && at.gap <= IN_RACE ? 0 : -10;
    factors.push({ value, text: placeText(v, at) });
  }
  const young = youngNow(v, goal);
  if (goal.id === 'rebuild' && young !== undefined) factors.push({ value: young >= ENOUGH_YOUNG ? 14 : -10, text: youngText(v, young) });

  // The last request that is over.
  const k = v.whole && n >= v.games.length ? blockAt(n) : blockAt(n) - 1;
  if (v.whole && k >= 0 && goal.from <= k * REQUEST) {
    const block = blockOf(v, k);
    const have = winsIn(v, ...block);
    const want = asked(v, goal, block);
    if (have !== undefined) factors.push(have >= want
      ? { value: 4, text: t('You did what they last asked: {a} wins out of {b}', { a: have, b: want }) }
      : { value: -4, text: have === 1 ? t('You fell short of what they last asked: one win out of {b}', { b: want }) : t('You fell short of what they last asked: {a} wins out of {b}', { a: have, b: want }) });
  }
  const ambition = steps(goal.id, expectedGoal(goal.roster, goal.of));
  if (ambition) factors.push({ value: clamp(ambition, -2, 2) * 6, text: ambition > 0
    ? t('They are patient: your starting five is number {n} in the league', { n: goal.roster! })
    : t('With starting five number {n} in the league, they expected a bigger goal', { n: goal.roster! }) });

  const score = 50 + factors.reduce((x, y) => x + y.value, 0);
  const level = score < 20 ? 1 : score < 40 ? 2 : score < 60 ? 3 : score < 80 ? 4 : 5;
  // Nobody loses their head, for good or bad, over the first games.
  const mood = (total < EARLY ? clamp(level, 2, 4) : level) as Mood;
  const reasons = factors
    .filter((x) => x.text && Math.abs(x.value) >= 1)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, 3)
    .sort((a, b) => Number(a.value > 0) - Number(b.value > 0) || Math.abs(b.value) - Math.abs(a.value))
    .map((x) => ({ up: x.value > 0, text: x.text }));
  return {
    mood,
    reasons,
    request: requestAt(v, goal, n),
    lead: total ? `${t('You are {wl}.', { wl: wlText(r) })} ${t(SAY[mood])}` : t('The season is starting and there is nothing to judge yet.'),
  };
}

function requestAt(v: SeasonView, goal: SeasonGoal, n: number): Request | undefined {
  // Without the whole calendar nobody knows which game is which.
  if (!v.whole || n >= v.games.length) return undefined;
  const [from, to] = blockOf(v, blockAt(n));
  const exam = to === v.games.length ? 4 : EXAMS.indexOf(to) + 1;
  return { wins: asked(v, goal, [from, to]), size: to - from, left: to - n, have: winsIn(v, from, n), until: v.games[to - 1][0], exam: exam || undefined };
}

const EXAM_NAMES = ['their first review', 'the mid-season review', 'their third review', 'the final review'];

/** «Five wins in ten games» and what is left of it. */
export function requestText(v: SeasonView, r: Request): { title: string; text: string } {
  const { t, lang, date } = v.voice;
  const word = wordIn(lang);
  const title = t('{a} wins in {b} games', { a: cap(word(r.wins)), b: word(r.size) });
  const until = r.exam ? t('up to {exam}, on {day}', { exam: t(EXAM_NAMES[r.exam - 1]), day: date(r.until) }) : t('up to {day}', { day: date(r.until) });
  if (r.left === r.size || r.have === undefined) return { title, text: `${cap(until)}.` };
  if (r.have >= r.wins) return { title, text: t('Done: you already have {n}.', { n: word(r.have) }) };
  const vars = { a: word(r.have), b: word(r.left), until };
  return { title, text: r.left === 1 ? t('You have {a}, with one game left, {until}.', vars) : t('You have {a}, with {b} games left, {until}.', vars) };
}

export interface Exam {
  game: number;
  mood: Mood;
}
/** What each exam of the season said, for the ones since you set your goal. */
export const examsOf = (v: SeasonView, goal: SeasonGoal): Exam[] =>
  !v.whole ? [] : [...EXAMS, v.games.length].filter((n) => n <= v.done && n > goal.from).map((game) => ({ game, mood: boardAt(v, goal, game).mood }));

/* In the news ------------------------------------------------------------- */

export interface BoardNews {
  label: string;
  title: string;
  text: string;
  mood?: Mood;
}

const moodIn = (v: SeasonView, m: Mood) => v.voice.t(MOODS[m]).toLowerCase();

/** What the board has at stake in a game to come. `n`: games played before it. */
export function boardBefore(v: SeasonView, goal: SeasonGoal, n: number): BoardNews {
  const { t, lang, date } = v.voice;
  const word = wordIn(lang);
  const b = boardAt(v, goal, n);
  const r = b.request;
  const label = `${t('The board')} · ${t(MOODS[b.mood])}`;
  if (!r) return { label, title: t('The goal: {goal}', { goal: t(goalShort[goal.id]) }), text: b.lead };
  const need = r.have === undefined ? undefined : r.wins - r.have;
  const vars = { want: word(r.wins), size: word(r.size), have: word(r.have ?? 0), day: date(r.until), more: word(r.left - 1) };
  if (r.left === r.size) return { label, title: t('A new request'), text: t('The board asks for {want} wins in {size} games, and this is the first.', vars) };
  if (need === undefined) return { label, title: t('Still counting the wins'), text: t('The board asks for {want} wins in {size} games, up to {day}.', vars) };
  if (need <= 0) return { label, title: t('What they asked for is done'), text: t('They asked for {want} wins in {size} games, and the team already has {have}.', vars) };
  const so = r.have ? t('They have {have} of the {want} wins they were asked for', vars) : t('They have none of the {want} wins they were asked for', vars);
  if (need > r.left) return { label, title: t('What they asked for is out of reach'), text: t('{so}, and can no longer get there.', { so }) };
  if (r.left === 1) return { label, title: t('Last game to deliver'), text: t('{so}, and this is the last game.', { so }) };
  return { label, title: t('Still counting the wins'), text: r.left === 2 ? t('{so}, with this and one more game to play.', { so }) : t('{so}, with this and {more} more games to play.', { so, more: vars.more }) };
}

/** How the board takes a game. `n`: its number, counting it. */
export function boardAfter(v: SeasonView, goal: SeasonGoal, n: number): BoardNews {
  const { t, lang } = v.voice;
  const word = wordIn(lang);
  const [was, is] = [boardAt(v, goal, n - 1), boardAt(v, goal, n)];
  const r = was.request;
  const left = r ? r.left - 1 : 0;
  const have = r && winsIn(v, n - (r.size - left), n);
  const texts: string[] = [];
  if (r && have !== undefined) {
    const vars = { have: word(have), want: word(r.wins), left: word(left) };
    texts.push(
      have >= r.wins ? t('They have {have} wins and deliver the {want} they were asked for.', vars)
        : left === 0 ? (have ? t('They end with {have} of the {want} wins they were asked for.', vars) : t('They end without any of the {want} wins they were asked for.', vars))
        : have ? (left === 1 ? t('They have {have} of the {want} wins they are asked for, with one game left.', vars) : t('They have {have} of the {want} wins they are asked for, with {left} games left.', vars))
        : left === 1 ? t('They still have none of the {want} wins they are asked for, with one game left.', vars) : t('They still have none of the {want} wins they are asked for, with {left} games left.', vars),
    );
  }
  if (r?.exam && left === 0) texts.push(t('It is time for {exam}, and the board is {mood}.', { exam: t(EXAM_NAMES[r.exam - 1]), mood: moodIn(v, is.mood) }));
  if (!texts.length) texts.push(t('The goal is still to {goal}.', { goal: t(goalShort[goal.id]) }));
  return {
    label: t('The board'),
    mood: is.mood,
    text: texts.join(' '),
    title: was.mood === is.mood ? t('Still {mood}', { mood: moodIn(v, is.mood) }) : t('From “{a}” to “{b}”', { a: t(MOODS[was.mood]), b: t(MOODS[is.mood]) }),
  };
}

/* The verdict --------------------------------------------------------------- */

export interface Verdict {
  title: string;
  text: string;
  exams: Exam[];
}

/** What the board says of a season that is over; undefined until it is known how it ended. */
export function verdictOf(v: SeasonView, goal: SeasonGoal, o: SeasonOutcome): Verdict | undefined {
  if (!o.result) return undefined;
  const { t, nameOf } = v.voice;
  const exams = examsOf(v, goal);
  const r = o.w === undefined || o.l === undefined ? undefined : { w: o.w, l: o.l };
  const inside = inPlayoffs(o.result);
  const last = standingAt(v, v.done);
  const young = youngNow(v, goal);
  const { id } = goal;
  const met = id === 'title' ? o.result === 'champion'
    : id === 'playoffs' ? inside
    : id === 'fight' ? o.result !== 'out' || (last ? last.zone > 0 || last.gap <= IN_RACE : !!r && winPct(r) >= PCT.fight)
    : inside || (young ?? 0) >= ENOUGH_YOUNG;
  const beyond = id !== 'title' && (o.result === 'champion' || (id === 'playoffs' ? o.result === 'final' || o.result === 'conf' : inside));
  const title = beyond ? t('Far more than they asked for')
    : met ? (exams.some((x) => x.mood <= 2) ? t('Goal met, after a scare') : t('Goal met'))
    : id === 'title' && o.result === 'final' ? t('One step from the goal') : t('Goal missed');
  const score = o.score && pair(Math.max(...o.score), Math.min(...o.score));
  const round = o.result === 'final' ? t('in the Finals') : o.result === 'conf' ? t('in the conference finals') : o.result === 'semis' ? t('in the conference semifinals') : t('in the first round');
  const goalName = t(goalShort[id]);
  return {
    title,
    exams,
    text: [
      goal.roster ? t('Your goal was to {goal}, with starting five number {n} in the league.', { goal: goalName, n: goal.roster }) : t('Your goal was to {goal}.', { goal: goalName }),
      r ? t('You finished {wl}.', { wl: wlText(r) }) : '',
      o.result === 'champion' ? t('And you won the title.')
        : o.result === 'out' ? t('You missed the playoffs.')
        : o.result === 'playin' ? t('You went out in the play-in.')
        : o.rival ? (score ? t('The {team} knocked you out {round} ({score}).', { team: nameOf(o.rival), round, score }) : t('The {team} knocked you out {round}.', { team: nameOf(o.rival), round }))
        : t('You went out {round}.', { round }),
      id === 'rebuild' && young !== undefined ? `${youngText(v, young)}.` : '',
    ].filter(Boolean).join(' '),
  };
}

