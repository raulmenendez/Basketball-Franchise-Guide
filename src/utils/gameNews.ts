import type { Lang } from '../i18n/PreferencesContext';
import type { SeasonId } from '../types/nba';
import { addDays, playoffsStart, postseasonStart } from './agenda';
import { type Game, type PlayerProfile, type RealGame, realScheduleAvailable, SEASON_GAMES } from './gameDay';
import type { EraId } from '../data/eras';
import { doubles, quartersOf } from './gameBox';
import { type GameStats, shotOf, statPair } from './gameStats';
import type { BoxPlayer } from './playerBoxOcr';
import type { Progress } from './progress';
import { gamesBehind, type TeamStanding, type WL } from './standings';

/**
 * The news of a game: the preview (how each team comes into it) before it is played and the report
 * after it. Sentences by rules from what your save knows: nothing is made up. Your save has no
 * results of the other teams, so a rival's last games are real life's, and the text says so.
 */

type Result = 'W' | 'L';
type T = (text: string, vars?: Record<string, string | number>) => string;
export type DatedGame = [day: string, game: Game];

/** What the sentences need to be written. */
export interface Voice {
  t: T;
  lang: Lang;
  /** Nickname of a team that season ("Bulls"). */
  nameOf: (id: string) => string;
  /** "14 Dec". */
  date: (day: string) => string;
}

export interface TeamStory {
  team: string;
  title: string;
  text: string;
  last: Result[];
  /** `last` are real life's results. */
  real: boolean;
}
export interface GamePreview {
  lead: string;
  me: TeamStory;
  rival: TeamStory;
  /** What happened between both, and since then. */
  history?: { title: string; text: string };
  /** In the playoffs, who could come next when the series goes well. */
  next?: { title: string; text: string };
  /** There are no standings of your save to say how the rival is doing in it. */
  missing: boolean;
}
export interface ReportPart {
  title: string;
  text: string;
  /** Your last results, up to this game. */
  last?: Result[];
  /** Your next games, to list them. */
  next?: NextGame[];
}
export interface NextGame {
  day: string;
  team: string;
  away: boolean;
  /** The rival's W-L in your standings. */
  wl?: string;
}
export interface GameReport {
  lead: string;
  parts: ReportPart[];
}

/** Games a team needs before its place, its form at home or its averages mean something. */
const MIN_PLACE = 10;
const MIN_VENUE = 6;
const MIN_SCORES = 5;
/** Next games the report looks at. */
const NEXT = 5;

/* Words ---------------------------------------------------------------- */

const WORDS: Record<Lang, string[]> = {
  es: ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
};
const PLACES: Record<Lang, string[]> = {
  es: ['', 'líderes', 'segundos', 'terceros', 'cuartos', 'quintos', 'sextos', 'séptimos', 'octavos', 'novenos', 'décimos', 'undécimos', 'duodécimos', 'decimoterceros', 'decimocuartos', 'decimoquintos'],
  en: ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth'],
};
export const wordIn = (lang: Lang) => (n: number) => WORDS[lang][n] ?? String(n);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** Two numbers that never break in two lines. */
export const pair = (a: number, b: number) => `${a}\u2011${b}`;
export const wlText = (r: WL) => pair(r.w, r.l);

/** «8.º», «8th». */
export function placeOrdinal(lang: Lang, rank: number) {
  if (lang === 'es') return `${rank}.º`;
  const end = rank % 100 > 10 && rank % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][rank % 10] ?? 'th');
  return `${rank}${end}`;
}

export function placeWord(lang: Lang, rank: number) {
  if (PLACES[lang][rank]) return PLACES[lang][rank];
  if (lang === 'es') return `${rank}.º`;
  return `${rank}th`;
}

/* Form ----------------------------------------------------------------- */

/** The last games in a row whose result is known, oldest first. */
export function lastOnes(games: DatedGame[]): DatedGame[] {
  let i = games.length;
  while (i > 0 && games[i - 1][1].result) i--;
  return games.slice(i);
}

interface Run {
  won: boolean;
  n: number;
}
/** The results in a row at the end, and the ones just before them. */
export function runs(list: DatedGame[]): [Run, Run] {
  const upTo = (end: number): Run => {
    const result = list[end]?.[1].result;
    let n = 0;
    while (result && end - n >= 0 && list[end - n][1].result === result) n++;
    return { won: result === 'W', n };
  };
  const last = upTo(list.length - 1);
  return [last, upTo(list.length - 1 - last.n)];
}

const wins = (list: DatedGame[]) => list.filter(([, g]) => g.result === 'W').length;
export const recordOf = (list: DatedGame[]): WL => ({ w: wins(list), l: list.length - wins(list) });
export const lastFive = (list: DatedGame[]) => list.slice(-5).map(([, g]) => g.result!);

/** The longest stretch (6 to 10 games) with a single win or a single loss. */
function oddOne(list: DatedGame[]): { won: boolean; n: number } | null {
  for (let n = Math.min(10, list.length); n >= 6; n--) {
    const w = wins(list.slice(-n));
    if (w === 1 || w === n - 1) return { won: w === 1, n };
  }
  return null;
}

/** Real games already played before a day, as games of that team. */
const realBefore = (list: RealGame[] | undefined, day: string): DatedGame[] =>
  (list ?? [])
    .filter((g) => g[0] < day && g[3] !== undefined && g[4] !== undefined)
    .map(([d, rival, away, pts, opp]) => [d, { rival, away: away === 1, result: pts! > opp! ? 'W' : 'L', score: [pts!, opp!] }]);

/** Whether the calendar has every game of the season, so what adds them all up can be said. */
export const isWhole = (era: EraId, season: SeasonId, regular: DatedGame[]) => realScheduleAvailable(era, season) || regular.length >= SEASON_GAMES;

