import { ArrowDown, ArrowUp, Check, ChevronLeft, Target } from 'lucide-react';
import { useState } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import type { SeasonId } from '../types/nba';
import { boardAt, expectedGoal, goalHint, goalLimit, goalShort, goalTag, goalTitle, type Mood, MOODS, type Reason, requestText, type Verdict } from '../utils/board';
import { GOAL_IDS, type GoalId, setGoal } from '../utils/goals';
import { gamesOf } from '../utils/progress';
import { recordAt, type SeasonView } from '../utils/seasonView';
import { TEXT, TITLE } from './LeagueStories';
import { useTableTeam } from './RealLeague';
import { actStyle, longestWord, RosterHero, RosterNums, RosterSection } from './RosterArt';

const TONE = {
  ok: { text: 'text-[#15803d] dark:text-[#4ade80]', bar: 'bg-[#15803d] dark:bg-[#4ade80]' },
  mid: { text: 'text-[#8a5a00] dark:text-[#f5b301]', bar: 'bg-[#c98a1b] dark:bg-[#f5b301]' },
  bad: { text: 'text-[#b91c1c] dark:text-[#ff8a80]', bar: 'bg-[#b91c1c] dark:bg-[#ff8a80]' },
};
const toneOf = (m: Mood) => TONE[m === 1 ? 'bad' : m === 2 ? 'mid' : 'ok'];
const PRIMARY = 'inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-orange px-4 text-[14.5px] font-bold text-[#fff] active:scale-[0.99]';
const TINT = 'bg-[color-mix(in_srgb,#f5b301_16%,transparent)]';

/** The five steps of the board's mood, from «at the limit» to «thrilled». */
export function MoodBar({ mood }: { mood: Mood }) {
  const { t } = usePrefs();
  return (
    <div className="my-2.5" role="img" aria-label={t('{mood}: {n} out of 5', { mood: t(MOODS[mood]), n: mood })}>
      <div className="grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((n) => <i key={n} className={`h-2.5 rounded-[3px] ${n <= mood ? toneOf(mood).bar : 'bg-slate-200'}`} />)}
      </div>
      <div className="mt-1 flex justify-between text-[12.5px] text-slate-500">
        <span>{t(MOODS[1])}</span>
        <span>{t(MOODS[5])}</span>
      </div>
    </div>
  );
}

