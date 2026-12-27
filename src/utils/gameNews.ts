import type { Lang } from '../i18n/PreferencesContext';
import type { SeasonId } from '../types/nba';
import { addDays, playoffsStart, postseasonStart } from './agenda';
import { type Game, type PlayerProfile, type RealGame, realScheduleAvailable, SEASON_GAMES } from './gameDay';
import type { EraId } from '../data/eras';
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
interface Voice {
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
  es: ['', 'líderes', 'segundos', 'terceros', 'cuartos', 'quintos', 'sextos', 'séptimos', 'octavos', 'novenos', 'décimos'],
  en: ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'],
};
const wordIn = (lang: Lang) => (n: number) => WORDS[lang][n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** Two numbers that never break in two lines. */
const pair = (a: number, b: number) => `${a}\u2011${b}`;
const wlText = (r: WL) => pair(r.w, r.l);

function placeWord(lang: Lang, rank: number) {
  if (PLACES[lang][rank]) return PLACES[lang][rank];
  if (lang === 'es') return `${rank}.º`;
  return `${rank}th`;
}

/* Form ----------------------------------------------------------------- */

/** The last games in a row whose result is known, oldest first. */
function lastOnes(games: DatedGame[]): DatedGame[] {
  let i = games.length;
  while (i > 0 && games[i - 1][1].result) i--;
  return games.slice(i);
}

interface Run {
  won: boolean;
  n: number;
}
/** The results in a row at the end, and the ones just before them. */
function runs(list: DatedGame[]): [Run, Run] {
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
const recordOf = (list: DatedGame[]): WL => ({ w: wins(list), l: list.length - wins(list) });
const lastFive = (list: DatedGame[]) => list.slice(-5).map(([, g]) => g.result!);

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
const isWhole = (era: EraId, season: SeasonId, regular: DatedGame[]) => realScheduleAvailable(era, season) || regular.length >= SEASON_GAMES;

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

function formTitle({ t, lang }: Voice, games: DatedGame[]): string {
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
const whereAndScore = (v: Voice, g: Game) => `${where(v, g)}${g.score ? ` (${pair(...g.score)})` : ''}`;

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
function historyOf({ t, lang }: Voice, names: { me: string; them: string }, [day, game]: DatedGame, past: DatedGame[], met: DatedGame[], whole: boolean): GamePreview['history'] {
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
  if (since.length >= 2 && since.every(([, g]) => g.result)) {
    const w = wins(since);
    const vars = { ...names, n: word(since.length), w: lang === 'es' && w === 1 ? 'uno' : word(w) };
    text.push(w === since.length ? t('Since then the {me} have won all {n} of their games.', vars) : w === 0 ? t('Since then the {me} have lost all {n} of their games.', vars) : t('Since then the {me} have won {w} of {n} games.', vars));
  }
  if (whole && met.length >= 2 && met.every(([, g]) => g.result)) {
    const { w, l } = recordOf(met);
    text.push(w === l ? t('The season series is level at {wl}.', { wl: pair(w, l) }) : t('The {team} lead the season series {wl}.', { team: w > l ? names.me : names.them, wl: pair(Math.max(w, l), Math.min(w, l)) }));
  }
  return text.length ? { title: t(game.result === 'W' ? 'The {me} know how to beat them' : 'The {me} have a score to settle', names), text: text.join(' ') } : undefined;
}

interface PreviewInput extends Voice {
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
  stars: { mine?: PlayerProfile; theirs?: PlayerProfile };
  /** Names of the injured players of each side. */
  hurt: { mine: string[]; theirs: string[] };
}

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

  const people = (star: PlayerProfile | undefined, hurt: string[]) => [
    star ? t('Their leading man is {name} ({pts} points a game in real life).', { name: star.player.name, pts: star.pts.toFixed(1) }) : '',
    hurt.length ? t('Out injured: {names}.', { names: hurt.slice(0, 3).join(', ') }) : '',
  ];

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
      myPlace ? placeLine(v, myPlace, tableOf(myPlace), false) : '',
      // Only every game of the season says how they do at home or away.
      whole && mine.length === past.length ? venueLine(v, mine, !game.away, false) : '',
      ...people(x.stars.mine, x.hurt.mine),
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
      theirPlace ? placeLine(v, theirPlace, tableOf(theirPlace), true) : theirReal.length ? t('Their real record is {wl}.', { wl: wlText(recordOf(theirReal)) }) : '',
      lastGameLine(v, theirReal, true, day, theirEve && { rival: theirEve[1], away: theirEve[2] === 1 }),
      venueLine(v, theirReal, Boolean(game.away), true),
      ...people(x.stars.theirs, x.hurt.theirs),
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
  return { lead: lead.join(' '), me, rival, history: last?.[1].result ? historyOf(v, names, last, past, met, whole) : undefined, missing: !wl };
}

/* The report ----------------------------------------------------------- */

interface ReportInput extends Voice {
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
  /** Teams in your conference. */
  size: number;
  standings: Record<string, TeamStanding>;
  /** The standings have enough teams for their places to mean something. */
  ranked: (id: string) => boolean;
  /** The same game in real life, when it was played. */
  realGame?: RealGame;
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
    if (balance && balance.w + balance.l > 1) {
      const wl = wlText(balance);
      leaves.push(latest && settled(x.place) ? t('Their record is now {wl} and they are {place}.', { wl, place: placeText(x, x.place, x.size) }) : t('Their record is now {wl}.', { wl }));
    }
    if (whole && !met.length) leaves.push(t('It was their first meeting with the {them} this season.', names));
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
  return {
    lead,
    parts: [postseason ? null : scorePart(x, game, before, whole), realPart(x), aftermath, !postseason && latest ? nextPart(x, after, whole) : null].filter((p): p is ReportPart => Boolean(p?.text)),
  };
}
