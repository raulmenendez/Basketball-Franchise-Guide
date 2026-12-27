import { addDays, daysBetween } from './agenda';
import { cap, type DatedGame, pair, placeWord, recordOf, wlText, wordIn } from './gameNews';
import { halves, MIN_GAMES } from './leagueStory';
import { hasPlayIn } from './playoffs';
import { type DatedRows, gamesOf } from './progress';
import { isWin, type MyTrade, type SeasonView, type Standing, standingIn, tablesAt } from './seasonView';
import { winPct } from './standings';

/**
 * The stories of your season that last for weeks: a slump, a hot streak, a trade, a rival you cannot
 * beat. Told in chapters, by rules and only with what your save knows.
 */

export type Tone = 'ok' | 'bad' | 'plain';
export interface Chapter {
  day: string;
  /** Last day, when it covers several games. */
  to?: string;
  title: string;
  text: string;
  tone: Tone;
}
export interface Storyline {
  id: string;
  kind: 'slump' | 'streak' | 'trade' | 'rival';
  title: string;
  open: boolean;
  from: string;
  /** Last day, once it is closed. */
  to?: string;
  chapters: Chapter[];
  /** Where it stands, in a sentence or two. */
  text: string;
  /** What comes next, while it is open. */
  next?: string;
  /** How it can end, while it is open. */
  ends: { up: boolean; text: string }[];
  /** The rival it is about. */
  rival?: string;
}

/** Losses in a row that open a slump, and wins in a row that close it. */
const SLUMP = 4;
const RECOVERY = 3;
/** Wins in a row that make a streak. */
const STREAK = 5;
/** Losses in a row against a rival, without a win, that make it a story. */
const HOODOO = 2;
/** Stories of each kind told at once. */
const RIVALS = 2;
const TRADES = 2;
/** Games a trade is followed for, and those at which it is looked back on. */
const TRADE_GAMES = 30;
const LOOK_BACK = [10, 20, TRADE_GAMES];
/** Days before a slump whose standings still say where it started. */
const BEFORE = 30;
/** Teams or players named one by one. */
const NAMED = 6;

interface Item {
  game: DatedGame;
  /** Its number in your games. */
  i: number;
}
interface Context {
  v: SeasonView;
  n: number;
  /** The regular season is over: so are its stories. */
  ended: boolean;
}

const won = (x: Item) => isWin(x.game);
const dayOf = (x: Item) => x.game[0];
const rivalOf = (x: Item) => x.game[1].rival;
const record = (list: Item[]) => recordOf(list.map((x) => x.game));

/** The stories of your season after your first `n` games: the open ones first, the closed ones from the latest. */
export function storylines(v: SeasonView, n = v.done): Storyline[] {
  // The results split where one is missing: nobody knows what happened in between.
  const segments: Item[][] = [[]];
  v.games.slice(0, n).forEach((game, i) => {
    if (game[1].result) segments[segments.length - 1].push({ game, i });
    else if (segments[segments.length - 1].length) segments.push([]);
  });
  const x: Context = { v, n, ended: v.whole && n >= v.games.length };
  const told = segments.filter((s) => s.length);
  const all = [...told.flatMap((s, k) => formStories(x, s, k === told.length - 1)), ...tradeStories(x), ...hardest(rivalStories(x))];
  const rank = { slump: 0, streak: 0, trade: 1, rival: 2 };
  return [
    ...all.filter((s) => s.open).sort((a, b) => rank[a.kind] - rank[b.kind] || b.chapters.length - a.chapters.length),
    ...all.filter((s) => !s.open).sort((a, b) => b.to!.localeCompare(a.to!)),
  ];
}

/** Of the rivals still to beat, only the ones with the most wins over you. */
function hardest(all: Storyline[]): Storyline[] {
  const open = all.filter((s) => s.open).sort((a, b) => b.chapters.length - a.chapters.length).slice(0, RIVALS);
  return all.filter((s) => !s.open || open.includes(s));
}

/* Words ------------------------------------------------------------------ */

function listOf({ v }: Context, names: string[]): string {
  const { t } = v.voice;
  if (names.length < 2) return names.join('');
  return t('{list} and {last}', { list: names.slice(0, -1).join(', '), last: names[names.length - 1] });
}
const rivalsOf = (x: Context, items: Item[]) => listOf(x, [...new Set(items.map(rivalOf))].slice(-NAMED).map(x.v.voice.nameOf));