/** Sentences for (↑) and against (↓). */
export function Signs({ list }: { list: Reason[] }) {
  const { t } = usePrefs();
  return (
    <ul className="mt-2.5 space-y-1.5 text-[14.5px] leading-snug text-slate-800">
      {list.map((r) => {
        const Icon = r.up ? ArrowUp : ArrowDown;
        return (
          <li key={r.text} className="flex gap-2">
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${TONE[r.up ? 'ok' : 'bad'].text}`} strokeWidth={2.75} aria-hidden="true" />
            <span><span className="sr-only">{r.up ? t('In favor') : t('Against')}: </span>{r.text}</span>
          </li>
        );
      })}
    </ul>
  );
}

type Nums = [value: string, label: string][];

/** What the board thinks of your season, or the way to set its goal. `nums`: your record, under the band. */
export function BoardCard({ view, nums, onGoal }: { view: SeasonView; nums: Nums; onGoal: () => void }) {
  const { t } = usePrefs();
  const { goal } = view;
  const team = useTableTeam(view.season)(view.me);
  const numbers = nums.length > 0 && <RosterNums items={nums} />;
  if (!goal)
    return (
      <RosterHero team={team} kicker={t('The board')} name={t('Set a goal for the season')}>
        {numbers}
        <p className="rt-text">{t('The board will measure you by it, and the news will tell whether you are close or far. It only gives its opinion: nothing in your save changes.')}</p>
        <div className="rt-sign mt-2.5" style={actStyle(team.color)}>
          <button type="button" onClick={onGoal}><Target size={17} aria-hidden="true" />{t('Choose a goal')}</button>
        </div>
      </RosterHero>
    );
  const b = boardAt(view, goal, view.done);
  const request = b.request && requestText(view, b.request);
  const mood = t(MOODS[b.mood]);
  return (
    <RosterHero team={team} kicker={t('The board')} name={mood} longest={Math.max(9, longestWord(mood))} line={t('Goal: {goal}', { goal: t(goalShort[goal.id]) })}>
      {numbers}
      <MoodBar mood={b.mood} />
      <p className="rt-text">{b.lead}</p>
      {b.reasons.length > 0 && <Signs list={b.reasons} />}
      {request && (
        <div className={`mt-3 rounded-lg px-3 py-2.5 ${TINT}`}>
          <p className={`text-[13px] font-bold ${TONE.mid.text}`}>{t('What they ask for')}</p>
          <h4 className={`${TITLE} my-0.5`}>{request.title}</h4>
          <p className={TEXT}>{request.text}</p>
        </div>
      )}
      {gamesOf(recordAt(view, view.done)) < goalLimit(goal) && (
        <div className="rt-sign mt-3">
          <button type="button" className="second" onClick={onGoal}>{t('Change the goal')}</button>
        </div>
      )}
    </RosterHero>
  );
}

/** The games are over but not the season: the board waits to see how it ends. */
export function BoardWaits({ view, goal, nums }: { view: SeasonView; goal: GoalId; nums: Nums }) {
  const { t } = usePrefs();
  const team = useTableTeam(view.season)(view.me);
  return (
    <RosterHero team={team} kicker={t('The board')} name={t('The verdict, when your season ends')} line={t('Goal: {goal}', { goal: t(goalShort[goal]) })}>
      {nums.length > 0 && <RosterNums items={nums} />}
      <p className="rt-text">{t('It will show up here as soon as the playoff bracket says how far you got.')}</p>
    </RosterHero>
  );
}

/** Chooses the goal of the season, in place of the rest. `place`: your starting five among the `of` of the league. */
export function GoalPage({ view, place, ovr, onBack }: { view: SeasonView; place?: { roster: number; of: number }; ovr?: number; onBack: () => void }) {
  const { t, seasonShort } = usePrefs();
  const { goal, season } = view;
  const expected = expectedGoal(place?.roster, place?.of);
  const [id, setId] = useState<GoalId>(goal?.id ?? expected ?? 'playoffs');
  const from = goal?.from ?? gamesOf(recordAt(view, view.done));
  const save = () => {
    // The board remembers the roster you had when you set the first one.
    setGoal(ERA.id, season, { ...(goal ?? place), id, from });
    onBack();
  };
  return (
    <div>
      <button type="button" onClick={onBack} className="-ml-1 inline-flex min-h-10 cursor-pointer items-center gap-0.5 text-[13.5px] text-slate-600 hover:text-slate-900"><ChevronLeft className="h-4 w-4" aria-hidden="true" />{t('Your team')}</button>
      <p className="text-[13px] text-slate-500">{seasonShort(season)} · {view.voice.nameOf(view.me)}</p>
      <h1 className="mb-2 mt-0.5 font-condensed text-[30px] font-bold leading-[1.1] text-slate-900 text-balance">{t('What is your goal this year?')}</h1>
      <p className={`mb-3.5 ${TEXT}`}>
        {t('The news will measure you by it until the end of the season.')}
        {place && ovr && ` ${t('Your starting five is number {n} in the league, with an average of {ovr}.', { n: place.roster, ovr: ovr.toFixed(1) })}`}
      </p>
      <div role="radiogroup" aria-label={t('Goal of the season')} className="space-y-2">
        {[...GOAL_IDS].reverse().map((g) => {
          const on = id === g;
          const tag = goalTag(g, expected);
          return (
            <button key={g} type="button" role="radio" aria-checked={on} onClick={() => setId(g)} className={`flex w-full cursor-pointer items-start gap-3 rounded-2xl border-2 bg-white px-3.5 py-3 text-left ${on ? 'border-brand-orange' : 'border-slate-200'}`}>
              <i aria-hidden="true" className={`mt-0.5 h-[22px] w-[22px] shrink-0 rounded-full ${on ? 'border-[7px] border-brand-orange' : 'border-2 border-slate-400'}`} />
              <span className="min-w-0">
                <b className={`block ${TITLE}`}>{t(goalTitle[g])}</b>
                <span className="mt-0.5 block text-[13.5px] leading-snug text-slate-600">{t(goalHint[g])}</span>
                {tag && <span className={`mt-1.5 inline-block rounded-md px-2 py-0.5 text-[12.5px] font-bold ${TINT} ${TONE.mid.text}`}>{t(tag)}</span>}
              </span>
            </button>
          );
        })}
      </div>
      <p className="my-3.5 text-[13.5px] leading-snug text-slate-500">
        {expected && `${t('With an ambitious goal, the board takes longer to lose its patience.')} `}
        {t('You can change it up to your game {n}.', { n: goalLimit({ from }) })}
      </p>
      <button type="button" onClick={save} className={PRIMARY}>{goal ? t('Save') : t('Start with this goal')}</button>
    </div>
  );
}

/** What the board says of a season that is over. `next`: what it expects from the next one, while it has not started. */
export function VerdictCard({ season, team: id, verdict, nums = [], next }: { season: SeasonId; team: string; verdict: Verdict; nums?: Nums; next?: GoalId }) {
  const { t, seasonShort } = usePrefs();
  const team = useTableTeam(season)(id);
  return (
    <RosterHero team={team} kicker={`${t('The verdict of the board')} · ${seasonShort(season)}`} name={verdict.title}>
      {nums.length > 0 && <RosterNums items={nums} />}
      <p className="rt-text">{verdict.text}</p>
      {verdict.exams.length > 0 && (
        <>
          <div className="-mx-3 mb-2.5 mt-3"><RosterSection>{t('The reviews')}</RosterSection></div>
          <ol className="grid grid-cols-4 gap-1.5">
            {verdict.exams.map((x) => (
              <li key={x.game} className="min-w-0">
                <i className={`block h-1.5 rounded-[3px] ${toneOf(x.mood).bar}`} />
                <b className={`mt-1.5 block font-condensed text-[15px] leading-tight max-[359px]:text-[13px] ${toneOf(x.mood).text}`}>{t(MOODS[x.mood])}</b>
                <span className="text-[12px] text-slate-500">{t('Game {n}', { n: x.game })}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {next && (
        <p className="rt-text mt-3 flex gap-2 border-t border-slate-200 pt-2.5">
          <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t('For next season, the board expects you to {goal}. You can choose your goal once you close this one.', { goal: t(goalShort[next]) })}
        </p>
      )}
    </RosterHero>
  );
}
