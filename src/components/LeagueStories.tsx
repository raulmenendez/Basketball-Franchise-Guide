import { ArrowDown, ArrowUp, ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, type PointerEvent, type ReactNode, useMemo, useState } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import type { SeasonId } from '../types/nba';
import { postseasonStart } from '../utils/agenda';
import type { RealGame } from '../utils/gameDay';
import type { Voice } from '../utils/gameNews';
import { frontPage, MIN_GAMES, playoffPage, type PowerRow, type Race, type Story } from '../utils/leagueStory';
import { type LeagueTeam, type Track, tracks } from '../utils/progress';
import { type SeasonStandings, useTeamStandings, winPct } from '../utils/standings';
import { MIN_RANKED, useDateFmt, type useMatchup } from './GameDay';
import { useTableTeam } from './RealLeague';
import { crestOf, RosterBars, RosterBox, RosterHead, RosterHero, RosterPlayer } from './RosterArt';
import { TeamCrest } from './TeamCrest';

/** Races shown before unfolding the rest. */
const RACES = 2;
/** Teams named one by one in a note. */
const NAMED = 6;

export const HEAD = 'font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500';
export const TITLE = 'font-condensed text-[20px] font-bold leading-[1.15] text-slate-900 text-balance';
export const TEXT = 'text-[14.5px] leading-[1.5] text-slate-800 text-pretty';

/** The front page of your league: its main story, some more, the strongest teams, the closest races and how the teams have moved. */
export function LeagueStories({ season, teams, saved, ovrs, real, m, onPower }: {
  season: SeasonId;
  teams: LeagueTeam[];
  /** Your standings, with your results so far. */
  saved: SeasonStandings | null;
  /** Average OVR of each starting five. */
  ovrs: Record<string, number>;
  real: Record<string, RealGame[]> | null;
  m: ReturnType<typeof useMatchup>;
  onPower: () => void;
}) {
  const { t, lang } = usePrefs();
  const { getLook } = useTeamLook();
  const fmt = useDateFmt();
  const standings = useTeamStandings(ERA.id, season);
  const { myTeam, day } = m;
  const nameOf = (id: string) => getLook(id, season)?.name ?? id;
  const voice: Voice = { t, lang, nameOf, date: (d) => fmt(d, { day: 'numeric', month: 'short' }) };
  const page = useMemo(
    () => frontPage({ ...voice, season, teams, saved, ovrs, real, myTeam: myTeam ?? null, games: m.games.filter(([d]) => d < postseasonStart(season)), day }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, getLook, season, teams, saved, ovrs, real, myTeam, m.games, day],
  );
  const moved = useMemo(() => {
    const mine = teams.find((x) => x.id === myTeam)?.conference;
    return tracks(saved, teams, season).sort((a, b) => Number(b.conference === mine) - Number(a.conference === mine));
  }, [saved, teams, season, myTeam]);
  const progression = moved.length > 0 && <Progression tracks={moved} season={season} myTeam={myTeam} voice={voice} />;

  const { run, full, rows } = m.playoffs;
  const ranked = (id: string) => Boolean(standings[id]) && Object.values(standings).filter((s) => s.conference === standings[id].conference).length >= MIN_RANKED;
  // In the playoffs the news are the series: the standings are already closed.
  const series = run ? playoffPage({ ...voice, era: ERA.id, season, day, myTeam: myTeam ?? '', games: m.games, standings, ranked }, full, run, rows) : undefined;
  if (series)
    return (
      <div className="stories @container space-y-3">
        <Lead story={series.lead} season={season} label={t('The playoffs')} />
        {series.next && <><RosterHead title={t('What comes next')} /><RosterBox><ul><StoryRow story={series.next} season={season} /></ul></RosterBox></>}
        {series.more.length > 0 && <><RosterHead title={t(series.lead.team === myTeam ? 'The other series' : 'More stories')} /><RosterBox><ul>{series.more.map((s) => <StoryRow key={s.title} story={s} season={season} />)}</ul></RosterBox></>}
        {progression}
        <Note>
          {series.waiting.length > 0 && t('No games noted yet: {list}.', { list: series.waiting.map((x) => x.map(nameOf).join('-')).join(', ') })}
          {t('The stories of the series come from your bracket: keep it up to date by hand or with a photo.')}
        </Note>
      </div>
    );

  const { lead, more, power, races, since, missing } = page;
  return (
    <div className="stories @container space-y-3">
      {!saved && (
        <RosterBox>
          <div className="rt-body">
            <h2 className={TITLE}>{t('Your league has no stories yet')}</h2>
            <p className="rt-text mt-1">{t('Read a photo of the standings of your save, and here you will see which teams surprise, which ones sink and who fights for the playoffs.')}</p>
          </div>
        </RosterBox>
      )}
      {lead && <Lead story={lead} season={season} label={t('The story of the week')} />}
      {more.length > 0 && <><RosterHead title={t('More stories')} /><RosterBox><ul>{more.map((s) => <StoryRow key={s.team} story={s} season={season} />)}</ul></RosterBox></>}
      <Strongest rows={power} season={season} onPower={onPower} />
      <Races races={races} season={season} />
      {progression}
      {saved && (
        <Note>
          {missing.length > 0 && t('Teams not read yet: {teams}. With the whole standings you get every story and race.', { teams: missing.slice(0, NAMED).map(nameOf).join(', ') + (missing.length > NAMED ? '…' : '') })}
          {page.young && t('The stories of the league start once every team has played {n} games.', { n: MIN_GAMES })}
          {saved.day && t('With the standings of your save of {date}.', { date: voice.date(saved.day) })}
          {since ? t('The arrows compare with those of {date}.', { date: voice.date(since) }) : t('The arrows and the progression of the teams come from comparing the standings you read: with another photo in a few days you will start to see them.')}
        </Note>
      )}
    </div>
  );
}

