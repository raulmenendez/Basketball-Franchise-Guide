import type { SeasonId } from '../types/nba';
import { addDays } from './agenda';
import type { RealGame } from './gameDay';
import { type DatedGame, pair, type Voice, wlText } from './gameNews';
import { type Fact, frontPage, type FrontPage } from './leagueStory';
import type { LeagueTeam } from './progress';
import { surname } from './realGame';
import { realPower, realTable } from './realLeague';
import { compareWithReal, type SeasonStandings, type WL } from './standings';

/**
 * The front page of the real league up to a day. The same stories as in your save, plus the ones
 * that need the result of every game: streaks, big nights, routs and how each team does at home.
 */

export interface RealStoryInput extends Voice {
  season: SeasonId;
  teams: LeagueTeam[];
  schedule: Record<string, RealGame[]>;
  /** Last day with results that counts. */
  day: string;
  myTeam: string | null;
  /** Standings of your save, to compare your team. */
  mine?: Record<string, WL>;
}

/** Wins or losses in a row that are news. */
const STREAK = 5;
/** Days a big night or a rout is news. */
const RECENT = 7;
const BIG_NIGHT = 40;
const ROUT = 30;
/** Games at home (or away) without a defeat (or a win). */
const VENUE = 8;
/** Games every team needs before its average margin means something. */
const MARGIN = 15;

type Played = RealGame & [string, string, number, number, number];
const playedBy = (list: RealGame[] | undefined, day: string) => (list ?? []).filter((g): g is Played => g[0] <= day && g[3] !== undefined && g[4] !== undefined);

/** The real standings of a day, with those of every week before it, as if you had read them. */
export function realReadings(schedule: Record<string, RealGame[]>, teams: LeagueTeam[], day: string): SeasonStandings {
  const ids = new Set(teams.map((x) => x.id));
  const linesOf = (d: string) => realTable(schedule, d).filter((l) => ids.has(l.id));
  const first = Object.values(schedule).reduce((min, l) => (l[0] && l[0][0] < min ? l[0][0] : min), day);
  const before: NonNullable<SeasonStandings['before']> = [];
  for (let d = addDays(day, -7); d >= first; d = addDays(d, -7)) before.unshift({ day: d, rows: linesOf(d).map((l) => [l.id, l.wl.w, l.wl.l]) });
  return { rows: Object.fromEntries(linesOf(day).map((l, tie) => [l.id, { ...l.wl, tie }])), updated: '', day, before };
}

