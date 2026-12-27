import { playoffsStart, postseasonStart } from './agenda';
import { type DatedGame, factsOf, formTitle, type GamePreview, isWhole, lastFive, pair, peopleLines, type PreviewInput, recordOf, type ReportInput, type ReportPart, rivalStar, type TeamStory, whereAndScore, wlText } from './gameNews';
import { allSeries, type Bracket, homeCourt, homePattern, playoffGames, type Series } from './playoffs';
import type { WL } from './standings';

/**
 * The news of a playoff game: how the series goes, what is at stake and, when it goes well, who
 * could come next. All of it from your bracket, your standings and the games you noted.
 */

export type SeriesInput = Pick<PreviewInput, 't' | 'lang' | 'nameOf' | 'date' | 'era' | 'season' | 'day' | 'game' | 'myTeam' | 'games' | 'standings' | 'ranked'>;
type Input = SeriesInput | PreviewInput | ReportInput;

/** The series in your bracket this game belongs to. */
export const seriesOfGame = (b: Bracket | null, myTeam: string, rival: string, day: string, season: PreviewInput['season']): Series | undefined =>
  b && day >= playoffsStart(season) ? allSeries(b).find((s) => (s.a === myTeam && s.b === rival) || (s.a === rival && s.b === myTeam)) : undefined;

/** «the East semifinal». */
export function roundName({ t }: Input, round: number, conf: Series['conf']): string {
  if (round === 4) return t('the Finals');
  if (round === 1) return t('the first round');
  return t(round === 2 ? 'the {conf} semifinal' : 'the {conf} final', { conf: t(conf === 'E' ? 'East' : 'West') });
}

export interface Story {
  s: Series;
  b: Bracket;
  /** Games won before this one and after it, yours first (undefined when it is not known). */
  before?: [number, number];
  after?: [number, number];
  /** The games of the series before this one, when every one was noted. */
  games: DatedGame[];
  /** No later playoff game has a result: what the bracket says now goes with this game. */
  latest: boolean;
}

function storyOf(x: Input, b: Bracket, s: Series): Story {
  const { day, game, myTeam, season } = x;
  const list = playoffGames(Object.fromEntries(x.games), game.rival, season).filter(([d, g]) => g.result && d !== day);
  const prior = list.filter(([d]) => d < day);
  const latest = !x.games.some(([d, g]) => d > day && g.result);
  const now: [number, number] = s.a === myTeam ? [s.x, s.y] : [s.y, s.x];
  const won = game.result === 'W';
  const all = now[0] + now[1] === list.length + (game.result ? 1 : 0);
  let before: Story['before'];
  if (all) {
    const { w, l } = recordOf(prior);
    before = [w, l];
  } else if (latest) {
    // Only the score of the series was typed: it already counts this game.
    before = game.result ? [now[0] - (won ? 1 : 0), now[1] - (won ? 0 : 1)] : now;
    if (before[0] < 0 || before[1] < 0) before = undefined;
  }
  const after: Story['after'] = before && game.result ? [before[0] + (won ? 1 : 0), before[1] + (won ? 0 : 1)] : undefined;
  return { s, b, before, after, games: all ? prior : [], latest };
}

/** «The Bulls lead the series 2-1». */
export function scoreLine({ t, nameOf, myTeam, game }: Input, [w, l]: [number, number]): string {
  if (w === l) return t('The series is level at {wl}.', { wl: pair(w, l) });
  return t('The {team} lead the series {wl}.', { team: nameOf(w > l ? myTeam : game.rival), wl: pair(Math.max(w, l), Math.min(w, l)) });
}

/** What the next game can decide. */
export function stakesLine(x: Input, { s }: Story, [w, l]: [number, number]): string {
  const { t, nameOf, myTeam } = x;
  const vars = { me: nameOf(myTeam), next: roundName(x, s.round + 1, s.conf) };
  const last = s.need - 1;
  const title = s.round === 4;
  if (w === last && l === last) return t(title ? 'There is only one game left: the winner is the champion.' : 'There is only one game left: the winner goes through to {next} and the loser goes home.', vars);
  if (w === last) return t(title ? 'The {me} are one win away from the title.' : 'The {me} are one win away from {next}.', vars);
  if (l === last) return t('If the {me} lose one more, they are out.', vars);
  return '';
}

