import type { Game, PlayerProfile } from './gameDay';
import type { TeamStanding } from './standings';

/** The story of a game in one line. English source text with {vars}, translated with t(). */
export interface Headline {
  text: string;
  vars: Record<string, string | number>;
}

interface HeadlineInput {
  /** Team names as shown ("Bulls"). */
  me: string;
  them: string;
  game: Game;
  /** Your games of the season before this one, oldest first. */
  before: Game[];
  /** Best player of each starting five. */
  myStar?: PlayerProfile;
  theirStar?: PlayerProfile;
  /** Places in your standings; leave them out while the table is half empty. */
  mine?: TeamStanding;
  theirs?: TeamStanding;
  /** Play-in or playoff game: the regular season's table and series no longer matter. */
  postseason: boolean;
  /** What makes the game special, already translated (see specialGame.ts). */
  special?: { headline?: string; strong: boolean };
}

/** Results in a row up to the last game (0 when it has no result noted). */
export function streakOf(list: Game[]): { result?: 'W' | 'L'; n: number } {
  const result = list[list.length - 1]?.result;
  if (!result) return { n: 0 };
  let n = 0;
  while (n < list.length && list[list.length - 1 - n].result === result) n++;
  return { result, n };
}

const surname = (p: PlayerProfile) => p.player.name.split(' ').slice(1).join(' ') || p.player.name;

/** Headline of a game already played: who won, where, and the run it leaves. */
function playedHeadline({ me, them, game, before }: HeadlineInput): Headline {
  const vars = { me, them };
  const run = streakOf(before);
  const won = game.result === 'W';
  if (run.result === game.result && run.n >= 2) {
    return {
      text: won ? '{me} beat {them} and make it {n} wins in a row' : '{me} fall to {them} and make it {n} losses in a row',
      vars: { ...vars, n: run.n + 1 },
    };
  }
  if (!won && run.result === 'W' && run.n >= 4) return { text: '{them} end the {n}-game winning streak of {me}', vars: { ...vars, n: run.n } };
  if (won && run.result === 'L' && run.n >= 3) return { text: '{me} beat {them} and end a run of {n} losses', vars: { ...vars, n: run.n } };
  if (won) return { text: game.away ? '{me} win on the court of {them}' : '{me} beat {them} at home', vars };
  return { text: game.away ? '{me} fall on the court of {them}' : '{me} fall at home to {them}', vars };
}

/** Headline of your next playoff game, from how the series is going (wins, yours first). */
export function seriesHeadline({ me, them, n, score, need, round, home }: { me: string; them: string; n: number; score: [number, number]; need: number; round: number; home: boolean }): Headline {
  const [w, l] = score;
  const vars = { me, them, w, l, n };
  if (n === 1) {
    if (round === 1) return { text: home ? 'The playoffs begin: {me} host {them}' : 'The playoffs begin: {me} visit {them}', vars };
    if (round === 4) return { text: '{me} and {them} play for the title', vars };
    return { text: home ? '{me} open the series at home to {them}' : '{me} open the series on the court of {them}', vars };
  }
  if (w === need - 1 && l === need - 1) return { text: '{me} and {them} play it all in one game', vars };
  if (w === need - 1) return { text: round === 4 ? '{me}, one win away from the title' : '{me}, one win away from knocking out {them}', vars };
  if (l === need - 1) return { text: '{me} must win or go home against {them}', vars };
  if (w === l) return { text: '{me} and {them}, level at {w}-{l}', vars };
  if (w > l) return { text: home ? '{me} lead {w}-{l} and host {them}' : '{me} lead {w}-{l} and visit {them}', vars };
  return { text: home ? '{me} trail {w}-{l} and host {them}' : '{me} trail {w}-{l} and visit {them}', vars };
}

/** Headline of a game: the most telling thing your save knows about it. */
export function gameHeadline(input: HeadlineInput): Headline {
  const { me, them, game, before, myStar, theirStar, mine, theirs, postseason } = input;
  const special = input.special?.headline ? { text: input.special.headline, vars: {} } : undefined;
  if (special && input.special?.strong) return special;
  if (game.result) return playedHeadline(input);

  const teams = { me, them };
  const stars = myStar && theirStar ? { a: surname(myStar), b: surname(theirStar) } : null;
  const run = streakOf(before);

  if (postseason) {
    return stars ? { text: '{a} and {b}, face to face in the postseason', vars: stars } : { text: '{me} and {them}, face to face in the postseason', vars: teams };
  }
  if (run.result === 'W' && run.n >= 5) return { text: '{me} go for win number {n} in a row against {them}', vars: { ...teams, n: run.n + 1 } };
  if (mine && theirs) {
    const sameConference = mine.conference === theirs.conference;
    if (!sameConference && mine.rank === 1 && theirs.rank === 1) {
      return { text: '{me} against {them}: the two conference leaders meet', vars: teams };
    }
    if (sameConference && stars && mine.rank <= 4 && theirs.rank <= 4) {
      return {
        text: game.away ? '{a} visits {b}: #{ra} against #{rb} in the {conf}' : '{a} hosts {b}: #{ra} against #{rb} in the {conf}',
        vars: { ...stars, ra: mine.rank, rb: theirs.rank, conf: mine.conference },
      };
    }
  }
  if (special) return special;
  if (run.result === 'L' && run.n >= 3) return { text: '{me} look to end a run of {n} losses against {them}', vars: { ...teams, n: run.n } };

  const vs = before.filter((g) => g.rival === game.rival && g.result);
  const wins = vs.filter((g) => g.result === 'W').length;
  const last = vs[vs.length - 1];
  if (last?.result === 'L') return { text: '{me} look for revenge against {them}', vars: teams };
  if (wins >= 2 && wins === vs.length) return { text: '{me} go for the {n}-0 against {them}', vars: { ...teams, n: wins + 1 } };
  if (theirs?.rank === 1) {
    return {
      text: game.away ? '{me} visit {them}, leaders of the {conf}' : '{me} host {them}, leaders of the {conf}',
      vars: { ...teams, conf: theirs.conference },
    };
  }
  if (stars) return { text: game.away ? '{a} visits {b} and {them}' : '{a} hosts {b} and {them}', vars: { ...stars, them } };
  return { text: game.away ? '{me} visit {them}' : '{me} host {them}', vars: teams };
}