/** «Ganan a los Knicks en casa (102‑95).» */
function line({ v }: Context, x: Item): string {
  const { t, nameOf } = v.voice;
  const { rival, away, score } = x.game[1];
  const team = { team: nameOf(rival) };
  const told = won(x)
    ? away ? t('They beat the {team} on the road', team) : t('They beat the {team} at home', team)
    : away ? t('They lose to the {team} on the road', team) : t('They lose to the {team} at home', team);
  return score ? `${told} (${pair(Math.max(...score), Math.min(...score))}).` : `${told}.`;
}

function continues({ v, n }: Context): string | undefined {
  const { t, nameOf, date } = v.voice;
  const game = v.games[n];
  return game && t('Goes on {day} against the {team}', { day: date(game[0]), team: nameOf(game[1].rival) });
}

/* Slumps and streaks ------------------------------------------------------- */

/** `last`: nothing is missing after these results, so what is open still is. */
function formStories(x: Context, items: Item[], last: boolean): Storyline[] {
  const out: Storyline[] = [];
  const live = !x.ended && last && items[items.length - 1].i === x.n - 1;
  let at = 0;
  while (at < items.length) {
    const good = won(items[at]);
    let end = at;
    while (end + 1 < items.length && won(items[end + 1]) === good) end++;
    const size = end - at + 1;
    if (good && size >= STREAK) {
      const next = items[end + 1];
      out.push(streakStory(x, items.slice(at, end + 1), next, live && !next));
      at = end + 1;
    } else if (!good && size >= SLUMP) {
      // A slump lasts until three wins in a row, however many games it takes to get there.
      let close = end + 1;
      let run = 0;
      for (; close < items.length && run < RECOVERY; close++) run = won(items[close]) ? run + 1 : 0;
      const over = run >= RECOVERY;
      out.push(slumpStory(x, items[at - 1], items.slice(at, close), over, live && !over));
      // The wins that close it may be the start of a streak.
      at = over ? close - RECOVERY : close;
    } else at = end + 1;
  }
  return out;
}

function streakStory(x: Context, items: Item[], next: Item | undefined, open: boolean): Storyline {
  const { t, lang, nameOf, date } = x.v.voice;
  const n = wordIn(lang)(items.length);
  const from = dayOf(items[0]);
  const last = dayOf(items[items.length - 1]);
  const chapters: Chapter[] = [
    { day: from, tone: 'ok', title: t('The streak begins'), text: line(x, items[0]) },
    { day: from, to: last, tone: 'ok', title: t('{n} wins in a row', { n: cap(n) }), text: t('They have beaten the {teams}.', { teams: rivalsOf(x, items) }) },
  ];
  if (next) chapters.push({ day: dayOf(next), tone: 'bad', title: t('The streak is over'), text: line(x, next) });
  const top = placeAround(x, from, last)?.rank === 1;
  return {
    id: `streak-${from}`,
    kind: 'streak',
    open,
    from,
    to: open ? undefined : dayOf(next ?? items[items.length - 1]),
    chapters,
    title: open ? t('{n} wins in a row and counting', { n: cap(n) }) : t('Those {n} wins in a row', { n }),
    text: open
      ? top ? t('They have not lost since before {day}, and they lead their conference.', { day: date(from) }) : t('They have not lost since before {day}.', { day: date(from) })
      : next ? t('They won {n} games in a row until the {team} stopped them.', { n, team: nameOf(rivalOf(next)) }) : t('They won {n} games in a row.', { n }),
    next: open ? continues(x) : undefined,
    ends: open ? [{ up: false, text: t('The first loss ends the streak') }] : [],
  };
}