const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
const scoresOf = (list: DatedGame[]) => list.flatMap(([, g]) => (g.score ? [g.score] : []));

/** The season's highs and lows a game set, best told first. Only when every game before it has its score. */
function marksOf(game: Game, prior: DatedGame[], whole: boolean): string[] {
  const scores = scoresOf(prior);
  if (!game.score || !whole || scores.length < MIN_SCORES || scores.length < prior.length) return [];
  const [pts, opp] = game.score;
  const [mine, theirs] = [scores.map((s) => s[0]), scores.map((s) => s[1])];
  const marks: [boolean, string][] = [
    [pts > Math.max(...mine), 'Their highest score of the season'],
    [opp < Math.min(...theirs), 'Their best defense of the season'],
    [pts < Math.min(...mine), 'Their lowest score of the season'],
    [opp > Math.max(...theirs), 'The most points a rival has scored on them this season'],
  ];
  return marks.filter(([is]) => is).map(([, title]) => title);
}

/** What their last five games have in common: close finishes, or more (or fewer) points than before. */
function trendLine({ t, lang }: Voice, list: DatedGame[]): string {
  const scores = scoresOf(list);
  if (scores.length < list.length || scores.length < 5) return '';
  const five = scores.slice(-5);
  const close = five.filter(([a, b]) => Math.abs(a - b) <= 5).length;
  if (close >= 3) return t('{n} of their last five games were decided by five points or fewer.', { n: cap(wordIn(lang)(close)) });
  const rest = scores.slice(0, -5);
  if (rest.length < MIN_SCORES) return '';
  const change = [0, 1].map((i) => Math.round(average(five.map((x) => x[i])) - average(rest.map((x) => x[i]))));
  const i = Math.abs(change[0]) >= Math.abs(change[1]) ? 0 : 1;
  if (Math.abs(change[i]) < 5) return '';
  const vars = { avg: average(five.map((x) => x[i])).toFixed(1), d: Math.abs(change[i]) };
  if (i === 0) return t(change[0] > 0 ? 'They average {avg} points over their last five games, {d} more than before.' : 'They average {avg} points over their last five games, {d} fewer than before.', vars);
  return t(change[1] > 0 ? 'They allow {avg} points a game over their last five, {d} more than before.' : 'They allow {avg} points a game over their last five, {d} fewer than before.', vars);
}

/* The preview ---------------------------------------------------------- */

export function formTitle({ t, lang }: Voice, games: DatedGame[]): string {
  const word = wordIn(lang);
  const [run, prior] = runs(games);
  const odd = oddOne(games);
  if (odd && run.n < 5) return odd.won ? t('One win in {n} games', { n: word(odd.n) }) : t('Just one loss in {n} games', { n: word(odd.n) });
  if (run.won && run.n >= 2 && prior.n >= 3) return cap(t('{n} wins to climb out of the hole', { n: word(run.n) }));
  if (run.n >= 2) return cap(t(run.won ? '{n} wins in a row' : '{n} losses in a row', { n: word(run.n) }));
  if (prior.n >= 3) return t(run.won ? 'A run of {n} losses is over' : 'A run of {n} wins is over', { n: word(prior.n) });
  if (games.length < 5) return t(run.won ? 'They won their last game' : 'They lost their last game');
  const ten = games.slice(-10);
  const pct = wins(ten) / ten.length;
  return t(pct >= 0.6 ? 'In good form' : pct <= 0.4 ? 'Wins are hard to come by' : 'Up and down');
}

const where = ({ t, nameOf }: Voice, g: Game) => t(g.away ? 'on the court of the {them}' : 'at home against the {them}', { them: nameOf(g.rival) });
/** «at home against the Knicks (101-99)». */
export const whereAndScore = (v: Voice, g: Game) => `${where(v, g)}${g.score ? ` (${pair(...g.score)})` : ''}`;

/** Their last game, and whether they play two days in a row. */
function lastGameLine(v: Voice, games: DatedGame[], real: boolean, day: string, eve: Game | undefined): string {
  const { t, lang } = v;
  const word = wordIn(lang);
  const last = games[games.length - 1];
  const yesterday = addDays(day, -1);
  if (last && !real && last[0] === yesterday) {
    return t(last[1].result === 'W' ? 'They won {game} yesterday and play for the second day in a row.' : 'They lost {game} yesterday and play for the second day in a row.', { game: whereAndScore(v, last[1]) });
  }
  const out: string[] = [];
  if (last) {
    const [run, prior] = runs(games);
    const game = whereAndScore(v, last[1]);
    if (real) out.push(t(run.won ? 'Their last real game was a win {game} on {day}.' : 'Their last real game was a loss {game} on {day}.', { game, day: v.date(last[0]) }));
    else if (run.won && run.n >= 2 && prior.n >= 3) out.push(t('They had lost {a} in a row and have won their last {b}, the latest {game}.', { a: word(prior.n), b: word(run.n), game }));
    else out.push(t(run.won ? 'Their last game was a win {game}.' : 'Their last game was a loss {game}.', { game }));
  }
  if (eve) out.push(t('By the schedule they played {game} yesterday, so this would be their second game in two days.', { game: where(v, eve) }));
  return out.join(' ');
}

const settled = (s: TeamStanding | undefined): s is TeamStanding => Boolean(s && s.wl.w + s.wl.l >= MIN_PLACE);

/** «Third in the East». */
function placeText({ t, lang }: Voice, s: TeamStanding, size: number): string {
  const conf = t(s.conference);
  return s.rank === size ? t('last in the {conf}', { conf }) : t('{place} in the {conf}', { place: placeWord(lang, s.rank), conf });
}