export function realFrontPage(x: RealStoryInput, saved: SeasonStandings): FrontPage {
  const { t, lang, nameOf: name, schedule, day, myTeam: me, mine } = x;
  const ids = new Set(x.teams.map((y) => y.id));
  const lines = realTable(schedule, day).filter((l) => ids.has(l.id));
  const lineOf = Object.fromEntries(lines.map((l) => [l.id, l]));
  const games = Object.fromEntries(lines.map((l) => [l.id, playedBy(schedule[l.id], day)]));
  const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  const won = (g: Played) => g[3] > g[4];
  const score = (g: Played) => pair(Math.max(g[3], g[4]), Math.min(g[3], g[4]));

  /* The best of the whole league, each told once --------------------------- */
  const all = lines.flatMap((l) => games[l.id].map((g) => ({ id: l.id, g })));
  const recent = all.filter(({ g }) => g[0] > addDays(day, -RECENT));
  const margin = (g: Played) => g[3] - g[4];
  const widest = Math.max(0, ...all.map(({ g }) => margin(g)));
  const rout = recent.reduce<(typeof all)[number] | undefined>((best, y) => (margin(y.g) >= ROUT && (!best || margin(y.g) > margin(best.g)) ? y : best), undefined);
  // Two players tied as the best of their team would make two headlines.
  const star = recent.reduce<(typeof all)[number] | undefined>((best, y) => (y.g[5] && !y.g[5][0].includes(' / ') && y.g[5][1] >= BIG_NIGHT && (!best || y.g[5][1] > best.g[5]![1]) ? y : best), undefined);
  const byMargin = lines.every((l) => games[l.id].length >= MARGIN) ? [...lines].sort((a, b) => b.net - a.net) : [];

  const facts = (id: string): Fact[] => {
    const out: Fact[] = [];
    const list = games[id] ?? [];
    const last = list[list.length - 1];
    if (!last) return out;
    const up = won(last);
    const n = Number(lineOf[id].streak.slice(1));
    if (n >= STREAK) {
      const stop = list[list.length - 1 - n];
      const vars = stop && { day: x.date(stop[0]), y: name(stop[1]), score: score(stop) };
      out.push({
        kind: 'streak',
        up,
        score: 18 + 4 * n,
        titles: up ? ['Nobody stops the {x}', 'The {x} cannot stop winning'] : ['The {x} cannot find a win', 'The {x} are in free fall'],
        text: [
          t(up ? 'They have won {n} in a row.' : 'They have lost {n} in a row.', { n }),
          vars ? t(up ? 'Their last defeat was on {day}, {score} against the {y}.' : 'Their last win was on {day}, {score} against the {y}.', vars) : t(up ? 'They have not lost yet this season.' : 'They have not won yet this season.'),
        ].join(' '),
      });
    }
    if (star?.id === id) {
      const { g } = star;
      const [who, pts] = g[5]!;
      out.push({
        kind: 'star',
        up: true,
        score: 30 + 2 * (pts - BIG_NIGHT),
        titles: [t('{p} scores {n} points', { p: surname(who), n: pts })],
        text: t(won(g) ? 'The best night of the week: on {day}, as the {me} beat the {y} {score}.' : 'The best night of the week: on {day}, though the {me} lost {score} to the {y}.', { day: x.date(g[0]), me: name(id), y: name(g[1]), score: score(g) }),
      });
    }
    if (rout?.id === id) {
      const { g } = rout;
      out.push({
        kind: 'rout',
        up: true,
        score: margin(g) === widest ? 46 : margin(g) - 6,
        titles: [t('The {x} crush the {y}', { x: name(id), y: name(g[1]) })],
        text: `${t('They won {score} on {day}', { score: score(g), day: x.date(g[0]) })}${t(margin(g) === widest ? ', the widest win of the season in the league.' : ', by {n} points.', { n: margin(g) })}`,
      });
    }
    for (const away of [0, 1]) {
      const there = list.filter((g) => g[2] === away);
      const w = there.filter(won).length;
      if (there.length < VENUE || (away ? w > 0 : w < there.length)) continue;
      out.push({
        kind: 'venue',
        up: !away,
        score: 22 + there.length,
        titles: [away ? 'The {x} cannot win on the road' : 'Nobody wins on the court of the {x}'],
        text: t(away ? 'They have lost every game away: {wl}.' : 'They have won every game at home: {wl}.', { wl: pair(w, there.length - w) }),
      });
    }
    if (byMargin[0]?.id === id) out.push({ kind: 'margin', up: true, score: 22, titles: ['Nobody dominates like the {x}'], text: t('Their average margin is the best in the league: {n} points per game.', { n: signed(byMargin[0].net) }) });
    const worst = byMargin[byMargin.length - 1];
    if (worst?.id === id) out.push({ kind: 'margin', up: false, score: 20, titles: ['The {x} are having a hard time'], text: t('Their average margin is the worst in the league: {n} points per game.', { n: signed(worst.net) }) });
    return out;
  };

  const asGames: DatedGame[] = (me ? (games[me] ?? []) : []).map((g) => [g[0], { rival: g[1], ...(g[2] ? { away: true } : {}), result: won(g) ? 'W' : 'L', score: [g[3], g[4]] }]);
  const page = frontPage({
    ...x,
    saved,
    ovrs: {},
    real: null,
    games: asGames,
    known: {
      facts,
      ranking: (d) => realPower(realTable(schedule, d).filter((l) => ids.has(l.id) && l.wl.w + l.wl.l > 0)),
      why: (id) => t('{n} points per game, {wl} in the last {k}', { n: signed(lineOf[id].net), wl: wlText(lineOf[id].last10), k: lineOf[id].last10.w + lineOf[id].last10.l }),
    },
  });

  // After a handful of games the ranking jumps every night: its arrows would say nothing.
  if (page.young) {
    page.power = page.power.map(({ move: _, ...r }) => r);
    page.since = undefined;
  }

  // Your team, next to the one of your save when both have played the same games.
  const own = me ? mine?.[me] : undefined;
  const cmp = own && compareWithReal(own, schedule[me!]);
  if (page.mine && cmp && !cmp.partial) {
    const line = cmp.diff
      ? t(cmp.diff > 0 ? 'In your save they are {wl}: {n} more wins than here after the same games.' : 'In your save they are {wl}: {n} fewer wins than here after the same games.', { wl: wlText(own!), n: Math.abs(cmp.diff) })
      : t('In your save they are {wl}, the same as here after the same games.', { wl: wlText(own!) });
    page.mine.text += ` ${line}`;
  }
  return page;
}