function slumpStory(x: Context, before: Item | undefined, items: Item[], over: boolean, open: boolean): Storyline {
  const { t, lang, date } = x.v.voice;
  const word = wordIn(lang);
  const from = dayOf(items[0]);
  const last = dayOf(items[items.length - 1]);
  const chapters: Chapter[] = [];
  if (before) chapters.push({ day: dayOf(before), tone: 'ok', title: t('The last good night'), text: line(x, before) });
  // Results in a row that go the same way make one chapter.
  const groups: Item[][] = [];
  for (const item of items) {
    const g = groups[groups.length - 1];
    if (g && won(g[0]) === won(item)) g.push(item);
    else groups.push([item]);
  }
  const opening = groups.shift()!;
  chapters.push(run(opening, t('{n} losses in a row', { n: cap(word(opening.length)) })));
  const ending = over ? groups.pop() : undefined;
  // A long slump goes up and down many times: only its latest turns are told one by one.
  const turns = groups.length > TURNS ? groups.slice(-TURNS + 1) : groups;
  const between = groups.slice(0, groups.length - turns.length).flat();
  if (between.length) {
    const r = record(between);
    chapters.push({ day: dayOf(between[0]), to: dayOf(between[between.length - 1]), tone: 'bad', title: t('No way out'), text: r.w ? t('They go {wl} without three wins in a row.', { wl: wlText(r) }) : line(x, between[0]) });
  }
  turns.forEach((g, i) => {
    const n = g.length;
    const prior = (turns[i - 1] ?? (between.length ? [] : opening)).length;
    if (!won(g[0])) return chapters.push(run(g, n > 1 ? t('{n} losses in a row', { n: cap(word(n)) }) : t('They fall again')));
    const c = run(g, n > 1 ? t('{n} wins to breathe', { n: cap(word(n)) }) : t('A breather'));
    if (n === 1 && prior > 1) c.text += ` ${t('They had gone {n} games without a win.', { n: word(prior) })}`;
    return chapters.push(c);
  });
  if (ending) chapters.push(run(ending, t('Out of the hole')));

  // Where they were when it began, and what the standings read since then say. Standings belong to
  // your last game before them, whatever the day you read them.
  const tables = tablesAt(x.v, x.n).flatMap((y) => {
    const s = standingIn(x.v, y);
    return s ? [{ ...s, day: gameDay(x, y) }] : [];
  });
  const start = tables.filter((s) => s.day < from && daysBetween(s.day, from) <= BEFORE).pop();
  const since = tables.filter((s) => s.day >= from && (!over || s.day <= last));
  let inside = start && start.zone > 0;
  for (const s of since) {
    const now = s.zone > 0;
    if (inside !== undefined && now !== inside) chapters.push({ day: s.day, tone: now ? 'ok' : 'bad', title: now ? t('Back in the race') : hasPlayIn(x.v.season) ? t('Out of the play-in') : t('Out of the playoff places'), text: placeText(x, s) });
    inside = now;
  }
  chapters.sort((a, b) => (a.to ?? a.day).localeCompare(b.to ?? b.day));
  const fell = start && start.zone > 0 && since.some((s) => s.zone === 0);
  const r = record(items);
  return {
    id: `slump-${from}`,
    kind: 'slump',
    open,
    from,
    to: open ? undefined : last,
    chapters,
    title: fell ? (start.rank === 1 ? t('From first place to the outside') : t('From the playoff places to the outside')) : t('The {month} slump', { month: monthOf(x, from) }),
    text: over ? t('It began with {n} losses in a row and ended in a comeback, with three wins.', { n: word(opening.length) })
      : open ? t('They are {wl} since {day}.', { wl: wlText(r), day: date(from) }) : t('They went {wl} between {a} and {b}.', { wl: wlText(r), a: date(from), b: date(last) }),
    next: open ? continues(x) : undefined,
    ends: open ? [{ up: true, text: endWins(x, items) }, { up: false, text: t('Until then, every loss makes it longer') }] : [],
  };

  function run(g: Item[], title: string): Chapter {
    const good = won(g[0]);
    const teams = { teams: rivalsOf(x, g) };
    return {
      day: dayOf(g[0]),
      to: g.length > 1 ? dayOf(g[g.length - 1]) : undefined,
      tone: good ? 'ok' : 'bad',
      title,
      text: g.length === 1 ? line(x, g[0]) : good ? t('They beat the {teams}.', teams) : t('They lose to the {teams}.', teams),
    };
  }
}
/** Ups and downs of a slump told one by one. */
const TURNS = 5;

/** What is missing to close a slump. */
function endWins({ v }: Context, items: Item[]): string {
  const { t, lang } = v.voice;
  let run = 0;
  for (let i = items.length - 1; i >= 0 && won(items[i]); i--) run++;
  const n = RECOVERY - run;
  return !run ? t('Three wins in a row close it as a comeback')
    : n === 1 ? t('One more win closes it as a comeback')
    : t('{n} more wins in a row close it as a comeback', { n: cap(wordIn(lang)(n)) });
}