/** W-L and distance to the first of the conference. `titled`: the title already gives the place. */
function placeLine(v: Voice, s: TeamStanding, table: TeamStanding[], titled: boolean): string {
  const { t } = v;
  const other = table.find((x) => x.rank === (s.rank === 1 ? 2 : 1));
  const gap = other ? Math.abs(gamesBehind(other.wl, s.wl)) : 0;
  const games = String(gap).replace('.5', '½').replace(/^0½/, '½');
  const vars = { place: placeText(v, s, table.length), wl: wlText(s.wl), games };
  const tail = !other
    ? ''
    : gap === 0
      ? t(s.rank === 1 ? ', level with the second' : ', level with the first')
      : t(s.rank === 1 ? (gap <= 1 ? ', {games} game ahead of the second' : ', {games} games ahead of the second') : gap <= 1 ? ', {games} game behind the first' : ', {games} games behind the first', vars);
  return `${t(titled ? 'Their record is {wl}' : 'They are {place} ({wl})', vars)}${tail}.`;
}

/** Home record if they play at home, away record if not, when it says something. */
function venueLine({ t }: Voice, games: DatedGame[], home: boolean, real: boolean): string {
  const list = games.filter(([, g]) => Boolean(g.away) !== home);
  if (list.length < MIN_VENUE) return '';
  const pct = wins(list) / list.length;
  if (pct > 0.4 && pct < 0.6) return '';
  const vars = { wl: wlText(recordOf(list)) };
  const good = pct >= 0.6;
  if (real) {
    if (home) return t(good ? 'In real life they are strong at home ({wl}).' : 'In real life they struggle at home ({wl}).', vars);
    return t(good ? 'In real life they travel well ({wl}).' : 'In real life they struggle on the road ({wl}).', vars);
  }
  if (home) return t(good ? 'They are strong at home ({wl}).' : 'They struggle at home ({wl}).', vars);
  return t(good ? 'They travel well ({wl}).' : 'They struggle on the road ({wl}).', vars);
}

/** Their last meeting told again (what its report said), how you have done since and how the season series goes. */
function historyOf(v: Voice & { myTeam: string }, names: { me: string; them: string }, [day, game]: DatedGame, past: DatedGame[], met: DatedGame[], whole: boolean): GamePreview['history'] {
  const { t, lang } = v;
  const word = wordIn(lang);
  const prior = past.filter(([d]) => d < day);
  const since = past.filter(([d]) => d > day);
  const text: string[] = [];
  if (game.score) {
    const [pts, opp] = game.score;
    const scores = scoresOf(prior);
    const vars = { ...names, pts, opp, place: t(game.away ? 'on the road' : 'at home') };
    const mark = marksOf(game, prior, whole)[0];
    const d = scores.length >= MIN_SCORES ? Math.round(pts - average(scores.map((x) => x[0]))) : 0;
    const gap = Math.abs(pts - opp);
    if (gap <= 5) text.push(t(gap === 1 ? 'That game, {place}, was decided by a single point.' : 'That game, {place}, was decided by just {gap} points.', { ...vars, gap }));
    else if (gap >= 20) text.push(t('That game, {place}, was a rout: {gap} points apart.', { ...vars, gap }));
    if (mark) text.push(t('For the {me} it was {mark}.', { ...names, mark: lower(t(mark)) }));
    else if (Math.abs(d) >= 5) text.push(t(d > 0 ? 'That day the {me} scored {pts}, {d} above their average until then.' : 'That day the {me} scored {pts}, {d} below their average until then.', { ...vars, d: Math.abs(d) }));
  }
  if (game.stats) {
    // The most telling number of that day.
    const { shooting, ball } = factsOf(v, game, game.stats);
    const top = [...shooting, ...ball].sort((a, b) => b.weight - a.weight)[0];
    if (top?.weight >= 1) text.push(top.text);
  }
  text.push(...rivalStar(v, game));
  if (since.length >= 2 && since.every(([, g]) => g.result)) {
    const w = wins(since);
    const vars = { ...names, n: word(since.length), w: lang === 'es' && w === 1 ? 'uno' : word(w) };
    text.push(w === since.length ? t(w === 2 ? 'Since then the {me} have won both of their games.' : 'Since then the {me} have won all {n} of their games.', vars) : w === 0 ? t(since.length === 2 ? 'Since then the {me} have lost both of their games.' : 'Since then the {me} have lost all {n} of their games.', vars) : t('Since then the {me} have won {w} of {n} games.', vars));
  }
  if (whole && met.length >= 2 && met.every(([, g]) => g.result)) {
    const { w, l } = recordOf(met);
    text.push(w === l ? t('The season series is level at {wl}.', { wl: pair(w, l) }) : t('The {team} lead the season series {wl}.', { team: w > l ? names.me : names.them, wl: pair(Math.max(w, l), Math.min(w, l)) }));
  }
  return text.length ? { title: t(game.result === 'W' ? 'The {me} know how to beat them' : 'The {me} have a score to settle', names), text: text.join(' ') } : undefined;
}

export interface PreviewInput extends Voice {
  era: EraId;
  season: SeasonId;
  day: string;
  game: Game;
  /** Day your save is on. */
  today: string;
  myTeam: string;
  /** Your games of the season, oldest first. */
  games: DatedGame[];
  standings: Record<string, TeamStanding>;
  /** The standings have enough teams for their places to mean something. */
  ranked: (id: string) => boolean;
  realSchedule: Record<string, RealGame[]> | null;
  /** How the teams move through your standings. */
  moves: Progress;
  stars: { mine?: PlayerProfile; theirs?: PlayerProfile };
  /** Names of the injured players of each side. */
  hurt: { mine: string[]; theirs: string[] };
}

/** The star of a team, and who is missing. */
export const peopleLines = ({ t }: Voice, star: PlayerProfile | undefined, hurt: string[]) => [
  star ? t('Their leading man is {name} ({pts} points a game in real life).', { name: star.player.name, pts: star.pts.toFixed(1) }) : '',
  hurt.length ? t('Out injured: {names}.', { names: hurt.slice(0, 3).join(', ') }) : '',
];

