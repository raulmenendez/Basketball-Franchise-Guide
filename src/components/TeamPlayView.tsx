import { Check, TriangleAlert } from 'lucide-react';
import { useMemo } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { LeagueLedgerState } from '../types/nba';
import { totalRecord, useGameDaySaved } from '../utils/gameDay';
import { useStandings } from '../utils/standings';
import { useTableTeam } from './RealLeague';
import { actStyle, RosterBox, RosterHead, RosterHero, RosterNums } from './RosterArt';
import { AdviceId, playAdvice, PlayAdvice, playedGames, WinLoss, winLossOf } from '../utils/teamPlay';

interface Text {
  good?: true;
  title: string;
  groups: [string, string];
  todo: string;
}

/** What each piece of advice says, in English (translated with t()). */
const TEXT: Record<Exclude<AdviceId, 'venue'>, Text> = {
  fg: { title: 'You lose when you shoot worse', groups: ['You shoot better than them', 'They shoot better than you'], todo: 'look for open shots: move the ball before you shoot.' },
  three: { title: 'Threes decide your games', groups: ['You hit threes better', 'They hit threes better'], todo: 'close out on their shooters and only take the open threes.' },
  reb: { title: 'Rebounds are costing you games', groups: ['You get more rebounds', 'They get more rebounds'], todo: 'box out on every shot and play a big lineup longer.' },
  oreb: { title: 'Second chances are costing you games', groups: ['You get more offensive rebounds', 'They get more offensive rebounds'], todo: 'box out before you run, and keep a big man near the rim.' },
  ast: { title: 'You win when you share the ball', groups: ['More assists than them', 'Fewer assists than them'], todo: 'start each play with your best passer and avoid long one-on-ones.' },
  tov: { title: 'Turnovers are costing you games', groups: ['You lose the ball less', 'You lose the ball more'], todo: 'play it safe against pressure and hand the ball to your best passer.' },
  paint: { title: 'You lose when they own the paint', groups: ['More points in the paint than them', 'Fewer points in the paint than them'], todo: 'attack the rim more and protect yours with your best shot blocker.' },
  fastBreak: { title: 'You lose when they outrun you', groups: ['More fast break points than them', 'Fewer fast break points than them'], todo: 'get back on defense and run after each of your rebounds.' },
  bench: { title: 'You lose when their bench wins', groups: ['Your bench scores more', 'Their bench scores more'], todo: 'keep a starter on the floor with the second unit.' },
  close: { title: 'Close games slip away', groups: ['By more than 5 points', 'By 5 points or fewer'], todo: 'save a timeout for the end and put your best free-throw shooters on the floor.' },
  rest: { title: 'Back-to-back games are hard on you', groups: ['Rested', 'Second day in a row'], todo: 'share the minutes: use your bench more in the second game.' },
};
const HOME: Text = { good: true, title: 'You win far more at home', groups: ['At home', 'Away from home'], todo: 'away from home, slow the game down and avoid a bad first quarter.' };
const AWAY: Text = { title: 'You do better away than at home', groups: ['At home', 'Away from home'], todo: 'at home, start the game with the plan that works for you on the road.' };
const textOf = ({ id, reversed }: PlayAdvice) => (id === 'venue' ? (reversed ? AWAY : HOME) : TEXT[id]);

const COLOR = { w: 'bg-[#15803d] dark:bg-[#3fae6b]', l: 'bg-[#c0362c] dark:bg-[#e0665c]' };
const wl = (r: WinLoss) => `${r.w}-${r.l}`;

function Split({ label, rec }: { label: string; rec: WinLoss }) {
  return (
    <div className="my-2">
      <div className="flex items-baseline justify-between gap-3 text-sm text-slate-900">
        <span>{label}</span>
        <b className="font-condensed text-lg leading-none">{wl(rec)}</b>
      </div>
      <div className="mt-1.5 flex gap-0.5" aria-hidden>
        {(['w', 'l'] as const).map((k) => rec[k] > 0 && <i key={k} className={`h-[9px] rounded-[3px] ${COLOR[k]}`} style={{ flex: `${rec[k]} 1 0` }} />)}
      </div>
    </div>
  );
}

/** Your games of the season with a result, and your record as the rest of the app tells it. */
function usePlayed(state: LeagueLedgerState) {
  const { teamId } = useMyTeam();
  const season = state.activeSeason;
  const { games, records } = useGameDaySaved(ERA.id, teamId ?? '').saved;
  const standings = useStandings(ERA.id, season);
  const list = useMemo(() => playedGames(games, teamId ?? '', season), [games, teamId, season]);
  // Your standings, else the W-L you typed, else your games.
  const row = standings?.rows[teamId ?? ''];
  return { list, total: row && row.w + row.l > 0 ? row : totalRecord(records[season], winLossOf(list)) };
}