/** What the games of the series have in common: comebacks, home wins and close finishes. */
export function threadLines({ t, nameOf, myTeam, game }: Input, list: DatedGame[], over = false): string[] {
  const out: string[] = [];
  const names = { me: nameOf(myTeam), them: nameOf(game.rival) };
  let [w, l] = [0, 0];
  let worst: [number, number] = [0, 0];
  let best: [number, number] = [0, 0];
  for (const [, g] of list) {
    if (g.result === 'W') w++;
    else l++;
    if (l - w > worst[1] - worst[0]) worst = [w, l];
    if (w - l > best[0] - best[1]) best = [w, l];
  }
  if (worst[1] - worst[0] >= 2 && w >= l) out.push(t(w === l ? 'The {me} were {wl} down and have drawn level.' : 'The {me} were {wl} down and have turned it around.', { ...names, wl: pair(...worst) }));
  else if (best[0] - best[1] >= 2 && l >= w) out.push(t(w === l ? 'The {me} were {wl} up and have been caught.' : 'The {me} were {wl} up and have let it slip.', { ...names, wl: pair(...best) }));
  const venues = new Set(list.map(([, g]) => Boolean(g.away)));
  if (list.length >= 3 && venues.size === 2) {
    if (list.every(([, g]) => (g.result === 'W') === !g.away)) out.push(t(over ? 'The home team won every game.' : 'So far the home team has won every game.'));
    else if (list.every(([, g]) => (g.result === 'W') === Boolean(g.away))) out.push(t(over ? 'The visitors won every game.' : 'So far the visitors have won every game.'));
  }
  if (list.length >= 2 && list.every(([, g]) => g.score && Math.abs(g.score[0] - g.score[1]) <= 6)) out.push(t('Every game has been decided by six points or fewer.'));
  return out;
}

/** The rounds a team has already won in these playoffs. */
export function pathLine({ t, nameOf }: Input, { s, b }: Story, team: string): string {
  const beaten = allSeries(b)
    .filter((r) => r.round < s.round && r.winner === team && r.a && r.b)
    .map((r) => t('the {team} ({wl})', { team: nameOf(r.a === team ? r.b! : r.a!), wl: pair(Math.max(r.x, r.y), Math.min(r.x, r.y)) }));
  if (!beaten.length) return '';
  const last = beaten.pop()!;
  return t('On the way they have knocked out {teams}.', { teams: beaten.length ? `${beaten.join(', ')} ${t('and')} ${last}` : last });
}

/** Your regular season against a team, when every game of it is noted. */
function regularLine(x: Input, team: string): string {
  const regular = x.games.filter(([d]) => d < postseasonStart(x.season));
  const met = regular.filter(([, g]) => g.rival === team);
  if (!isWhole(x.era, x.season, regular) || !met.length || !met.every(([, g]) => g.result)) return '';
  const { w, l } = recordOf(met);
  const vars = { me: x.nameOf(x.myTeam), them: x.nameOf(team), wl: pair(Math.max(w, l), Math.min(w, l)) };
  if (w === l) return x.t('In the regular season the {me} and the {them} split their games ({wl}).', vars);
  return x.t(w > l ? 'In the regular season the {me} won the series with the {them} {wl}.' : 'In the regular season the {them} won the series with the {me} {wl}.', vars);
}

/** The other series that sends its winner against yours. */
export function twinOf(s: Series, b: Bracket): Series | undefined {
  if (s.round === 4) return undefined;
  if (s.round === 3) return b.rounds[s.conf === 'E' ? 'W' : 'E'][2][0];
  return b.rounds[s.conf!][s.round - 1][Number(s.key.slice(2)) ^ 1];
}

/** Teams that can still win a series, while its own two are not known. */
export function aliveIn(s: Series, b: Bracket): string[] {
  if (s.winner) return [s.winner];
  if (s.round === 1) return s.a && s.b ? [s.a, s.b] : [];
  const from = [0, 1].map((k) => b.rounds[s.conf!][s.round - 2][Number(s.key.slice(2)) * 2 + k]).map((f) => aliveIn(f, b));
  return from.every((list) => list.length) ? from.flat() : [];
}