/** Into or out of the playoff places, or a stretch unlike the rest of the season. */
const movesLine = (moves: Progress, id: string) => (moves.playoffs(id) ?? moves.pace(id))?.text ?? '';

export function gamePreview(x: PreviewInput): GamePreview {
  const { t, lang, nameOf, day, game, myTeam, standings, realSchedule } = x;
  const v: Voice = x;
  const regular = x.games.filter(([d]) => d < postseasonStart(x.season));
  const whole = isWhole(x.era, x.season, regular);
  const before = regular.filter(([d]) => d < day);
  // Looking at a game further ahead, the ones in between are still to be played.
  const past = before.filter(([d, g]) => d < x.today || g.result);
  const mine = lastOnes(past);
  const theirReal = realBefore(realSchedule?.[game.rival], day);
  // The rival's calendar is the real one only while yours is.
  const follows = realSchedule?.[myTeam]?.some((g) => g[0] === day && g[1] === game.rival);
  const theirEve = follows ? realSchedule?.[game.rival]?.find((g) => g[0] === addDays(day, -1)) : undefined;
  const placeOf = (id: string) => (x.ranked(id) && settled(standings[id]) ? standings[id] : undefined);
  const tableOf = (s: TeamStanding) => Object.values(standings).filter((o) => o.conference === s.conference);

  const myPlace = placeOf(myTeam);
  const theirPlace = placeOf(game.rival);
  const myEve = before.find(([d]) => d === addDays(day, -1))?.[1];
  const latest = mine[mine.length - 1];
  const mark = latest && marksOf(latest[1], past.slice(0, -1), whole)[0];
  const me: TeamStory = {
    team: myTeam,
    real: false,
    last: lastFive(mine),
    title: mine.length ? formTitle(v, mine) : before.length || !whole ? t('Their latest results are missing') : t('Their season starts here'),
    text: [
      lastGameLine(v, mine, false, day, myEve),
      mark ? t('It was {mark}.', { mark: lower(t(mark)) }) : '',
      trendLine(v, mine),
      x.moves.climb(myTeam)?.text ?? (myPlace ? placeLine(v, myPlace, tableOf(myPlace), false) : ''),
      movesLine(x.moves, myTeam),
      // Only every game of the season says how they do at home or away.
      whole && mine.length === past.length ? venueLine(v, mine, !game.away, false) : '',
      ...peopleLines(x, x.stars.mine, x.hurt.mine),
    ].filter(Boolean).join(' '),
  };

  const wl = standings[game.rival]?.wl;
  const rival: TeamStory = {
    team: game.rival,
    real: theirReal.length > 0,
    last: lastFive(theirReal),
    title: theirPlace
      ? cap(placeText(v, theirPlace, tableOf(theirPlace).length))
      : theirReal.length
        ? t('In real life, {what}', { what: lower(formTitle(v, theirReal)) })
        : wl
          ? t('They come in at {wl}', { wl: wlText(wl) })
          : x.stars.theirs
            ? t('With {name} at the front', { name: x.stars.theirs.player.name })
            : t('The rival'),
    text: [
      theirPlace ? x.moves.climb(game.rival)?.text ?? placeLine(v, theirPlace, tableOf(theirPlace), true) : theirReal.length ? t('Their real record is {wl}.', { wl: wlText(recordOf(theirReal)) }) : '',
      movesLine(x.moves, game.rival),
      lastGameLine(v, theirReal, true, day, theirEve && { rival: theirEve[1], away: theirEve[2] === 1 }),
      venueLine(v, theirReal, Boolean(game.away), true),
      ...peopleLines(x, x.stars.theirs, x.hurt.theirs),
    ].filter(Boolean).join(' '),
  };

  /* The opening: how their last meeting went, and what sets this one apart. */
  const names = { me: nameOf(myTeam), them: nameOf(game.rival) };
  const lead: string[] = [];
  const met = past.filter(([, g]) => g.rival === game.rival);
  const last = met[met.length - 1];
  if (last?.[1].result) {
    const [d, g] = last;
    const won = g.result === 'W';
    const score = g.score ? ` (${pair(Math.max(...g.score), Math.min(...g.score))})` : '';
    lead.push(t('In their last meeting, on {day}, the {w} beat the {l}{score}.', { day: x.date(d), w: won ? names.me : names.them, l: won ? names.them : names.me, score }));
  } else if (whole && !before.some(([, g]) => g.rival === game.rival)) {
    lead.push(t('The {me} and the {them} meet for the first time this season.', names));
  }
  if (myPlace && theirPlace && myPlace.conference === theirPlace.conference && Math.abs(gamesBehind(myPlace.wl, theirPlace.wl)) <= 2) {
    lead.push(t('They are close in the {conf}: {a} and {b}.', { conf: t(myPlace.conference), a: `${names.me} ${wlText(myPlace.wl)}`, b: `${names.them} ${wlText(theirPlace.wl)}` }));
  }
  if (!lead.length) lead.push(t(game.away ? 'The {me} visit the {them}.' : 'The {me} host the {them}.', names));
  return { lead: lead.join(' '), me, rival, history: last?.[1].result ? historyOf(x, names, last, past, met, whole) : undefined, missing: !wl };
}

/* The report ----------------------------------------------------------- */

