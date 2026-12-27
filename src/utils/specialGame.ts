import type { Lang } from '../i18n/PreferencesContext';
import type { Conference, Division, SeasonId } from '../types/nba';
import { postseasonStart } from './agenda';
import { type Game, type RealGame, SEASON_GAMES } from './gameDay';
import { type DatedGame, isWhole, pair, wordIn } from './gameNews';
import type { EraId } from '../data/eras';
import { shortHeadline } from './gameHeadline';
import { conferenceCuts, gamesBehind, sortStandings, type WL } from './standings';

/**
 * The games that are more than another one: what a win or a loss changes in the standings, the
 * rivalries, and how the season series goes. The rules are the ones of the hockey app
 * (src/special.ts there). Of the regular season only: in the playoffs every game is special.
 */

type T = (text: string, vars?: Record<string, string | number>) => string;
type Rows = Record<string, WL>;

export interface SpecialGame {
  /** The reasons in a few words, for the strip of the game. */
  labels: string[];
  title: string;
  text: string;
  /** For the header of the game, already translated. */
  headline?: string;
  /** The headline is what the game changes in the standings: nothing says more about it. */
  strong: boolean;
  /** The text says how the season series goes. */
  series: boolean;
}

export interface SpecialInput {
  t: T;
  lang: Lang;
  nameOf: (id: string) => string;
  era: EraId;
  season: SeasonId;
  day: string;
  game: Game;
  /** Day your save is on. */
  today: string;
  myTeam: string;
  /** Your games of the season, oldest first. */
  games: DatedGame[];
  /** W-L of each team in your save today. */
  rows: Rows;
  /** Teams of the season. */
  teams: { id: string; conference: Conference; division: Division }[];
  realSchedule: Record<string, RealGame[]> | null;
  /** The series both played in the last playoffs: who won it, and how. */
  lastPlayoffs?: { winner: string; score: [number, number] };
}

interface Reason {
  label: string;
  title: string;
  text: string;
  headline?: string;
  strong?: boolean;
  /** It only comes along with others: it happens too often to make a game special on its own. */
  minor?: boolean;
}

/** Games every team of the conference needs before its places mean something. */
const SETTLED = 10;
/** Games between your team and another one from which its W-L is an old one. */
const STALE = 5;
/** Games behind that still make a direct rival: two wins. */
const CLOSE = 2;
/** Defeats against a rival, with no win this season, that leave a score to settle. */
const GRUDGE = 3;
/** Reasons told in full. */
const TOLD = 3;
/** Seasons cut short in real life: how many games yours has is not known, nor what is still possible. */
const SHORT = ['1998-99', '2011-12', '2019-20', '2020-21'];

/** The ones of Wikipedia's «List of NBA rivalries». */
const RIVALRIES = [
  'PHI-BOS', 'BOS-NYK', 'NYK-BKN', 'NYK-NJN', 'CHI-CLE', 'CHI-DET', 'IND-DET', 'MIA-ORL', 'CHI-NYK', 'BOS-MIA', 'BOS-DET', 'MIA-NYK', 'NYK-IND',
  'UTA-DEN', 'DEN-MIN', 'SAC-LAL', 'SAC-GSW', 'LAL-LAC', 'LAL-PHX', 'LAL-GSW', 'SEA-POR', 'DAL-HOU', 'DAL-SAS', 'HOU-SAS', 'UTA-HOU', 'LAL-SAS',
  'SAS-PHX', 'CLE-GSW', 'BOS-LAL', 'LAL-DET',
];

const add = (rows: Rows, id: string, won: boolean, by = 1): Rows => ({ ...rows, [id]: { ...rows[id], ...(won ? { w: rows[id].w + by } : { l: rows[id].l + by }) } });
const played = (r: WL) => r.w + r.l;
const pct = (r: WL) => r.w / Math.max(1, played(r));

/** Place in the conference. The tiebreakers are not known: `best` and `worst` are the places a tie could give. */
function rankOf(rows: Rows, ids: string[], id: string) {
  const others = ids.filter((x) => x !== id);
  const order = sortStandings(ids.map((x) => ({ id: x, wl: rows[x] })));
  return {
    now: order.findIndex((x) => x.id === id) + 1,
    best: 1 + others.filter((x) => pct(rows[x]) > pct(rows[id])).length,
    worst: 1 + others.filter((x) => pct(rows[x]) >= pct(rows[id])).length,
  };
}

