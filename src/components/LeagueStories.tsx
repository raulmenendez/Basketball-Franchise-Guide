import { ArrowDown, ArrowUp, ChevronDown } from 'lucide-react';
import { type PointerEvent, type ReactNode, useMemo, useState } from 'react';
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
import { MIN_RANKED, useDateFmt, useSpecialGame, type useMatchup } from './GameDay';
import { TeamCrest } from './TeamCrest';

/** Races shown before unfolding the rest. */
const RACES = 2;
/** Teams named one by one in a note. */
const NAMED = 6;

const CARD = 'mb-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5';
const HEAD = 'font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500';
const TITLE = 'font-condensed text-[20px] font-bold leading-[1.15] text-slate-900 text-balance';
const TEXT = 'text-[14.5px] leading-[1.5] text-slate-800 text-pretty';
const FOLD = '-mb-2 mt-1 flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 border-t border-slate-200 text-[13px] font-semibold text-slate-800';

/** The front page of your league: its main story, yours, some more, the strongest teams, the closest races and how the teams have moved. */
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
  const [open, setOpen] = useState(false);
  const special = useSpecialGame(m);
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
      <div className="@container">
        <Lead story={series.lead} season={season} label={t('The playoffs')} />
        {series.next && <section className={`${CARD} border-2 !border-brand-orange`}><h2 className={HEAD}>{t('What comes next')}</h2><Item story={series.next} season={season} /></section>}
        {series.more.length > 0 && <section className={CARD}><h2 className={HEAD}>{t(series.lead.team === myTeam ? 'The other series' : 'More stories')}</h2>{series.more.map((s) => <Item key={s.title} story={s} season={season} />)}</section>}
        {progression}
        <Note>
          {series.waiting.length > 0 && t('No games noted yet: {list}.', { list: series.waiting.map((x) => x.map(nameOf).join('-')).join(', ') })}
          {t('The stories of the series come from your bracket: keep it up to date by hand or with a photo.')}
        </Note>
      </div>
    );

  const { lead, more, power, races, since, missing } = page;
  // Your next game goes with your story when it is special.
  const next = special && m.focus && m.rival && !m.game?.result ? `${t('On {day} they play a special game against the {them}.', { day: voice.date(m.focus), them: nameOf(m.rival) })} ${special.text}` : '';
  const mine = page.mine && { ...page.mine, text: `${page.mine.text} ${next}`.trim() };
  return (
    <div className="@container">
      {!saved && (
        <section className={CARD}>
          <h2 className={TITLE}>{t('Your league has no stories yet')}</h2>
          <p className={`mt-1 ${TEXT}`}>{t('Read a photo of the standings of your save, and here you will see which teams surprise, which ones sink and who fights for the playoffs.')}</p>
        </section>
      )}
      {lead && <Lead story={lead} season={season} label={t('The story of the week')} />}
      {mine && <section className={`${CARD} border-2 !border-brand-orange`}><h2 className={HEAD}>{t('Your team')}</h2><Item story={mine} season={season} /></section>}
      {more.length > 0 && <section className={CARD}><h2 className={HEAD}>{t('More stories')}</h2>{more.map((s) => <Item key={s.team} story={s} season={season} />)}</section>}
      {power.length > 0 && (
        <section className={CARD}>
          <h2 className={HEAD}>{t('The strongest')}</h2>
          <ol>
            {power.map((r) => (
              <li key={r.id} className="flex items-center gap-2.5 border-t border-slate-200 py-2.5 first:border-t-0">
                <span className="w-5 shrink-0 text-center font-condensed text-[21px] font-bold text-slate-900">{r.place}</span>
                <TeamCrest teamId={r.id} size="sm" season={season} />
                <span className="min-w-0 flex-1 leading-snug">
                  <span className={`block text-[15px] text-slate-900 ${r.id === myTeam ? 'font-extrabold' : 'font-bold'}`}>{nameOf(r.id)}</span>
                  <span className="block text-[13px] text-slate-500">{r.why}</span>
                </span>
                <Move move={r.move} />
              </li>
            ))}
          </ol>
          <button type="button" onClick={onPower} className={FOLD}>{t('See the whole power ranking')}</button>
        </section>
      )}
      {races.length > 0 && (
        <section className={CARD}>
          <h2 className={HEAD}>{t('The races')}</h2>
          {(open ? races : races.slice(0, RACES)).map((r) => <RaceRows key={r.id} race={r} season={season} myTeam={myTeam} nameOf={nameOf} />)}
          {races.length > RACES && (
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={FOLD}>
              {t(open ? 'See only the closest' : 'See the other races')}
              <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          )}
        </section>
      )}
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

function Note({ children }: { children: ReactNode[] }) {
  return <p className="px-1 text-[12.5px] leading-snug text-slate-500">{children.filter(Boolean).join(' ')}</p>;
}

function Lead({ story, season, label }: { story: Story; season: SeasonId; label: string }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const look = getLook(story.team, season);
  const max = Math.max(1, ...(story.versus ?? []));
  return (
    <article className="mb-3 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {/* The shade keeps the white text readable on the lightest team colours. */}
      <header className="p-4 text-[#fff]" style={{ background: `linear-gradient(rgb(0 0 0 / 0.22), rgb(0 0 0 / 0.22)), ${look?.primary}`, borderBottom: `5px solid ${look?.secondary}` }}>
        <div className="flex items-center gap-2.5 text-[13px] font-semibold">
          <span className="grid shrink-0 place-items-center rounded-lg bg-[#fff] p-0.5"><TeamCrest teamId={story.team} size="sm" season={season} /></span>
          {label}
        </div>
        <h2 className="mt-2.5 font-condensed text-[30px] font-bold leading-[1.08] text-balance">{story.title}</h2>
      </header>
      <div className="px-4 py-3.5">
        <p className="text-[16px] leading-[1.5] text-slate-800 text-pretty">{story.text}</p>
        {story.versus && (
          <dl className="mt-3.5 grid gap-1.5">
            {story.versus.map((n, i) => (
              <div key={i} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-2.5">
                <dt className="text-[13px] text-slate-500">{t(i ? 'Real life' : 'Your save')}</dt>
                <span aria-hidden="true" className={`block h-[9px] rounded-r-[3px] ${i ? 'bg-[#64748b]' : 'bg-brand-orange'}`} style={{ width: `${(n / max) * 100}%` }} />
                <dd className="font-condensed text-[17px] font-bold text-slate-900">{t('{n} wins', { n })}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </article>
  );
}

function Item({ story, season }: { story: Story; season: SeasonId }) {
  return (
    <div className="flex gap-3 border-t border-slate-200 py-3 last:pb-0.5 [h2+&]:border-t-0 [h2+&]:pt-1.5">
      <div className="flex shrink-0 flex-col gap-1.5">
        {(story.teams?.length ? story.teams : [story.team]).map((id) => <TeamCrest key={id} teamId={id} size="sm" season={season} />)}
      </div>
      <div className="min-w-0">
        <h3 className={TITLE}>{story.title}</h3>
        {story.text && <p className={`mt-1 ${TEXT}`}>{story.text}</p>}
      </div>
    </div>
  );
}

function Move({ move }: { move: PowerRow['move'] }) {
  const { t } = usePrefs();
  if (move === undefined) return null;
  const n = Math.abs(move);
  const label = move ? t(move > 0 ? 'Up {n} in the power ranking' : 'Down {n} in the power ranking', { n }) : t('Same place in the power ranking');
  const Icon = move > 0 ? ArrowUp : ArrowDown;
  return (
    <span title={label} className={`inline-flex shrink-0 items-center gap-0.5 text-[13px] font-bold ${move > 0 ? 'text-emerald-700 dark:text-emerald-400' : move < 0 ? 'text-red-700 dark:text-red-400' : 'text-slate-500'}`}>
      {move !== 0 && <Icon className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
      <span aria-hidden="true">{n || '='}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function RaceRows({ race, season, myTeam, nameOf }: { race: Race; season: SeasonId; myTeam?: string | null; nameOf: (id: string) => string }) {
  const max = Math.max(0.01, ...race.rows.map((r) => winPct(r.wl)));
  const firstOut = race.rows.findIndex((r) => r.out);
  return (
    <div className="border-t border-slate-200 py-3 [h2+&]:border-t-0 [h2+&]:pt-1.5">
      <h3 className="font-condensed text-[18px] font-bold leading-[1.15] text-slate-900">{race.title}</h3>
      <p className="text-[13px] text-slate-500">{race.text}</p>
      <ul>
        {race.rows.map((r, i) => {
          const mine = r.id === myTeam;
          const dim = r.out && !mine;
          return (
            <li key={r.id} className="mt-1.5">
              {i === firstOut && <span className="mb-1.5 block border-t-2 border-dashed border-slate-400 pt-0.5 text-[12px] text-slate-500">{race.cut}</span>}
              <span className="grid grid-cols-[auto_6.6rem_1fr_3rem] items-center gap-2">
                <TeamCrest teamId={r.id} size="sm" season={season} />
                <span className={`truncate text-[14px] ${mine ? 'font-extrabold text-slate-900' : dim ? 'text-slate-500' : 'text-slate-900'}`}>{nameOf(r.id)}</span>
                <span aria-hidden="true" className={`block h-[9px] rounded-r-[3px] ${mine ? 'bg-brand-orange' : 'bg-[#64748b]'} ${dim ? 'opacity-55' : ''}`} style={{ width: `${(winPct(r.wl) / max) * 100}%` }} />
                <span className={`text-right font-condensed text-[17px] font-bold tabular-nums ${dim ? 'text-slate-500' : 'text-slate-900'}`}>{r.wl.w}-{r.wl.l}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const time = (iso: string) => Date.parse(`${iso}T12:00:00Z`);

/** The place of each team of a conference, standings by standings: one stands out and the rest stay behind in grey. */
function Progression({ tracks: list, season, myTeam, voice }: { tracks: Track[]; season: SeasonId; myTeam?: string | null; voice: Voice }) {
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
    <section className={CARD}>
      <h2 className={HEAD}>{t('The progression')}</h2>
      {list.length > 1 && (
        <div role="group" aria-label={t('Conference')} className="mb-3 mt-1.5 flex gap-1.5">
          {list.map((d) => (
            <button
              key={d.conference}
              type="button"
              aria-pressed={d === track}
              onClick={() => { setConference(d.conference); setPicked(''); setAt(null); }}
              className={`min-h-10 flex-1 cursor-pointer rounded-full border text-[13px] font-semibold ${d === track ? 'border-brand-orange bg-brand-orange text-[#fff]' : 'border-slate-200 text-slate-800'}`}
            >
              {t(d.conference)}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-2.5">
        <ol aria-hidden="true" className="grid text-[12.5px] tabular-nums text-slate-500" style={rows}>{teams.map((r, i) => <li key={r.id} className="grid min-w-3 place-items-center">{i + 1}</li>)}</ol>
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
              <button type="button" aria-pressed={r === on} onClick={() => setPicked(r.id)} className={`flex cursor-pointer items-center gap-2 text-left text-[13px] ${r === on ? 'font-extrabold text-slate-900' : 'text-slate-500'}`}>
                <TeamCrest teamId={r.id} size="sm" season={season} />
                <span>{voice.nameOf(r.id)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="col-start-2 mt-1 flex justify-between text-[12px] text-slate-500"><span>{voice.date(days[0])}</span><span>{voice.date(days[days.length - 1])}</span></div>
      </div>
      <p aria-live="polite" className="mt-2 text-[14px] font-semibold text-slate-900">{say(shown)}</p>
      <ul className="sr-only">{days.map((d, i) => <li key={d}>{say(i)}</li>)}</ul>
      <p className="mt-0.5 text-[12.5px] leading-snug text-slate-500">{t('Place in the conference in every standings you have read. Tap a team to follow it.')}</p>
    </section>
  );
}