export interface ReportInput extends Voice {
  era: EraId;
  season: SeasonId;
  day: string;
  /** A game with its result. */
  game: Game;
  myTeam: string;
  /** Your games of the season, oldest first. */
  games: DatedGame[];
  /** Your W-L today, and your place when it means something. */
  record: WL;
  place?: TeamStanding;
  /** How your team moves through your standings, up to those read right after this game. */
  moves?: Progress;
  /** Teams in your conference. */
  size: number;
  standings: Record<string, TeamStanding>;
  /** The standings have enough teams for their places to mean something. */
  ranked: (id: string) => boolean;
  /** The same game in real life, when it was played. */
  realGame?: RealGame;
  /** How the season series goes is already told. */
  seriesTold?: boolean;
  /** A playoff game: what it leaves in the series, in place of the season. */
  series?: { lead: string; parts: ReportPart[] };
}

interface Fact {
  /** How much it says about the game: the most telling one gives the title. */
  weight: number;
  title: string;
  text: string;
}

/** What the team stats say, in two groups: the shooting, and the rebounds and the ball. */
export function factsOf({ t, nameOf, myTeam }: Voice & { myTeam: string }, game: Game, stats: GameStats): { shooting: Fact[]; ball: Fact[] } {
  const names = [nameOf(myTeam), nameOf(game.rival)];
  const winner = game.result === 'W' ? 0 : 1;
  /** Both numbers, from the side that has more. */
  const lead = (key: Parameters<typeof statPair>[1]) => {
    const pair = statPair(stats, key);
    if (!pair) return undefined;
    const side = pair[0] >= pair[1] ? 0 : 1;
    return { side, gap: pair[side] - pair[1 - side], vars: { a: names[side], b: names[1 - side], x: Math.round(pair[side]), y: Math.round(pair[1 - side]) } };
  };
  const shooting: Fact[] = [];
  const ball: Fact[] = [];
  const fg = lead('fg');
  if (fg) {
    shooting.push(fg.gap >= 2
      ? { weight: fg.side === winner ? fg.gap / 5 : 0, title: t('The {a} shot better', fg.vars), text: t('The {a} made {x}% of their shots, to {y}% for the {b}.', fg.vars) }
      : { weight: 0, title: t('The shooting'), text: t('Both teams shot about the same: {x}% the {a} and {y}% the {b}.', fg.vars) });
  }
  const shots = (key: 'three' | 'ft') => stats[key]?.map(shotOf);
  const threes = shots('three');
  if (threes?.[0] && threes[1]) {
    const side = threes[0].made >= threes[1].made ? 0 : 1;
    const [p, q] = [threes[side]!, threes[1 - side]!];
    const vars = { a: names[side], b: names[1 - side], x: p.made, xt: p.tried, y: q.made, yt: q.tried };
    shooting.push({ weight: side === winner ? (p.made - q.made) / 4 : 0, title: t('The three-pointer tipped the game'), text: t('From three, the {a} made {x} of {xt} and the {b} {y} of {yt}.', vars) });
  }
  const free = shots('ft');
  if (free?.[0] && free[1] && Math.abs(free[0].made - free[1].made) >= 6) {
    const side = free[0].made > free[1].made ? 0 : 1;
    const vars = { a: names[side], b: names[1 - side], x: free[side]!.made, y: free[1 - side]!.made };
    shooting.push({ weight: side === winner ? (free[side]!.made - free[1 - side]!.made) / 10 : 0, title: t('The free throws tipped the game'), text: t('The {a} scored {x} free throws, to {y} for the {b}.', vars) });
  }
  const more = (list: Fact[], key: Parameters<typeof statPair>[1], from: number, unit: number, title: string, text: string) => {
    const x = lead(key);
    if (x && x.gap >= from) list.push({ weight: x.side === winner || key === 'reb' || key === 'tov' ? x.gap / unit : 0, title: t(title, x.vars), text: t(text, x.vars) });
  };
  more(shooting, 'paint', 10, 14, 'The {a} ruled the paint', 'The {a} scored {x} points in the paint, to {y} for the {b}.');
  more(ball, 'reb', 4, 8, 'The {a} ruled the boards', 'The {a} won the rebounds {x} to {y}.');
  more(ball, 'oreb', 4, 8, 'The {a} got the second chances', 'The {a} took {x} offensive rebounds, to {y} for the {b}.');
  more(ball, 'tov', 4, 5, 'The {a} did not look after the ball', 'The {a} lost the ball {x} times, to {y} for the {b}.');
  more(ball, 'ast', 6, 12, 'The {a} moved the ball better', 'The {a} gave {x} assists, to {y} for the {b}.');
  more(ball, 'fastBreak', 8, 12, 'The {a} won it on the run', 'On the break, the {a} scored {x} points, to {y} for the {b}.');
  more(ball, 'bench', 12, 18, 'The bench of the {a} stood out', 'The bench of the {a} scored {x} points, to {y} for the bench of the {b}.');
  return { shooting, ball };
}

/** The stats of the game as blocks of the report. */
/** «23 points, 10 rebounds and 6 assists»: only what stands out besides the points. */
function lineOf({ t }: Voice, p: BoxPlayer): string {
  const more = [
    (p.reb ?? 0) >= 5 ? t('{n} rebounds', { n: p.reb! }) : '',
    (p.ast ?? 0) >= 5 ? t('{n} assists', { n: p.ast! }) : '',
  ].filter(Boolean);
  const all = [t('{n} points', { n: p.pts }), ...more];
  return all.length === 1 ? all[0] : t('{a} and {b}', { a: all.slice(0, -1).join(', '), b: all[all.length - 1] });
}

/** Whoever scored the most in a team; undefined when a name is missing or too many share it. */
function topOf(list: BoxPlayer[] | undefined): BoxPlayer[] | undefined {
  const top = list?.filter((p) => p.pts === list[0].pts);
  return top?.length && top.length <= 2 && top[0].pts >= 10 && top.every((p) => p.name) ? top : undefined;
}