/** Whether a team is already sure to end among the first `cut`, or can no longer do it. */
function settledPlace(rows: Rows, ids: string[], id: string, cut: number): 'in' | 'out' | undefined {
  const most = (x: string) => rows[x].w + Math.max(0, SEASON_GAMES - played(rows[x]));
  const others = ids.filter((x) => x !== id);
  if (others.filter((x) => most(x) >= rows[id].w).length < cut) return 'in';
  return others.filter((x) => rows[x].w > most(id)).length >= cut ? 'out' : undefined;
}

/** The standings right before the game, when they are known, whole and recent. */
function rowsBefore(x: SpecialInput, regular: DatedGame[]): Rows | undefined {
  const { rows, myTeam, day, game } = x;
  if (!rows[myTeam] || !rows[game.rival]) return undefined;
  if (!game.result) {
    // With games to play in between, nobody knows how things will stand.
    const next = regular.find(([d, g]) => d >= x.today && !g.result);
    return next?.[0] === day ? rows : undefined;
  }
  // They are today's: they only go with your last game.
  if (regular.some(([d, g]) => d > day && g.result)) return undefined;
  const won = game.result === 'W';
  const before = add(add(rows, myTeam, won, -1), game.rival, !won, -1);
  return [myTeam, game.rival].some((id) => before[id].w < 0 || before[id].l < 0) ? undefined : before;
}

/** How the season series goes, with this game once it is played. */
function seriesOf({ t, lang, nameOf, day, game, myTeam }: SpecialInput, regular: DatedGame[], whole: boolean): { text: string; level: boolean; lost: number } {
  const met = regular.filter(([, g]) => g.rival === game.rival);
  const before = met.filter(([d]) => d < day);
  if (!whole || before.some(([, g]) => !g.result)) return { text: '', level: false, lost: 0 };
  const wins = before.filter(([, g]) => g.result === 'W').length;
  const last = before.length === met.length - 1;
  const w = wins + Number(game.result === 'W');
  const l = before.length - wins + Number(game.result === 'L');
  const out = { level: last && before.length > 0 && before.length === 2 * wins, lost: wins ? 0 : before.length };
  if (!w && !l) return { ...out, text: met.length > 1 ? t('It is the first of their {n} meetings this season.', { n: wordIn(lang)(met.length) }) : t('It is their only meeting of the season.') };
  const vars = { team: nameOf(w > l ? myTeam : game.rival), wl: pair(Math.max(w, l), Math.min(w, l)) };
  if (w === l) return { ...out, text: t(!last ? 'The season series is level at {wl}.' : game.result ? 'The season series ends level at {wl}.' : 'The season series is level at {wl}, and this is their last meeting.', vars) };
  return { ...out, text: t(!last ? 'The {team} lead the season series {wl}.' : game.result ? 'The {team} win the season series {wl}.' : 'The {team} lead the season series {wl}, and this is their last meeting.', vars) };
}