export function Note({ children }: { children: ReactNode[] }) {
  return <p className="px-1 text-[15px] leading-normal text-slate-700">{children.filter(Boolean).join(' ')}</p>;
}

/** The story that matters most, in the colours of its team. */
export function Lead({ story, season, label }: { story: Story; season: SeasonId; label: string }) {
  const { t } = usePrefs();
  const team = useTableTeam(season)(story.team);
  return (
    <RosterHero team={team} kicker={label} name={story.title}>
      <p className="rt-text">{story.text}</p>
      {story.versus && <RosterBars team={team} items={story.versus.map((n, i) => ({ label: t(i ? 'Real life' : 'Your save'), n, text: t('{n} wins', { n }) }))} />}
    </RosterHero>
  );
}

export function StoryRow({ story, season }: { story: Story; season: SeasonId }) {
  const team = useTableTeam(season);
  const ids = story.teams?.length ? story.teams : [story.team];
  return <RosterPlayer say team={team(ids[0])} num={ids.map((id) => <Fragment key={id}>{crestOf(team(id))}</Fragment>)} name={story.title} sub={story.text} />;
}

/** The first teams of the power ranking, with the way to all of them. */
export function Strongest({ rows, season, onPower }: { rows: PowerRow[]; season: SeasonId; onPower: () => void }) {
  const { t } = usePrefs();
  const team = useTableTeam(season);
  if (!rows.length) return null;
  return (
    <>
      <RosterHead title={t('The strongest')} />
      <RosterBox>
        <ol>
          {rows.map((r) => <RosterPlayer key={r.id} team={team(r.id)} num={crestOf(team(r.id))} name={team(r.id).name} sub={r.why} value={<span className="flex items-center gap-2"><Move move={r.move} />{r.place}</span>} />)}
        </ol>
        <button type="button" onClick={onPower} className="rt-foot !mt-0 px-3"><span>{t('See the whole power ranking')}</span><ChevronRight size={17} aria-hidden="true" /></button>
      </RosterBox>
    </>
  );
}