/** The rival's best scorer the last time, to keep an eye on. */
export function rivalStar({ t, nameOf }: Voice, game: Game): string[] {
  const top = topOf(game.box?.players?.[1]);
  return top?.length === 1 ? [t('The top scorer of the {them} that day was {name}, with {n} points.', { them: nameOf(game.rival), name: top[0].name, n: top[0].pts })] : [];
}

/** How the score moved from quarter to quarter. */
function quartersPart({ t, nameOf, myTeam, game }: ReportInput): ReportPart | null {
  const quarters = quartersOf(game.box, game.score);
  if (!quarters || !game.score) return null;
  // From the side of the winner.
  const [ours, theirs] = game.result === 'W' ? quarters : [quarters[1], quarters[0]];
  const names = { w: nameOf(game.result === 'W' ? myTeam : game.rival), l: nameOf(game.result === 'W' ? game.rival : myTeam) };
  const upTo = (list: number[], n: number) => list.slice(0, n).reduce((a, b) => a + b, 0);
  /** The winner's lead after each quarter. */
  const leads = [1, 2, 3, 4].map((n) => upTo(ours, n) - upTo(theirs, n));
  const half = { ...names, x: upTo(ours, 2), y: upTo(theirs, 2), score: pair(Math.max(upTo(ours, 2), upTo(theirs, 2)), Math.min(upTo(ours, 2), upTo(theirs, 2))) };
  const after = ['after the first quarter', 'at half-time', 'after the third quarter'];
  const worst = [0, 1, 2].reduce((a, b) => (leads[b] <= leads[a] ? b : a));
  const extra = ours.length - 4;
  const text: string[] = [];
  let title = t('Quarter by quarter');
  if (leads[worst] <= -5) {
    title = t('The {w} came from behind', names);
    text.push(t('The {w} were {n} points down {when} and turned it around.', { ...names, n: -leads[worst], when: t(after[worst]) }));
  } else if (leads.slice(0, 3).every((n) => n > 0)) {
    if (!extra) title = t('The {w} were ahead from the first quarter', names);
    text.push(t('The {w} finished every quarter in the lead, with {score} at half-time.', half));
  } else if (leads[1] === 0) text.push(t('At half-time they were level at {x}.', half));
  else text.push(t(leads[1] > 0 ? 'At half-time the {w} led {score}.' : 'At half-time the {l} led {score}.', half));
  if (extra > 0) {
    title = t('It took overtime');
    text.push(t(extra === 1 ? 'They were level at {x} after four quarters, and overtime decided it.' : 'They were level at {x} after four quarters, and it took {n} overtimes.', { x: upTo(ours, 4), n: extra }));
  }
  const best = [0, 1, 2, 3].reduce((a, b) => (ours[b] - theirs[b] > ours[a] - theirs[a] ? b : a));
  if (ours[best] - theirs[best] >= 8) text.push(t('The best quarter of the {w} was {q}, {score}.', { ...names, q: t(['the first', 'the second', 'the third', 'the fourth'][best]), score: pair(ours[best], theirs[best]) }));
  return { title, text: text.join(' ') };
}

/** Who stood out in each team. */
function playersPart(x: ReportInput): ReportPart | null {
  const { t, nameOf, myTeam, game } = x;
  const sides = game.box?.players;
  if (!sides) return null;
  const tops = sides.map(topOf);
  const text: string[] = [];
  // The winners first.
  for (const i of game.result === 'W' ? [0, 1] : [1, 0]) {
    const top = tops[i];
    const team = nameOf(i ? game.rival : myTeam);
    if (top?.length === 2) text.push(t('{a} and {b} led the {team} with {n} points each.', { a: top[0].name, b: top[1].name, team, n: top[0].pts }));
    else if (top) text.push(t('{name} led the {team} with {line}.', { name: top[0].name, team, line: lineOf(x, top[0]) }));
    const others = sides[i].filter((p) => p.name && !top?.includes(p));
    for (const p of others.filter((o) => doubles(o) >= 2).slice(0, 2)) text.push(t(doubles(p) === 3 ? '{name} had a triple-double: {line}.' : '{name} had a double-double: {line}.', { name: p.name, line: lineOf(x, p) }));
    const boards = Math.max(...sides[i].map((p) => p.reb ?? 0));
    const rebounder = others.find((p) => p.reb === boards && doubles(p) < 2);
    if (rebounder && boards >= 12) text.push(t('{name} took {n} rebounds.', { name: rebounder.name, n: boards }));
  }
  if (!text.length) return null;
  const star = tops.flatMap((top) => (top?.length === 1 ? top : [])).sort((a, b) => b.pts - a.pts)[0];
  const best = star && sides.every((list) => !list.length || list[0].pts <= star.pts) ? star : undefined;
  return { title: best && best.pts >= 20 ? t('{name} went for {n}', { name: best.name, n: best.pts }) : t('Who stood out'), text: text.join(' ') };
}

function statsParts(x: ReportInput): ReportPart[] {
  return [quartersPart(x), playersPart(x), ...numbersParts(x)].filter((p): p is ReportPart => Boolean(p));
}

function numbersParts(x: ReportInput): ReportPart[] {
  if (!x.game.stats) return [];
  const { shooting, ball } = factsOf(x, x.game, x.game.stats);
  const part = (facts: Fact[], plain: string): ReportPart | null => {
    if (!facts.length) return null;
    const top = facts.reduce((a, b) => (b.weight > a.weight ? b : a));
    return { title: top.weight >= 1 ? top.title : x.t(plain), text: facts.map((f) => f.text).join(' ') };
  };
  return [part(shooting, 'The shooting'), part(ball, 'Rebounds and the ball')].filter((p): p is ReportPart => p !== null);
}