/** What the game changes in the standings, before it is played or once it is. */
function stakes(x: SpecialInput, before: Rows, ids: string[]): Reason[] {
  const { t, myTeam, game, season, nameOf } = x;
  const [win, loss] = [true, false].map((won) => add(add(before, myTeam, won), game.rival, !won));
  const real = game.result && (game.result === 'W' ? win : loss);
  const vars = { me: nameOf(myTeam), them: nameOf(game.rival), wl: pair(before[myTeam].w, before[myTeam].l), conf: t(x.teams.find((y) => y.id === myTeam)!.conference) };
  const now = rankOf(before, ids, myTeam);
  const up = rankOf(win, ids, myTeam);
  const down = rankOf(loss, ids, myTeam);
  const { direct, playIn } = conferenceCuts(season);
  const cuts = [
    { cut: direct, spots: t(playIn ? 'the places straight into the playoffs' : 'the playoff places'), label: t('Playoffs at stake') },
    ...(playIn ? [{ cut: playIn, spots: t('the play-in places'), label: t('Play-in at stake') }] : []),
  ];
  const out: Reason[] = [];
  const say = (label: string, title: string, text: string, headline?: string, more: Record<string, string> = {}) =>
    out.push({ label, title: t(title, { ...vars, ...more }), text: t(text, { ...vars, ...more }), headline: headline && t(shortHeadline(headline), { ...vars, ...more }), strong: true });

  if (!SHORT.includes(season)) {
    for (const { cut, label } of cuts) {
      if (out.length) break;
      const place = settledPlace(before, ids, myTeam, cut);
      const last = cut === cuts[cuts.length - 1].cut;
      // Sure of the last cut is only the play-in, and out of the first one still leaves the play-in.
      if (cut === direct && !place && settledPlace(win, ids, myTeam, cut) === 'in') {
        if (!real) say(label, 'A win is worth the playoffs', 'If they win, they clinch a playoff spot.', '{me}, one win away from the playoffs');
        else if (real === win) say(label, 'Into the playoffs', 'Nobody can take their playoff spot away now.', '{me} beat {them} and clinch a playoff spot');
        else say(label, 'The playoffs will have to wait', 'A win would have clinched a playoff spot.');
      } else if (last && !place && settledPlace(loss, ids, myTeam, cut) === 'out') {
        if (!real) say(label, 'Win or say goodbye to the season', 'If they lose, they have no way into the playoffs.', '{me} play {them} to stay alive');
        else if (real === loss) say(label, 'No playoffs this year', 'They have no way into the playoffs now.', '{me} lose to {them} and miss the playoffs');
        else say(label, 'Still alive', 'A loss would have left them with no way into the playoffs.', '{me} beat {them} and stay alive');
      }
    }
  }
  if (!out.length) {
    for (const { cut, spots, label } of cuts) {
      if (out.length || settledPlace(before, ids, myTeam, cut)) continue;
      if (now.now > cut && up.worst <= cut) {
        if (!real) say(label, 'A win puts them in {spots}', 'They are out of {spots}, at {wl}, and a win would put them in, pending the other results of the day.', '{me} can move into {spots} by beating {them}', { spots });
        else if (real === win) say(label, 'They move into {spots}', 'They came in out of {spots} and this win puts them in.', '{me} beat {them} and move into {spots}', { spots });
        else say(label, 'So close to {spots}', 'A win would have put them in {spots}; they stay out.', '{me} lose to {them} and stay out of {spots}', { spots });
      } else if (now.now <= cut && down.best > cut) {
        if (!real) say(label, 'A loss drops them out of {spots}', 'They are in {spots}, at {wl}, but a loss would drop them out, pending the other results of the day.', '{me} defend their place in {spots} against {them}', { spots });
        else if (real === loss) say(label, 'They drop out of {spots}', 'They came in holding one of {spots} and this loss drops them out.', '{me} lose to {them} and drop out of {spots}', { spots });
        else say(label, 'They stay in {spots}', 'A loss would have dropped them out of {spots}.', '{me} beat {them} and stay in {spots}', { spots });
      }
    }
  }
  const top = t('First place at stake');
  if (now.now > 1 && up.worst === 1) {
    if (!real) say(top, 'One win away from first place', 'If they win, they take first place in the {conf}, pending the other results of the day.', '{me} play {them} for first place in the {conf}');
    else if (real === win) say(top, 'New leaders of the {conf}', 'This win puts them first in the {conf}.', '{me} beat {them} and take first place in the {conf}');
    else say(top, 'First place slips away', 'A win would have put them first in the {conf}.');
  } else if (now.now === 1 && down.best > 1) {
    if (!real) say(top, 'First place is at stake', 'They lead the {conf}, but a loss would cost them first place.', '{me} defend first place in the {conf} against {them}');
    else if (real === loss) say(top, 'First place is gone', 'This loss costs them first place in the {conf}.', '{me} lose to {them} and drop from first place in the {conf}');
    else say(top, 'Still in first place', 'A loss would have cost them first place in the {conf}.');
  }
  return out;
}

/** Where the game is played, when it is not the usual arena of the home team. */
function otherArena({ realSchedule, game, myTeam, day }: SpecialInput): string | undefined {
  const home = game.away ? game.rival : myTeam;
  const visitor = game.away ? myTeam : game.rival;
  const list = (realSchedule?.[home] ?? []).filter((g) => g[2] === 0 && g[6]?.v);
  // The same arena may be written with or without a space.
  const key = (name: string) => name.replace(/\s/g, '').toLowerCase();
  const count = new Map<string, number>();
  for (const g of list) count.set(key(g[6]!.v!), (count.get(key(g[6]!.v!)) ?? 0) + 1);
  const usual = [...count].sort((a, b) => b[1] - a[1])[0];
  const here = list.find((g) => g[0] === day && g[1] === visitor)?.[6]?.v;
  return here && usual[1] > 1 && key(here) !== usual[0] ? here : undefined;
}