/** The closest races, and the rest behind a button. */
export function Races({ races, season }: { races: Race[]; season: SeasonId }) {
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);
  if (!races.length) return null;
  return (
    <>
      <RosterHead title={t('The races')} />
      {(open ? races : races.slice(0, RACES)).map((r) => <RaceRows key={r.id} race={r} season={season} />)}
      {races.length > RACES && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="rt-more">
          {t(open ? 'See only the closest' : 'See the other races')}
          <ChevronDown className={`ml-1.5 inline h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      )}
    </>
  );
}

function Move({ move }: { move: PowerRow['move'] }) {
  const { t } = usePrefs();
  if (move === undefined) return null;
  const n = Math.abs(move);
  const label = move ? t(move > 0 ? 'Up {n} in the power ranking' : 'Down {n} in the power ranking', { n }) : t('Same place in the power ranking');
  const Icon = move > 0 ? ArrowUp : ArrowDown;
  return (
    <span title={label} className={`inline-flex shrink-0 items-center gap-0.5 text-[15px] font-bold ${move > 0 ? 'text-emerald-700 dark:text-emerald-400' : move < 0 ? 'text-red-700 dark:text-red-400' : 'text-slate-500'}`}>
      {move !== 0 && <Icon className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
      <span aria-hidden="true">{n || '='}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function RaceRows({ race, season }: { race: Race; season: SeasonId }) {
  const team = useTableTeam(season);
  const max = Math.max(0.01, ...race.rows.map((r) => winPct(r.wl)));
  const firstOut = race.rows.findIndex((r) => r.out);
  return (
    <RosterBox>
      <div className="rt-top !block"><h3 className="mb-0.5 !whitespace-normal !leading-[1.05]">{race.title}</h3>{race.text}</div>
      <ul className="border-t border-slate-200">
        {race.rows.map((r, i) => (
          <Fragment key={r.id}>
            {i === firstOut && <li className="rt-cut">{race.cut}</li>}
            <RosterPlayer team={team(r.id)} num={crestOf(team(r.id))} name={team(r.id).name} bar={winPct(r.wl) / max} dim={r.out} value={`${r.wl.w}-${r.wl.l}`} />
          </Fragment>
        ))}
      </ul>
    </RosterBox>
  );
}

const time = (iso: string) => Date.parse(`${iso}T12:00:00Z`);

/** The place of each team of a conference, standings by standings: one stands out and the rest stay behind in grey. */
export function Progression({ tracks: list, season, myTeam, voice, hint }: { tracks: Track[]; season: SeasonId; myTeam?: string | null; voice: Voice; /** What the points of the chart are */ hint?: string }) {
  const { t } = usePrefs();
  const [conference, setConference] = useState('');
  const track = list.find((x) => x.conference === conference) ?? list[0];
  const [picked, setPicked] = useState('');
  const { days, teams } = track;
  const on = teams.find((x) => x.id === picked) ?? teams.find((x) => x.id === myTeam) ?? teams[0];
  // Which standings the line below the chart reads: the last ones until you point at others.
  const [at, setAt] = useState<number | null>(null);
  const shown = Math.min(at ?? days.length - 1, days.length - 1);
  const [from, to] = [time(days[0]), time(days[days.length - 1])];
  const x = (i: number) => ((time(days[i]) - from) / (to - from || 1)) * 100;
  const y = (place: number) => ((place - 0.5) / teams.length) * 100;
  const point = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * 100;
    setAt(days.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0));
  };
  const say = (i: number) => t('{date}: {team}, number {place} with {wl}', { date: voice.date(days[i]), team: voice.nameOf(on.id), place: on.places[i], wl: `${on.wl[i].w}-${on.wl[i].l}` });
  const rows = { gridTemplateRows: `repeat(${teams.length}, 1.95rem)` };
  return (
    <>
    <RosterHead title={t('The progression')} />
    <RosterBox>
    <div className="rt-body">
      {list.length > 1 && (
        <div role="group" aria-label={t('Conference')} className="ui-tabs sm mb-3">
          {list.map((d) => (
            <button
              key={d.conference}
              type="button"
              aria-pressed={d === track}
              onClick={() => { setConference(d.conference); setPicked(''); setAt(null); }}
            >
              {t(d.conference)}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-2.5">
        <ol aria-hidden="true" className="grid text-[14.5px] tabular-nums text-slate-700" style={rows}>{teams.map((r, i) => <li key={r.id} className="grid min-w-3 place-items-center">{i + 1}</li>)}</ol>
        <div className="relative mx-1.5 cursor-crosshair touch-pan-y" onPointerMove={point} onPointerDown={point} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAt(null); }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
            {[...teams].sort((a, b) => Number(a === on) - Number(b === on)).map((r) => (
              <polyline
                key={r.id}
                points={r.places.map((p, i) => `${x(i)},${y(p)}`).join(' ')}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                strokeWidth={r === on ? 3 : 1.5}
                className={r === on ? 'stroke-brand-orange' : 'stroke-slate-500/35'}
              />
            ))}
          </svg>
          <span aria-hidden="true" className="absolute inset-y-0 border-l border-slate-300" style={{ left: `${x(shown)}%` }} />
          {on.places.map((p, i) => (
            <i key={days[i]} aria-hidden="true" className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-orange ${i === shown ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5'}`} style={{ left: `${x(i)}%`, top: `${y(p)}%` }} />
          ))}
        </div>
        <ul className="grid" style={rows}>
          {teams.map((r) => (
            <li key={r.id} className="grid">
              <button type="button" aria-pressed={r === on} onClick={() => setPicked(r.id)} className={`flex cursor-pointer items-center gap-2 text-left text-[15px] ${r === on ? 'font-extrabold text-slate-900' : 'text-slate-700'}`}>
                <TeamCrest teamId={r.id} size="sm" season={season} />
                <span>{voice.nameOf(r.id)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="col-start-2 mt-1 flex justify-between text-[14px] text-slate-700"><span>{voice.date(days[0])}</span><span>{voice.date(days[days.length - 1])}</span></div>
      </div>
      <p aria-live="polite" className="mt-2 text-[16px] font-semibold text-slate-900">{say(shown)}</p>
      <ul className="sr-only">{days.map((d, i) => <li key={d}>{say(i)}</li>)}</ul>
      <p className="mt-0.5 text-[15px] leading-snug text-slate-700">{hint ?? t('Place in the conference in every standings you have read. Tap a team to follow it.')}</p>
    </div>
    </RosterBox>
    </>
  );
}