/** Your record: whole, at home, away and lately; nothing without games. */
export function useTeamNums(state: LeagueLedgerState): [value: string, label: string][] {
  const { t } = usePrefs();
  const { list, total } = usePlayed(state);
  if (!list.length) return [];
  return [
    [wl(total), t('Record')],
    [wl(winLossOf(list.filter((g) => !g.game.away))), t('At home')],
    [wl(winLossOf(list.filter((g) => g.game.away))), t('Away')],
    [wl(winLossOf(list.slice(-10))), t('Last 10')],
  ];
}

/** Home → Your team → Your play: what repeats itself in the games of your save, and what to try. */
export function TeamPlayView({ state, onAdd }: { state: LeagueLedgerState; onAdd: () => void }) {
  const { t } = usePrefs();
  const { teamId } = useMyTeam();
  const team = useTableTeam(state.activeSeason)(teamId ?? '');
  const nums = useTeamNums(state);
  const { list } = usePlayed(state);
  const advice = useMemo(() => playAdvice(list), [list]);
  const n = list.length;
  const withStats = list.filter((g) => g.game.stats).length;
  const kind = (a: PlayAdvice) => t(textOf(a).good ? 'What works for you' : 'To improve');
  const legend = (
    <p className="flex gap-x-4 text-[12.5px] text-slate-500" aria-hidden>
      {([['w', t('Wins')], ['l', t('Losses')]] as const).map(([k, label]) => (
        <span key={k} className="flex items-center gap-1.5">
          <i className={`h-2.5 w-2.5 rounded-[3px] ${COLOR[k]}`} />
          {label}
        </span>
      ))}
    </p>
  );
  const body = (a: PlayAdvice) => (
    <>
      {textOf(a).groups.map((label, i) => (
        <Split key={label} label={t(label)} rec={a.groups[i]} />
      ))}
      <p className="mt-3 border-t border-slate-200 pt-2.5 text-sm leading-snug">
        <b>{t('Try this:')}</b> {t(textOf(a).todo)}
      </p>
    </>
  );
  const [first, ...rest] = advice;
  return (
    <div className="space-y-3">
      {first ? (
        <RosterHero team={team} kicker={kind(first)} name={t(textOf(first).title)}>
          <RosterNums items={nums} />
          {legend}
          {body(first)}
        </RosterHero>
      ) : (
        n > 0 && <RosterBox><RosterNums items={nums} /></RosterBox>
      )}
      {rest.length > 0 && <RosterHead title={t('It also repeats itself')} />}
      {rest.map((a) => {
        const Icon = textOf(a).good ? Check : TriangleAlert;
        return (
          <RosterBox key={a.id}>
            <div className="rt-top">
              <Icon size={18} className={textOf(a).good ? 'shrink-0 text-emerald-700 dark:text-emerald-400' : 'rt-warn shrink-0'} aria-label={kind(a)} />
              <h3 className="!whitespace-normal py-1">{t(textOf(a).title)}</h3>
            </div>
            <div className="rt-body !pt-0">{body(a)}</div>
          </RosterBox>
        );
      })}
      {(!advice.length || !withStats) && (
        <RosterBox>
          <div className="rt-body">
            <p className="rt-text">
              {!n
                ? t('Note the results of your games and you will see here what goes with your wins and your losses.')
                : !advice.length
                  ? t('Nothing clearly repeats itself in your games yet. Advice shows up as you note more of them.')
                  : t('This advice comes from the results alone.')}{' '}
              {!withStats && t('With the team stats of your games (Game Day, by photo or by hand), the app also looks at shooting, rebounds, turnovers and the bench.')}
            </p>
            <div className="rt-sign mt-2.5" style={actStyle(team.color)}>
              <button type="button" onClick={onAdd}>{t('Add games or stats')}</button>
            </div>
          </div>
        </RosterBox>
      )}
      {n > 0 && (
        <p className="px-2 text-center text-[12.5px] leading-snug text-slate-500">
          {n === 1 ? t('With 1 game noted') : t('With {n} games noted', { n })}
          {withStats > 0 && `, ${t('{n} with stats', { n: withStats })}`}. {t('Two things happening together does not always mean that one causes the other.')}
        </p>
      )}
    </div>
  );
}