/** Who could come next. `sure`: the series is already won. */
export function nextRivalLines(x: Input, { s, b }: Story, sure: boolean): string[] {
  const { t, nameOf, standings } = x;
  const twin = twinOf(s, b);
  if (!twin) return [];
  const next = roundName(x, s.round + 1, s.conf);
  const withRecord = (id: string) => (standings[id] ? `${nameOf(id)} (${wlText(standings[id].wl)})` : nameOf(id));
  const { a, b: c, winner } = twin;
  const score = pair(Math.max(twin.x, twin.y), Math.min(twin.x, twin.y));
  if (winner && a && c) {
    const vars = { next, team: withRecord(winner), other: nameOf(winner === a ? c : a), wl: score };
    return [
      t(sure ? 'In {next} they play the {team}, who knocked out the {other} {wl}.' : 'In {next} the {team} would be waiting, after knocking out the {other} {wl}.', vars),
      regularLine(x, winner),
    ];
  }
  if (a && c) {
    const vars = { next, a: withRecord(a), b: withRecord(c) };
    return [
      t(sure ? 'Their rival in {next} comes out of the series between the {a} and the {b}.' : 'Their rival in {next} would come out of the series between the {a} and the {b}.', vars),
      twin.x + twin.y === 0 ? '' : twin.x === twin.y ? t('That one is level at {wl}.', { wl: score }) : t('That one is led by the {team}, {wl}.', { team: nameOf(twin.x > twin.y ? a : c), wl: score }),
    ];
  }
  const alive = aliveIn(twin, b);
  if (alive.length < 2 || alive.length > 4) return [];
  const names = alive.map((id) => t('the {name}', { name: nameOf(id) }));
  return [t('Their rival in {next} is still open: {teams}.', { next, teams: `${names.slice(0, -1).join(', ')} ${t('or')} ${names[names.length - 1]}` })];
}

const join = (list: (string | false | undefined)[]) => list.filter(Boolean).join(' ');

/** Title of how the series stands, for your team. */
function stateTitle({ t, nameOf, myTeam, game }: Input, { s }: Story, [w, l]: [number, number]): string {
  const vars = { me: nameOf(myTeam), them: nameOf(game.rival) };
  const last = s.need - 1;
  if (w === last && l === last) return t('Everything in one game');
  if (w === last) return t(s.round === 4 ? 'The title, one win away' : 'One win away from going through');
  if (l === last) return t('With no room for error');
  if (w === l) return t('A level series');
  return t(w > l ? 'The {me} are in front' : 'The {me} have to come back', vars);
}

/** The preview of a playoff game. */
export function seriesPreview(x: PreviewInput, b: Bracket, s: Series, rows: Record<string, WL> | undefined): GamePreview {
  const { t, nameOf, myTeam, game, season } = x;
  const story = storyOf(x, b, s);
  const names = { me: nameOf(myTeam), them: nameOf(game.rival) };
  const score = story.before ?? [0, 0];
  const first = score[0] + score[1] === 0;
  const round = roundName(x, s.round, s.conf);

  const opening = s.round === 4
    ? t('The Finals begin: the {me} against the {them}, for the title.', names)
    : t('The {me} and the {them} begin {round}, best of {n}.', { ...names, round, n: s.need * 2 - 1 });
  const lead = first ? opening : join([scoreLine(x, score), stakesLine(x, story, score)]);

  const playoffs = x.games.filter(([d, g]) => d >= playoffsStart(season) && d < x.day && g.result);
  const seedText = (id: string) => {
    const wl = x.standings[id]?.wl;
    const vars = { n: b.seedOf[id], conf: t(allSeries(b).find((r) => r.round === 1 && (r.a === id || r.b === id))?.conf === 'E' ? 'East' : 'West'), wl: wl ? wlText(wl) : '' };
    return { title: t('Seed number {n} in the {conf}', vars), text: wl ? t('They won {w} games and lost {l} in the regular season.', { w: wl.w, l: wl.l }) : '' };
  };
  const [mine, theirs] = [seedText(myTeam), seedText(game.rival)];
  const me: TeamStory = {
    team: myTeam,
    real: false,
    last: lastFive(playoffs),
    title: playoffs.length >= 2 ? formTitle(x, playoffs) : mine.title,
    text: join([playoffs.length >= 2 ? t('They are the number {n} seed.', { n: b.seedOf[myTeam] }) : '', mine.text, pathLine(x, story, myTeam), ...peopleLines(x, x.stars.mine, x.hurt.mine)]),
  };
  const rival: TeamStory = {
    team: game.rival,
    real: false,
    last: [],
    title: theirs.title,
    text: join([theirs.text, pathLine(x, story, game.rival), ...peopleLines(x, x.stars.theirs, x.hurt.theirs)]),
  };

  const host = homeCourt(s, b, season, rows);
  const court = host ? t('The {team} have home-court advantage.', { team: nameOf(host) }) : '';
  const last = story.games[story.games.length - 1]?.[1];
  let top = '';
  if (last?.stats) {
    const { shooting, ball } = factsOf(x, last, last.stats);
    const fact = [...shooting, ...ball].sort((p, q) => q.weight - p.weight)[0];
    if (fact?.weight >= 1) top = fact.text;
  }
  const history = first
    ? { title: t('How they arrive at the series'), text: join([regularLine(x, game.rival), court]) }
    : {
        title: stateTitle(x, story, score),
        text: join([
          last && t(last.result === 'W' ? 'The {me} won the last game {game}.' : 'The {me} lost the last game {game}.', { ...names, game: whereAndScore(x, last) }),
          top,
          ...(last ? rivalStar(x, last) : []),
          ...threadLines(x, story.games),
          !last && court,
        ]),
      };
  // The next rival only when it goes well: ahead, or one win away.
  const well = !first && (score[0] > score[1] || score[0] === s.need - 1);
  const ahead = well ? join(nextRivalLines(x, story, false)) : '';
  return {
    lead,
    me,
    rival,
    history: history.text ? history : undefined,
    next: ahead ? { title: t('If they go through'), text: ahead } : undefined,
    missing: false,
  };
}

