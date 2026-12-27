import { Activity, Check, TriangleAlert } from 'lucide-react';
import { useMemo } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import { LeagueLedgerState } from '../types/nba';
import { totalRecord, useGameDaySaved } from '../utils/gameDay';
import { useStandings } from '../utils/standings';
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

/** Agenda → Your game: what repeats itself in the games of your save, and what to try. */
export function TeamPlayView({ state, onAdd }: { state: LeagueLedgerState; onAdd: () => void }) {
  const { t } = usePrefs();
  const { teamId, openPicker } = useMyTeam();
  const { getLook } = useTeamLook();
  const season = state.activeSeason;
  const { games, records } = useGameDaySaved(ERA.id, teamId ?? '').saved;
  const standings = useStandings(ERA.id, season);
  const list = useMemo(() => playedGames(games, teamId ?? '', season), [games, teamId, season]);
  const advice = useMemo(() => playAdvice(list), [list]);

  const head = (
    <header className="mb-4">
      <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Activity className="h-3.5 w-3.5" />
        {teamId ? (getLook(teamId, season)?.name ?? t(ERA.name)) : t(ERA.name)}
      </div>
      <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{t('How your team plays')}</h1>
      <p className="mt-1 text-sm leading-snug text-slate-600">{t('What keeps happening in your games, and what to change.')}</p>
    </header>
  );
  const button = 'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-brand-orange px-4 text-[14.5px] font-bold text-[#fff]';
  if (!teamId)
    return (
      <>
        {head}
        <button type="button" onClick={openPicker} className={button}>
          {t('Choose your team')}
        </button>
      </>
    );

  const n = list.length;
  const withStats = list.filter((g) => g.game.stats).length;
  // The record of the rest of the app: your standings, else the one you typed, else your games.
  const row = standings?.rows[teamId];
  const total = row && row.w + row.l > 0 ? row : totalRecord(records[season], winLossOf(list));
  const tiles: [string, string][] = [
    [wl(total), t('Record')],
    [wl(winLossOf(list.filter((g) => !g.game.away))), t('At home')],
    [wl(winLossOf(list.filter((g) => g.game.away))), t('Away')],
    [wl(winLossOf(list.slice(-10))), t('Last 10')],
  ];
  return (
    <>
      {head}
      {n > 0 && (
        <div className="mb-3 grid grid-cols-4 gap-1.5">
          {tiles.map(([value, label]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white px-1 py-2 text-center">
              <b className="block whitespace-nowrap font-condensed text-[22px] leading-none text-slate-900">{value}</b>
              <small className="text-[11.5px] text-slate-500">{label}</small>
            </div>
          ))}
        </div>
      )}
      {advice.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-slate-500" aria-hidden>
          {([['w', t('Wins')], ['l', t('Losses')]] as const).map(([k, label]) => (
            <span key={k} className="flex items-center gap-1.5">
              <i className={`h-2.5 w-2.5 rounded-[3px] ${COLOR[k]}`} />
              {label}
            </span>
          ))}
        </div>
      )}
      {advice.map((a) => {
        const x = textOf(a);
        return (
          <section key={a.id} className="mb-3 rounded-xl border border-slate-200 bg-white p-3.5">
            <h2 className="mb-2.5 flex items-center gap-2 font-condensed text-[22px] font-bold leading-[1.1] text-slate-900">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${x.good ? 'bg-[#15803d] text-[#fff] dark:bg-[#3fae6b] dark:text-[#0e1828]' : 'bg-[#c98a1b] text-[#13233f] dark:bg-[#d9a441]'}`}>
                {x.good ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : <TriangleAlert className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />}
              </span>
              {t(x.title)}
            </h2>
            {x.groups.map((label, i) => (
              <Split key={label} label={t(label)} rec={a.groups[i]} />
            ))}
            <p className="mt-3 border-t border-slate-200 pt-2.5 text-sm leading-snug text-slate-900">
              <b>{t('Try this:')}</b> {t(x.todo)}
            </p>
          </section>
        );
      })}
      {(!advice.length || !withStats) && (
        <section className="mb-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-normal text-slate-700">
          <p className="mb-3">
            {!n
              ? t('Note the results of your games and you will see here what goes with your wins and your losses.')
              : !advice.length
                ? t('Nothing clearly repeats itself in your games yet. Advice shows up as you note more of them.')
                : t('This advice comes from the results alone.')}{' '}
            {!withStats && t('With the team stats of your games (Game Day, by photo or by hand), the app also looks at shooting, rebounds, turnovers and the bench.')}
          </p>
          <button type="button" onClick={onAdd} className={button}>
            {t('Add games or stats')}
          </button>
        </section>
      )}
      {n > 0 && (
        <p className="px-2 text-center text-[12.5px] leading-snug text-slate-500">
          {n === 1 ? t('With 1 game noted') : t('With {n} games noted', { n })}
          {withStats > 0 && `, ${t('{n} with stats', { n: withStats })}`}. {t('Two things happening together does not always mean that one causes the other.')}
        </p>
      )}
    </>
  );
}