const monthOf = ({ v }: Context, day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(v.voice.lang === 'es' ? 'es-ES' : 'en-US', { month: 'long' });
const gameDay = ({ v }: Context, y: DatedRows) => (v.whole && v.games[gamesOf(y.rows[v.me]) - 1]?.[0]) || y.day;

function placeAround(x: Context, from: string, to: string): Standing | undefined {
  const y = tablesAt(x.v, x.n).filter((s) => s.day >= from && s.day <= addDays(to, 3)).pop();
  return y && standingIn(x.v, y);
}
function placeText({ v }: Context, s: Standing): string {
  const { t, lang } = v.voice;
  const vars = { games: t(s.gap <= 1 ? '{n} game' : '{n} games', { n: halves(s.gap) }), place: placeWord(lang, s.rank) };
  if (s.zone > 0) return t('They are {place} in their conference.', vars);
  return s.gap ? t('They are {games} from the last spot.', vars) : t('They are level with the last spot.');
}

/* Trades ------------------------------------------------------------------- */

const lastName = (name: string) => name.split(' ').slice(1).join(' ') || name;
const best = (list: MyTrade['gone']) => [...list].sort((a, b) => b.ovr - a.ovr)[0];

function tradeStories(x: Context): Storyline[] {
  const { v, n } = x;
  const { t, lang, nameOf, date } = v.voice;
  const word = wordIn(lang);
  // Only the trades that move the needle: the ones with the best players.
  const value = (e: MyTrade) => Math.max(...[...e.gone, ...e.came].map((p) => p.ovr));
  const mine = v.trades.filter((e) => e.gone.length + e.came.length > 0).sort((a, b) => value(b) - value(a)).slice(0, TRADES);
  return mine.flatMap((e): Storyline[] => {
    // The game of the day of the trade comes after it: you make it before playing.
    const first = v.games.findIndex(([day]) => day >= e.day);
    if (first < 0 || first > n || (first === n && n < v.done)) return [];
    const { gone, came, partner } = e;
    const team = nameOf(partner);
    const names = (list: typeof gone) => {
      const all = [...list].sort((a, b) => b.ovr - a.ovr).map((p) => p.name);
      return all.length > 3 ? t('{list} and {n} more', { list: all.slice(0, 2).join(', '), n: word(all.length - 2) }) : listOf(x, all);
    };
    const after = v.games.slice(first, n).map((game, k) => ({ game, i: first + k }));
    const known = after.length > 0 && after.every((y) => y.game[1].result) ? after : undefined;
    const prior = v.games.slice(0, first);
    const was = prior.length >= MIN_GAMES && prior.every(([, g]) => g.result) ? recordOf(prior) : undefined;
    const vars = { gone: names(gone), came: names(came), team };
    const chapters: Chapter[] = [{
      day: e.day,
      tone: 'plain',
      title: t('The trade'),
      text: gone.length && came.length ? t('{gone} to the {team} for {came}.', vars) : gone.length ? t('{gone} to the {team}.', vars) : t('{came} in from the {team}.', vars),
    }];
    for (const k of LOOK_BACK) {
      if (!known || known.length < k) break;
      const r = record(known.slice(0, k));
      const better = winPct(r) >= (was ? winPct(was) : 0.5);
      chapters.push({
        day: dayOf(known[k - 1]),
        tone: better ? 'ok' : 'bad',
        title: t('{n} games later', { n: cap(word(k)) }),
        text: was ? t('They are {a}; before it they were {b}.', { a: wlText(r), b: wlText(was) }) : t('They are {wl}.', { wl: wlText(r) }),
      });
    }
    // Meeting the other team is part of the story.
    const star = best(gone.filter((p) => p.there));
    const who = star && lastName(star.name);
    const met = after.filter((y) => rivalOf(y) === partner && y.game[1].result);
    met.forEach((y, k) =>
      chapters.push({ day: dayOf(y), tone: won(y) ? 'ok' : 'bad', title: k ? t('The {team} again', { team }) : who ? t('Facing {name}', { name: who }) : t('Face to face with the {team}', { team }), text: line(x, y) }),
    );
    chapters.sort((a, b) => a.day.localeCompare(b.day));
    const meeting = v.games.slice(n).find(([, g]) => g.rival === partner);
    const open = !x.ended && (after.length < TRADE_GAMES || (Boolean(meeting) && !met.length));
    const r = known && record(known);
    const when = meeting && { day: date(meeting[0]), team, name: who ?? '' };
    return [{
      id: `trade-${e.id}`,
      kind: 'trade',
      open,
      from: e.day,
      to: open ? undefined : (after.length ? dayOf(after[after.length - 1]) : e.day),
      chapters,
      rival: partner,
      title: gone.length && came.length ? t('{a} for {b}', { a: lastName(best(came).name), b: lastName(best(gone).name) }) : t('The {name} trade', { name: lastName(best([...gone, ...came]).name) }),
      text: !r ? chapters[0].text : was ? t('Since the trade the team is {a}. Before it, {b}.', { a: wlText(r), b: wlText(was) }) : t('Since the trade the team is {a}.', { a: wlText(r) }),
      next: !open ? undefined
        : !when ? continues(x)
        : !who ? t('Goes on {day} against the {team}', when)
        : meeting[1].away ? t('Goes on {day}: they visit {name} and the {team}', when) : t('Goes on {day}: {name} is back with the {team}', when),
      ends: [],
    }];
  });
}

/* Rivals ------------------------------------------------------------------- */

const ATTEMPT = { es: ['tercera', 'cuarta', 'quinta', 'sexta'], en: ['third', 'fourth', 'fifth', 'sixth'] };

function rivalStories(x: Context): Storyline[] {
  const { v, n } = x;
  const { t, lang, nameOf, date } = v.voice;
  const word = wordIn(lang);
  return [...new Set(v.games.slice(0, n).map(([, g]) => g.rival))].flatMap((rival): Storyline[] => {
    const items = v.games.slice(0, n).map((game, i) => ({ game, i })).filter((y) => rivalOf(y) === rival);
    if (!items.every((y) => y.game[1].result)) return [];
    const first = items.findIndex(won);
    const lost = first < 0 ? items.length : first;
    if (lost < HOODOO) return [];
    const team = nameOf(rival);
    const rest = v.games.slice(n).filter(([, g]) => g.rival === rival);
    const settled = first >= 0;
    // In the later seasons, a calendar with gaps does not say whether they meet again.
    const open = !settled && !x.ended && (rest.length > 0 || !v.whole);
    // Two meetings and no more are too few to call it a jinx.
    if (!settled && !open && lost <= HOODOO) return [];
    const story = settled ? items.slice(0, first + 1) : items;
    const next = rest[0];
    return [{
      id: `rival-${rival}`,
      kind: 'rival',
      open,
      from: dayOf(story[0]),
      to: open ? undefined : dayOf(story[story.length - 1]),
      rival,
      title: settled ? t('Even with the {team}', { team }) : t('They cannot beat the {team}', { team }),
      chapters: story.map((y, k): Chapter => ({
        day: dayOf(y),
        tone: won(y) ? 'ok' : 'bad',
        title: won(y) ? t('At last') : !k ? t('The first blow') : k === 1 ? t('Another loss') : t('That makes {n}', { n: word(k + 1) }),
        text: line(x, y),
      })),
      text: settled ? t('They won at the {nth} attempt, after {n} losses.', { nth: ATTEMPT[lang][Math.min(lost - HOODOO, 3)], n: word(lost) })
        : lost === HOODOO ? t('They have lost both meetings this season.')
        : open ? t('They have lost all {n} meetings this season.', { n: word(lost) }) : t('They lost all {n} meetings of the season.', { n: word(lost) }),
      next: open && next ? (next[1].away ? t('Goes on {day} on the road', { day: date(next[0]) }) : t('Goes on {day} at home', { day: date(next[0]) })) : undefined,
      ends: open ? [{ up: true, text: t('Beating them once settles the score') }] : [],
    }];
  });
}

/* In the news ---------------------------------------------------------------- */

export interface StoryNews {
  label: string;
  title: string;
  text: string;
}

/** The open story a game to come belongs to. `n`: games played before it. */
export function storyBefore(v: SeasonView, n: number): StoryNews | undefined {
  const { t } = v.voice;
  const rival = v.games[n]?.[1].rival;
  const open = storylines(v, n).filter((s) => s.open);
  const s = open.find((y) => y.rival !== undefined && y.rival === rival) ?? open.find((y) => y.kind === 'slump' || y.kind === 'streak');
  if (!s) return undefined;
  const end = s.ends[0]?.text;
  return { label: t('The story · Chapter {n}', { n: s.chapters.length + 1 }), title: s.title, text: `${s.text}${end ? ` ${end}.` : ''}` };
}

/** The chapter a game you played adds to a story. `n`: its number, counting it. */
export function storyAfter(v: SeasonView, n: number): StoryNews | undefined {
  const { t } = v.voice;
  const game = v.games[n - 1];
  if (!game) return undefined;
  const chapterOf = (s: Storyline) => s.chapters.map((c) => c.to ?? c.day).lastIndexOf(game[0]);
  const fresh = storylines(v, n).filter((s) => chapterOf(s) >= 0);
  // A story that ends today comes first, then the one about this rival.
  const s = fresh.find((y) => !y.open) ?? fresh.find((y) => y.rival === game[1].rival) ?? fresh[0];
  if (!s) return undefined;
  const k = chapterOf(s);
  const end = s.ends[0]?.text;
  return { label: t('{title} · Chapter {n}', { title: s.title, n: k + 1 }), title: s.chapters[k].title, text: `${s.text}${end ? ` ${end}.` : ''}` };
}
