import type { Game, PlayerProfile } from './gameDay';
import type { TeamStanding } from './standings';

/** The story of a game in one line. English source text with {vars}, translated with t(). */
export interface Headline {
  text: string;
  vars: Record<string, string | number>;
}

/**
 * The same stories for the header of a game, where they go on a single line: the teams are named
 * right under it, so the headline leaves them out.
 */
const SHORT: Record<string, string> = {
  '{me} beat {them} and make it {n} wins in a row': '{n} wins in a row',
  '{me} fall to {them} and make it {n} losses in a row': '{n} losses in a row',
  '{them} end the {n}-game winning streak of {me}': 'A run of {n} wins is over',
  '{me} beat {them} and end a run of {n} losses': 'A run of {n} losses is over',
  '{me} win on the court of {them}': '{me} win on the road',
  '{me} beat {them} at home': '{me} win at home',
  '{me} fall on the court of {them}': '{me} fall on the road',
  '{me} fall at home to {them}': '{me} fall at home',
  'The playoffs begin: {me} host {them}': 'The playoffs begin',
  'The playoffs begin: {me} visit {them}': 'The playoffs begin',
  '{me} and {them} play for the title': 'The title is at stake',
  '{me} open the series at home to {them}': 'The series opens at home',
  '{me} open the series on the court of {them}': 'The series opens on the road',
  '{me} and {them} play it all in one game': 'It all comes down to one game',
  '{me}, one win away from the title': 'One win away from the title',
  '{me}, one win away from knocking out {them}': 'One win away from the next round',
  '{me} must win or go home against {them}': 'Win or go home',
  '{me} and {them}, level at {w}-{l}': 'The series is level at {w}-{l}',
  '{me} lead {w}-{l} and host {them}': '{me} lead {w}-{l}',
  '{me} lead {w}-{l} and visit {them}': '{me} lead {w}-{l}',
  '{me} trail {w}-{l} and host {them}': '{me} trail {w}-{l}',
  '{me} trail {w}-{l} and visit {them}': '{me} trail {w}-{l}',
  '{a} and {b}, face to face in the postseason': '{a} vs. {b}',
  '{me} and {them}, face to face in the postseason': '{me} vs. {them}',
  '{me} go for win number {n} in a row against {them}': 'Going for {n} wins in a row',
  '{me} against {them}: the two conference leaders meet': 'The two conference leaders meet',
  '{a} visits {b}: #{ra} against #{rb} in the {conf}': '#{ra} against #{rb} in the {conf}',
  '{a} hosts {b}: #{ra} against #{rb} in the {conf}': '#{ra} against #{rb} in the {conf}',
  '{me} look to end a run of {n} losses against {them}': 'Time to end a run of {n} losses',
  '{me} look for revenge against {them}': '{me} look for revenge',
  '{me} go for the {n}-0 against {them}': '{me} go for the {n}-0',
  '{me} visit {them}, leaders of the {conf}': 'Against the leaders of the {conf}',
  '{me} host {them}, leaders of the {conf}': 'Against the leaders of the {conf}',
  '{a} visits {b} and {them}': '{a} visits {b}',
  '{a} hosts {b} and {them}': '{a} hosts {b}',
  '{me}, one win away from the playoffs': 'One win away from the playoffs',
  '{me} beat {them} and clinch a playoff spot': 'Into the playoffs',
  '{me} play {them} to stay alive': 'Win to stay alive',
  '{me} lose to {them} and miss the playoffs': 'No playoffs this year',
  '{me} beat {them} and stay alive': 'Still alive',
  '{me} can move into {spots} by beating {them}': 'A win moves them up',
  '{me} beat {them} and move into {spots}': 'A win that moves them up',
  '{me} lose to {them} and stay out of {spots}': 'A chance to move up slips away',
  '{me} defend their place in {spots} against {them}': 'Defending their place',
  '{me} lose to {them} and drop out of {spots}': 'A loss that drops them down',
  '{me} beat {them} and stay in {spots}': 'They hold on to their place',
  '{me} play {them} for first place in the {conf}': 'First place is at stake',
  '{me} beat {them} and take first place in the {conf}': 'New leaders of the {conf}',
  '{me} defend first place in the {conf} against {them}': 'First place is at stake',
  '{me} lose to {them} and drop from first place in the {conf}': 'First place is gone',
  '{me} and {them}, face to face in the {div} Division': 'Direct rivals in the {div}',
  '{me} and {them} are after the same spot': 'After the same spot',
  '{me} and {them} meet again after the last playoffs': 'A rematch of the last playoffs',
  '{me} and {them} renew their rivalry': 'An old rivalry',
  '{me} have a score to settle with {them}': 'A score to settle',
  '{me} and {them} meet at {arena}': 'A game at {arena}',
  '{p} scores {pts} and {me} edge {them}': '{p} scores {pts} points',
  '{p} scores {pts} and {me} beat {them}': '{p} scores {pts} points',
  '{me} rout {them} by {n} points': '{me} win by {n} points',
  '{me} beat {them} by a single point': '{me} win by a single point',
  '{me} beat {them} by just {n} points': '{me} win by just {n} points',
  '{p} leads {me} past {them} with {pts} points': '{p} leads with {pts} points',
};

/** The one-line version of a headline (the same one when it has none). */
export const shortHeadline = (text: string) => SHORT[text] ?? text;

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