/** Why a game of yours is special, or undefined when it is just another one. */
export function specialGame(x: SpecialInput): SpecialGame | undefined {
  const { t, lang, nameOf, day, game, myTeam, season, teams } = x;
  const start = postseasonStart(season);
  const me = teams.find((y) => y.id === myTeam);
  const rival = teams.find((y) => y.id === game.rival);
  if (day >= start || !me || !rival) return undefined;
  const regular = x.games.filter(([d]) => d < start);
  const names = { me: nameOf(myTeam), them: nameOf(game.rival) };
  const series = seriesOf(x, regular, isWhole(x.era, season, regular));
  const reasons: Reason[] = [];

  const before = rowsBefore(x, regular);
  const idsOf = (c: Conference) => teams.filter((y) => y.conference === c).map((y) => y.id);
  const ready = (c: Conference) => before && idsOf(c).every((id) => before[id] && played(before[id]) >= SETTLED && Math.abs(played(before[id]) - played(before[myTeam])) <= STALE);
  if (before && ready(me.conference)) {
    const ids = idsOf(me.conference);
    reasons.push(...stakes(x, before, ids));
    const mine = rankOf(before, ids, myTeam).now;
    if (rival.conference === me.conference) {
      const behind = gamesBehind(before[myTeam], before[game.rival]);
      const n = Math.abs(behind);
      const theirs = rankOf(before, ids, game.rival).now;
      const vars = { ...names, div: t(me.division), first: behind > 0 ? names.me : names.them, n: String(n).replace('.5', '½').replace(/^0½/, '½') };
      const apart = n === 0 ? t(game.result ? 'They came in level.' : 'They come in level.') : t(game.result ? (n <= 1 ? 'They came in {n} game apart, with the {first} ahead.' : 'They came in {n} games apart, with the {first} ahead.') : n <= 1 ? 'They come in {n} game apart, with the {first} ahead.' : 'They come in {n} games apart, with the {first} ahead.', vars);
      const cuts = Object.values(conferenceCuts(season));
      if (n <= CLOSE && me.division === rival.division) reasons.push({ label: t('Direct rival'), title: t('A direct duel in the {div} Division', vars), text: `${t('They are direct rivals in the {div} Division.', vars)} ${apart}`, headline: t(shortHeadline('{me} and {them}, face to face in the {div} Division'), vars) });
      else if (n <= CLOSE && cuts.some((c) => mine <= c !== theirs <= c)) reasons.push({ label: t('Direct rival'), title: t('After the same spot'), text: `${t('Both are after the same place in the table.')} ${apart}`, headline: t(shortHeadline('{me} and {them} are after the same spot'), vars) });
    } else if (mine === 1 && ready(rival.conference) && rankOf(before, idsOf(rival.conference), game.rival).now === 1) {
      reasons.push({ label: t('Leaders meet'), title: t('The leaders meet'), text: t(game.result ? 'Both came in leading their conference.' : 'Both lead their conference.') });
    }
  }

  if (x.lastPlayoffs) {
    const { winner, score } = x.lastPlayoffs;
    const w = nameOf(winner), l = winner === myTeam ? names.them : names.me;
    reasons.push({ label: t('Playoff rematch'), title: t('They met in the last playoffs'), text: t('The {w} knocked the {l} out of the last playoffs ({score}).', { w, l, score: pair(...score) }), headline: t(shortHeadline('{me} and {them} meet again after the last playoffs'), names) });
  }
  if (RIVALRIES.some((r) => r.split('-').includes(myTeam) && r.split('-').includes(game.rival))) {
    reasons.push({ label: t('Rivalry'), title: t('An old rivalry'), text: t('The {me} against the {them} is one of the rivalries of the league.', names), headline: t(shortHeadline('{me} and {them} renew their rivalry'), names) });
  }
  if (series.lost >= GRUDGE) {
    const vars = { ...names, n: wordIn(lang)(series.lost) };
    reasons.push({ label: t('A score to settle'), title: t(game.result === 'W' ? 'The score is settled' : 'A score to settle'), text: t(game.result ? 'The {me} had lost their {n} earlier meetings with the {them} this season.' : 'The {me} have lost their {n} meetings with the {them} this season.', vars), headline: t(shortHeadline('{me} have a score to settle with {them}'), names) });
  }
  if (series.level) reasons.push({ label: t('Series decider'), title: '', text: '', minor: true });
  const arena = otherArena(x);
  if (arena) reasons.push({ label: t('Special venue'), title: t('A game at {arena}', { arena }), text: t('It is not at the usual arena but at {arena}.', { arena }), headline: t(shortHeadline('{me} and {them} meet at {arena}'), { ...names, arena }) });

  const first = reasons.find((r) => !r.minor);
  if (!first) return undefined;
  return {
    labels: [...new Set(reasons.map((r) => r.label))].slice(0, TOLD),
    title: first.title,
    text: [...reasons.slice(0, TOLD).map((r) => r.text), series.text].filter(Boolean).join(' '),
    // Once it is played, only what it changed is news.
    headline: game.result && !first.strong ? undefined : first.headline,
    strong: Boolean(first.strong),
    series: Boolean(series.text),
  };
}