/** What the score says next to your other games: highs and lows, and the averages. */
function scorePart({ t, nameOf, myTeam }: ReportInput, game: Game, prior: DatedGame[], whole: boolean): ReportPart | null {
  if (!game.score) return null;
  const scores = scoresOf(prior);
  if (scores.length < MIN_SCORES) return null;
  const [pts, opp] = game.score;
  const names = { me: nameOf(myTeam), them: nameOf(game.rival) };
  const forAvg = average(scores.map((s) => s[0]));
  const oppAvg = average(scores.map((s) => s[1]));
  const [dFor, dOpp] = [Math.round(pts - forAvg), Math.round(opp - oppAvg)];
  const text: string[] = [
    dFor === 0
      ? t('The {me} scored {pts} points, right on their average.', { ...names, pts })
      : t(dFor > 0 ? 'The {me} scored {pts} points, {d} above their average ({avg}).' : 'The {me} scored {pts} points, {d} below their average ({avg}).', { ...names, pts, d: Math.abs(dFor), avg: forAvg.toFixed(1) }),
    dOpp === 0
      ? t('They allowed {opp}, as many as usual.', { opp })
      : t(dOpp > 0 ? 'They allowed {opp}, {d} more than usual ({avg}).' : 'They allowed {opp}, {d} fewer than usual ({avg}).', { opp, d: Math.abs(dOpp), avg: oppAvg.toFixed(1) }),
  ];
  const all = whole && scores.length === prior.length;
  const found = marksOf(game, prior, whole);
  const won = game.result === 'W';
  const margins = scores.map((s) => (won ? s[0] - s[1] : s[1] - s[0]));
  if (all && Math.abs(pts - opp) > Math.max(0, ...margins)) text.push(t(won ? 'It is their biggest win of the season so far.' : 'It is their heaviest loss of the season so far.'));
  if (found[1]) text.push(`${t(found[1])}.`);
  const title = found[0]
    ?? (won
      ? dOpp <= -5 && -dOpp >= dFor ? 'The defense made the difference' : dFor >= 5 ? 'More points than usual' : 'The score'
      : dFor <= -5 && -dFor >= dOpp ? 'Short on points' : dOpp >= 5 ? 'Too many points allowed' : 'The score');
  return { title: t(title), text: text.join(' ') };
}

/** How the same game went in real life. */
function realPart({ t, nameOf, myTeam, game, realGame }: ReportInput): ReportPart | null {
  if (!realGame || realGame[3] === undefined || realGame[4] === undefined) return null;
  const [, , , pts, opp, best] = realGame;
  const won = pts > opp;
  const vars = { me: nameOf(myTeam), them: nameOf(game.rival), score: pair(Math.max(pts, opp), Math.min(pts, opp)) };
  const text = [t(won ? 'The real {me} beat the {them} ({score}).' : 'The real {me} lost to the {them} ({score}).', vars)];
  if (best) text.push(t(best[0].includes(' / ') ? 'Their top scorers were {name}, with {n} points.' : 'Their top scorer was {name}, with {n} points.', { name: best[0], n: best[1] }));
  const same = won === (game.result === 'W');
  return { title: t(same ? (won ? 'They also won in real life' : 'They also lost in real life') : won ? 'In real life they won' : 'In real life they lost'), text: text.join(' ') };
}

/** Your next games: road trips and home stands, two days in a row and the toughest rival. */
function nextPart(x: ReportInput, after: DatedGame[], whole: boolean): ReportPart | null {
  const { t, lang, nameOf, standings } = x;
  const word = wordIn(lang);
  if (!after.length) return null;
  const list = after.slice(0, NEXT);
  const away = Boolean(list[0][1].away);
  let row = after.findIndex(([, g]) => Boolean(g.away) !== away);
  if (row < 0) row = after.length;
  const text: string[] = [];
  const stays = Boolean(x.game.away) === away;
  const trip = whole && !stays && row >= 3;
  // With a month missing from your calendar, games in a row may not be so.
  if (whole && row >= 2) {
    const [, back] = after[row] ?? [];
    if (!trip) text.push(t(away ? (stays ? 'They stay on the road for {n} more games.' : 'They leave home for {n} games in a row.') : stays ? 'They stay at home for {n} more games.' : 'They go back home for {n} games in a row.', { n: word(row) }));
    if (back) text.push(t(away ? 'They play at home again on {day}, against the {them}.' : 'They go on the road again on {day}, against the {them}.', { day: x.date(after[row][0]), them: nameOf(back.rival) }));
  } else {
    text.push(t(away ? 'Next, on {day}, they visit the {them}.' : 'Next, on {day}, they host the {them}.', { day: x.date(list[0][0]), them: nameOf(list[0][1].rival) }));
  }
  const days = [[x.day, x.game] as DatedGame, ...list];
  const twice = days.findIndex(([d], i) => i > 0 && d === addDays(days[i - 1][0], 1));
  if (twice > 0) text.push(twice === 1 ? t('They play again the day after this game.') : t('They play two days in a row on {a} and {b}.', { a: x.date(days[twice - 1][0]), b: x.date(days[twice][0]) }));
  // Only once every rival of the list is known: one left out could be the toughest.
  const pct = (s: TeamStanding) => s.wl.w / (s.wl.w + s.wl.l);
  const rivals = [...new Set(list.map(([, g]) => g.rival))].map((id) => ({ id, s: standings[id] }));
  if (rivals.length >= 2 && rivals.every(({ id, s }) => x.ranked(id) && settled(s))) {
    const [hardest] = rivals.sort((a, b) => pct(b.s) - pct(a.s));
    const size = Object.values(standings).filter((o) => o.conference === hardest.s.conference).length;
    if (pct(hardest.s) > 0.5) text.push(t('The toughest rival is the {them} ({wl}), {place}.', { them: nameOf(hardest.id), wl: wlText(hardest.s.wl), place: placeText(x, hardest.s, size) }));
  }
  return {
    title: trip ? cap(t(away ? 'A road trip of {n} games' : 'A home stand of {n} games', { n: word(row) })) : t('What comes next'),
    text: text.join(' '),
    next: list.map(([d, g]) => ({ day: d, team: g.rival, away: Boolean(g.away), wl: standings[g.rival] && wlText(standings[g.rival].wl) })),
  };
}