/** What a playoff game leaves: a sentence for the opening, and the blocks about the series. */
export function seriesReport(x: ReportInput, b: Bracket, s: Series, rows: Record<string, WL> | undefined): { lead: string; parts: ReportPart[] } | undefined {
  const { t, nameOf, myTeam, game, season } = x;
  const story = storyOf(x, b, s);
  const { after } = story;
  if (!after) return undefined;
  const [w, l] = after;
  const names = { me: nameOf(myTeam), them: nameOf(game.rival), wl: pair(Math.max(w, l), Math.min(w, l)), next: roundName(x, s.round + 1, s.conf), round: roundName(x, s.round, s.conf) };
  const thread = story.games.length + 1 === w + l ? threadLines(x, [...story.games, [x.day, game]], w >= s.need || l >= s.need) : [];
  const title = s.round === 4;
  const rivals = story.latest ? nextRivalLines(x, story, w >= s.need).filter(Boolean) : [];

  if (w >= s.need)
    return {
      lead: t(title ? 'They are the NBA champions.' : 'They win the series {wl} and are through to {next}.', names),
      parts: title
        ? [{ title: t('Champions'), text: join([t('The {me} win the Finals {wl}.', names), pathLine(x, story, myTeam), ...thread]) }]
        : [
            { title: t('The {me} knock out the {them}', names), text: join([t('They needed {n} games to win {round}.', { ...names, n: w + l }), ...thread]) },
            ...(rivals.length ? [{ title: t('The next rival'), text: rivals.join(' ') }] : []),
          ],
    };
  if (l >= s.need)
    return {
      lead: t(title ? 'The {them} win the Finals {wl}.' : 'The {them} win the series {wl} and go through to {next}.', names),
      parts: [{ title: t('The end of the road'), text: join([t(title ? 'The {me} fall one step short of the title.' : 'The {me} are out in {round}.', names), pathLine(x, story, myTeam), ...thread]) }],
    };

  // The next game: its day when you put it in the calendar, and where by the rules of that season.
  const n = w + l + 1;
  const planned = playoffGames(Object.fromEntries(x.games), game.rival, season).find(([d, g]) => d > x.day && !g.result);
  const host = homeCourt(s, b, season, rows);
  const away = planned ? Boolean(planned[1].away) : host === undefined ? undefined : homePattern(season, s.round)[n - 1] !== (host === myTeam);
  const vars = { n, day: planned ? x.date(planned[0]) : '' };
  const coming = !story.latest || away === undefined ? '' : planned
    ? t(away ? 'Game {n} is on {day}, on the road.' : 'Game {n} is on {day}, at home.', vars)
    : t(away ? 'Game {n} is on the road.' : 'Game {n} is at home.', vars);
  const well = w > l || w === s.need - 1;
  return {
    lead: scoreLine(x, after),
    parts: [
      { title: stateTitle(x, story, after), text: join([stakesLine(x, story, after), ...thread, coming]) },
      ...(well && rivals.length ? [{ title: t('If they go through'), text: rivals.join(' ') }] : []),
    ].filter((p) => p.text),
  };
}
