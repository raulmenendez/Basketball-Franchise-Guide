import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ERA } from '../data/era';
import { rosterPlace, useSeasonView, useTeamOvrs, useVoice } from '../hooks/useSeasonView';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import type { LeagueLedgerState } from '../types/nba';
import { postseasonStart } from '../utils/agenda';
import { expectedGoal, verdictOf } from '../utils/board';
import { frontPage } from '../utils/leagueStory';
import { myOutcome, teamsOf, useHistory, useSaveChanges } from '../utils/seasonHistory';
import { useStandings } from '../utils/standings';
import { storylines } from '../utils/storylines';
import { BoardCard, BoardWaits, GoalPage, VerdictCard } from './Board';
import { useMatchup } from './GameDay';
import { StoryRow } from './LeagueStories';
import { RosterBox, RosterHead, RosterNums } from './RosterArt';
import { StorylineCards } from './Storylines';
import { TeamPlayView, useTeamNums } from './TeamPlayView';

const PARTS = ['goal', 'stories', 'play'] as const;
type Part = (typeof PARTS)[number];
const LABEL: Record<Part, string> = { goal: 'Goal', stories: 'Storylines', play: 'Your play' };

/** Home → Your team: your own season, apart from the news of the league. What the board thinks of it, the stories that go on and how you play. */
export function YourTeam({ state, onAdd }: { state: LeagueLedgerState; /** Goes to where games are noted */ onAdd: () => void }) {
  const { t } = usePrefs();
  const { teamId, openPicker } = useMyTeam();
  if (!teamId)
    return (
      <RosterBox>
        <div className="rt-top"><h2>{t('Your team')}</h2></div>
        <div className="rt-body !pt-0">
          <p className="rt-text">{t('Pick the team you play with to set its goal and follow its stories.')}</p>
          <div className="rt-sign mt-2.5"><button type="button" onClick={openPicker}>{t('Choose your team')}</button></div>
        </div>
      </RosterBox>
    );
  return <Season key={`${teamId}-${state.activeSeason}`} state={state} team={teamId} onAdd={onAdd} />;
}

function Season({ state, team, onAdd }: { state: LeagueLedgerState; team: string; onAdd: () => void }) {
  const { t } = usePrefs();
  const [part, setPart] = useState<Part>('goal');
  // Choosing the goal opens in place of the rest.
  const [choosing, setChoosing] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const was = useRef(choosing);
  useLayoutEffect(() => {
    if (was.current !== choosing) top.current?.scrollIntoView({ block: 'start' });
    was.current = choosing;
  }, [choosing]);

  const m = useMatchup(state);
  const { season, day } = m;
  const view = useSeasonView(m, state);
  const ovrs = useTeamOvrs(m);
  const voice = useVoice(season);
  const saved = useStandings(ERA.id, season);
  const closed = useHistory(ERA.id)[season];
  const changes = useSaveChanges();
  const over = Boolean(closed) || day >= postseasonStart(season);
  const stories = useMemo(() => (view ? storylines(view) : []), [view]);
  const verdict = useMemo(
    () => (view?.goal && over ? verdictOf(view, view.goal, closed ?? myOutcome(season, team)) : undefined),
    // «changes» looks at it again when the bracket changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, over, closed, season, team, changes],
  );
  // With a goal, the board already says how your team is doing; in the playoffs, the series do.
  const mine = useMemo(
    () => (!view || view.goal || over ? undefined : frontPage({ ...voice, season, teams: teamsOf(season), saved, ovrs, real: m.realSchedule, myTeam: team, games: view.games, day }).mine),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, over, voice.lang, season, saved, ovrs, m.realSchedule, team, day],
  );
  const nums = useTeamNums(state);
  if (!view) return null;
  const place = rosterPlace(ovrs, season, team);
  if (choosing) return <div ref={top} className="scroll-mt-32"><GoalPage view={view} place={place} ovr={ovrs[team]} onBack={() => setChoosing(false)} /></div>;
  const note = 'mb-3 px-1 text-[13px] leading-snug text-slate-500';

  return (
    <div ref={top} className="@container scroll-mt-32">
      <div role="tablist" aria-label={t('Your team')} className="mb-3 flex rounded-xl bg-slate-100 p-1">
        {PARTS.map((x) => (
          <button key={x} type="button" role="tab" aria-selected={part === x} onClick={() => setPart(x)} className={`h-8 flex-1 cursor-pointer rounded-lg text-[13px] font-semibold ${part === x ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}>
            {t(LABEL[x])}
          </button>
        ))}
      </div>
      {part === 'goal' && (
        <div className="space-y-3">
          {verdict ? (
            <VerdictCard season={season} team={team} verdict={verdict} nums={nums} next={expectedGoal(place?.roster, place?.of)} />
          ) : !over ? (
            <BoardCard view={view} nums={nums} onGoal={() => setChoosing(true)} />
          ) : view.goal ? (
            <BoardWaits view={view} goal={view.goal.id} nums={nums} />
          ) : (
            <>
              {nums.length > 0 && <RosterBox><RosterNums items={nums} /></RosterBox>}
              <p className={note}>{t('You played this season without a goal. You can choose one when the next one starts.')}</p>
            </>
          )}
          {mine && (
            <>
              <RosterHead title={t('How you are doing')} />
              <RosterBox><ul><StoryRow story={mine} season={season} /></ul></RosterBox>
            </>
          )}
        </div>
      )}
      {part === 'stories' && (
        <>
          <StorylineCards view={view} list={stories} over={over} />
          {!stories.length && <p className={note}>{over ? t('This season has not left any stories.') : t('The stories of your season will show up here: streaks, trades and rivals you cannot beat.')}</p>}
        </>
      )}
      {part === 'play' && <TeamPlayView state={state} onAdd={onAdd} />}
    </div>
  );
}