export function gameReport(x: ReportInput): GameReport {
  const { t, lang, nameOf, day, game, myTeam } = x;
  const word = wordIn(lang);
  const won = game.result === 'W';
  const names = { me: nameOf(myTeam), them: nameOf(game.rival) };
  const start = postseasonStart(x.season);
  const postseason = day >= start;
  const stage = x.games.filter(([d]) => d >= start === postseason);
  const before = stage.filter(([d]) => d < day);
  const after = stage.filter(([d]) => d > day);
  const whole = !postseason && isWhole(x.era, x.season, stage);

  /* The opening: the result and how close it was. */
  const gap = game.score ? Math.abs(game.score[0] - game.score[1]) : undefined;
  const place = t(game.away ? 'on the road' : 'at home');
  const vars = { ...names, place, score: game.score ? ` (${pair(...game.score)})` : '', gap: gap ?? 0 };
  const lead = won
    ? gap !== undefined && gap >= 20 ? t('The {me} routed the {them} {place}{score}.', vars)
      : gap !== undefined && gap >= 10 ? t('The {me} beat the {them} comfortably {place}{score}.', vars)
      : gap === 1 ? t('The {me} beat the {them} by a single point {place}{score}.', vars)
      : gap !== undefined && gap <= 5 ? t('The {me} beat the {them} by just {gap} points {place}{score}.', vars)
      : t('The {me} beat the {them} {place}{score}.', vars)
    : gap !== undefined && gap >= 20 ? t('The {me} were routed by the {them} {place}{score}.', vars)
      : gap !== undefined && gap >= 10 ? t('The {me} lost clearly to the {them} {place}{score}.', vars)
      : gap === 1 ? t('The {me} lost to the {them} by a single point {place}{score}.', vars)
      : gap !== undefined && gap <= 5 ? t('The {me} lost to the {them} by just {gap} points {place}{score}.', vars)
      : t('The {me} lost to the {them} {place}{score}.', vars);

  /* What it leaves: the run, the record, the meetings and what comes next. */
  const leaves: string[] = [];
  const list = lastOnes([...before, [day, game]]);
  const [run, prior] = runs(list);
  const latest = !after.some(([, g]) => g.result);
  const met = before.filter(([, g]) => g.rival === game.rival);
  if (postseason) {
    const series = [...met.filter(([d]) => d >= playoffsStart(x.season)), [day, game] as DatedGame];
    if (day >= playoffsStart(x.season) && series.every(([, g]) => g.result)) {
      const { w, l } = recordOf(series);
      leaves.push(w === l ? t('The series is level at {wl}.', { wl: pair(w, l) }) : t('The {team} lead the series {wl}.', { team: w > l ? names.me : names.them, wl: pair(Math.max(w, l), Math.min(w, l)) }));
    }
  } else {
    // From three on, the title says it.
    if (run.n === 2) leaves.push(t(won ? 'The {me} have won {n} in a row.' : 'The {me} have lost {n} in a row.', { ...names, n: word(2) }));
    else if (run.n === 1 && prior.n >= 2) leaves.push(t(won ? 'The {me} end a run of {n} losses.' : 'The {me} see a run of {n} wins end.', { ...names, n: word(prior.n) }));
    // The standings are today's: they only go with your last game.
    const balance = latest ? x.record : whole && list.length === before.length + 1 ? recordOf(list) : undefined;
    // How far they have come already says their record and place.
    const climb = x.moves?.climb(myTeam);
    if (climb) leaves.push(climb.text);
    else if (balance && balance.w + balance.l > 1) {
      const wl = wlText(balance);
      leaves.push(latest && settled(x.place) ? t('Their record is now {wl} and they are {place}.', { wl, place: placeText(x, x.place, x.size) }) : t('Their record is now {wl}.', { wl }));
    }
    const news = x.moves && movesLine(x.moves, myTeam);
    if (news) leaves.push(news);
    if (x.seriesTold) {
      /* the special part of the news says it */
    } else if (whole && !met.length) leaves.push(t('It was their first meeting with the {them} this season.', names));
    else if (whole && met.every(([, g]) => g.result)) {
      const n = met.length + 1;
      const w = wins(met) + Number(won);
      const count = { ...names, w: lang === 'es' && w === 1 ? 'uno' : word(w), n: word(n) };
      if (n === 2 && w !== 1) leaves.push(t(w ? 'They have won both meetings with the {them} this season.' : 'They have lost both meetings with the {them} this season.', names));
      else leaves.push(w === n ? t('They have won all {n} meetings with the {them} this season.', count) : w === 0 ? t('They have lost all {n} meetings with the {them} this season.', count) : t('They have won {w} of the {n} meetings with the {them} this season.', count));
    }
  }
  const streak = !postseason && run.n >= 3;
  const aftermath: ReportPart = {
    title: streak ? cap(t(won ? '{n} wins in a row' : '{n} losses in a row', { n: word(run.n) })) : t('Where it leaves the {me}', names),
    text: leaves.join(' '),
    last: postseason ? undefined : lastFive(list),
  };
  if (x.series) return { lead: `${lead} ${x.series.lead}`, parts: [...x.series.parts, ...statsParts(x)] };
  return {
    lead,
    parts: [...statsParts(x), postseason ? null : scorePart(x, game, before, whole), realPart(x), aftermath, !postseason && latest ? nextPart(x, after, whole) : null].filter((p): p is ReportPart => Boolean(p?.text)),
  };
}
