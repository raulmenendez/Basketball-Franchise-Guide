import { ArrowLeftRight, ArrowRight, ChevronRight, Clock, History, Pencil, Trophy, UserMinus } from 'lucide-react';
import { ReactNode, useMemo, useState } from 'react';
import { ERA, HISTORICAL_RETIREMENTS, HISTORICAL_TRADES, PLAYER_MAP, SEASONS, TEAM_MAP } from '../data/era';
import { isSeasonReady } from '../data/eras';
import { isMoveShown } from '../data/keyMoves';
import { useSeasonView, youngOn } from '../hooks/useSeasonView';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { useAdvisorData } from '../utils/advisor';
import { agendaDateOf } from '../utils/agenda';
import { verdictOf } from '../utils/board';
import { useRealSchedule } from '../utils/gameDay';
import { goalOf, setGoal, useGoals } from '../utils/goals';
import { useRealBrackets } from '../utils/playoffs';
import { lastPlayedDay, realTable } from '../utils/realLeague';
import { useRealRosters } from '../utils/realRosters';
import { computeLeagueRosters, teamAlignment } from '../utils/rosterEngine';
import {
  inPlayoffs,
  movesOf,
  myOutcome,
  nextSeasonOf,
  realOutcome,
  reopenSeason,
  Result,
  RESULTS,
  rostersOf,
  saveSeason,
  SeasonMoves,
  SeasonOutcome,
  SeasonRecord,
  useHistory,
  useSaveChanges,
} from '../utils/seasonHistory';
import { Sheet } from './Playoffs';
import { VerdictCard } from './Board';
import { FranchiseTotals } from './FranchiseTotals';
import { useMatchup } from './GameDay';
import { useTableTeam } from './RealLeague';
import { actStyle, type DuelSide, RosterBox, RosterDuel, RosterHead, RosterHero, RosterPlayer } from './RosterArt';

/* ------------------------------------------------------------------ */
/* Words for how a season ended                                         */
/* ------------------------------------------------------------------ */

export function useOutcomeText() {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const name = (id: string | undefined, season: SeasonId, real?: boolean) => (id ? (getLook(id, season, real)?.name ?? id) : '');
  const east = (team: string, season: SeasonId) => TEAM_MAP[team] && teamAlignment(TEAM_MAP[team], season).conference === 'East';
  const result = (r: Result, team: string, season: SeasonId) => {
    const e = east(team, season);
    return t(
      {
        champion: 'NBA champions',
        final: 'NBA Finals',
        conf: e ? 'East final' : 'West final',
        semis: e ? 'East semifinal' : 'West semifinal',
        first: 'First round',
        playin: 'Play-in',
        out: 'Missed the playoffs',
      }[r],
    );
  };
  const place = (n: number, team: string, season: SeasonId) => t(east(team, season) ? '#{n} in the East' : '#{n} in the West', { n });
  /** "Lost 4-2 to the Knicks. Champion: Blazers" */
  const detail = (o: SeasonOutcome, team: string, season: SeasonId, real?: boolean) => {
    const out: string[] = [];
    if (o.rival && o.score) {
      const rival = name(o.rival, season, real);
      const [a, b] = o.score;
      out.push(
        a > b
          ? t('{score} over the {team}', { score: `${a}-${b}`, team: rival })
          : t(real ? 'They lost {score} to the {team}' : 'You lost {score} to the {team}', { score: `${b}-${a}`, team: rival }),
      );
    }
    if (o.champion && o.champion !== team) out.push(t('Champion: {team}', { team: name(o.champion, season, real) }));
    return out.join('. ');
  };
  return { name, result, place, detail };
}

/** What you did that differs from real life, in short lines. */
function useMoveLines() {
  const { t } = usePrefs();
  return (m: SeasonMoves, max = Infinity) => {
    const kept = m.kept.length > 3 ? [t('{n} players who really retired stayed', { n: m.kept.length })] : m.kept.map((name) => t('{name} did not retire', { name }));
    return [
      ...kept,
      ...(m.trades.length ? [m.trades.length === 1 ? t('You made 1 trade of your own') : t('You made {n} trades of your own', { n: m.trades.length })] : []),
      ...(m.signings ? [m.signings === 1 ? t('You made 1 signing of your own') : t('You made {n} signings of your own', { n: m.signings })] : []),
      ...(m.skipped ? [m.skipped === 1 ? t('You skipped 1 real trade') : t('You skipped {n} real trades', { n: m.skipped })] : []),
    ].slice(0, max);
  };
}

const Dots = ({ lines }: { lines: string[] }) => (
  <ul className="text-[13px] leading-relaxed text-slate-700">
    {lines.map((l) => (
      <li key={l} className="flex gap-2">
        <span className="mt-[8px] h-[5px] w-[5px] shrink-0 rounded-full bg-brand-orange" aria-hidden="true" />
        {l}
      </li>
    ))}
  </ul>
);

/** The seasons of the era: yours next to the real one, how you left each and what is still to play. */
export function useSeasonRows(state: LeagueLedgerState) {
  const { teamId } = useMyTeam();
  const history = useHistory(ERA.id);
  const realData = useRealRosters(ERA.id);
  const realBracket = useRealBrackets();
  // The season being played: its results up to today, as in Standings.
  const schedule = useRealSchedule(ERA.id, ERA.startSeason);
  const changes = useSaveChanges();
  const { showAllMoves } = usePrefs();
  return useMemo(() => {
    const activeIdx = SEASONS.findIndex((s) => s.id === state.activeSeason);
    const today = ERA.id === 'modern' && schedule ? lastPlayedDay(schedule) : null;
    const live = today ? Object.fromEntries(realTable(schedule!, today).map((x) => [x.id, { w: x.wl.w, l: x.wl.l }])) : null;
    const realTeams = (id: SeasonId) => (live && id === ERA.startSeason ? live : realData?.seasons[id]);
    const lastClosed = SEASONS.reduce((n, s, i) => (history[s.id] ? i : n), -1);
    return SEASONS.map((s, i) => {
      const closed = history[s.id] as SeasonRecord | undefined;
      const team = closed?.team ?? teamId;
      const played = i <= Math.max(activeIdx, lastClosed);
      return {
        season: s.id,
        active: i === activeIdx,
        played,
        closed,
        team,
        mine: closed ?? (played && team ? myOutcome(s.id, team) : null),
        moves: closed?.moves ?? (played ? movesOf(state, s.id, showAllMoves) : null),
        real: realOutcome(s.id, team, realTeams(s.id), realBracket(s.id)),
      };
    });
    // «changes» draws it again when the standings, the bracket or the games change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, teamId, history, realData, realBracket, schedule, changes, showAllMoves]);
}

export type SeasonRow = ReturnType<typeof useSeasonRows>[number];

/* ------------------------------------------------------------------ */
/* The list                                                             */
/* ------------------------------------------------------------------ */

interface SeasonsViewProps {
  state: LeagueLedgerState;
  onOpenSeason: (season: SeasonId) => void;
  /** Goes on to the next season of your save after closing one. */
  onAdvance: (closed: SeasonId, next: SeasonId | null) => void;
}

export function SeasonsView({ state, onOpenSeason, onAdvance }: SeasonsViewProps) {
  const { t, seasonShort } = usePrefs();
  const { teamId, openPicker } = useMyTeam();
  const rows = useSeasonRows(state);
  const text = useOutcomeText();
  const tableTeam = useTableTeam(state.activeSeason);
  const [open, setOpen] = useState<SeasonId | null>(null);
  const [closing, setClosing] = useState<SeasonId | null>(null);
  const shown = rows.find((r) => r.season === open);
  const toClose = rows.find((r) => r.season === closing);
  const active = rows.find((r) => r.active);
  const others = rows.filter((r) => r.played && !r.active).reverse();
  const later = rows.filter((r) => !r.played);

  return (
    <div>
      <header className="mb-4">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <History className="h-3.5 w-3.5" />
          {t(ERA.name)}
          {ERA.range && (
            <>
              {' '}
              · <span className="tabular-nums">{ERA.range}</span>
            </>
          )}
        </div>
        <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{t('The story of your save')}</h1>
        <p className="mt-1 text-sm leading-snug text-slate-600">{t('What happened in your league and in real life, season by season.')}</p>
      </header>

      {!teamId && (
        <div className="mb-3">
          <RosterBox>
            <div className="rt-body">
              <p className="rt-text">{t('Pick the team you play with to see its seasons next to the real ones and to close them.')}</p>
              <div className="rt-sign mt-2.5">
                <button type="button" onClick={openPicker}>
                  {t('Choose your team')}
                </button>
              </div>
            </div>
          </RosterBox>
        </div>
      )}

      <div className="space-y-3">
        {active && <SeasonCard row={active} day={agendaDateOf(state, active.season)} onOpen={() => setOpen(active.season)} onClose={() => setClosing(active.season)} />}

        {others.length > 0 && (
          <>
            <RosterHead title={t('Season by season')} />
            <RosterBox>
              <ul>
                {others.map((r) => (
                  <PastRow key={r.season} row={r} onOpen={() => setOpen(r.season)} onClose={() => setClosing(r.season)} />
                ))}
              </ul>
            </RosterBox>
          </>
        )}

        <FranchiseTotals season={state.activeSeason} rows={rows} />

        {later.length > 0 && (
          <>
            <RosterHead title={t('Still to play')} note={ERA.id === 'modern' ? undefined : t('Only the real NBA')} />
            <RosterBox>
              <ul>
                {later.map((r) => {
                  const { real, season, team } = r;
                  const played = real && team && real.w !== undefined;
                  const id = played ? team : real?.champion;
                  return (
                    <RosterPlayer
                      key={season}
                      wide
                      team={id ? tableTeam(id) : undefined}
                      num={seasonShort(season)}
                      name={played ? `${real.w}-${real.l}${real.result ? ` · ${text.result(real.result, team, season)}` : ''}` : real?.champion ? text.name(real.champion, season, true) : t('See details')}
                      sub={played ? text.name(team, season, true) : real?.champion && t('Champion')}
                      onClick={() => setOpen(season)}
                    >
                      <ChevronRight size={17} aria-hidden="true" />
                    </RosterPlayer>
                  );
                })}
              </ul>
            </RosterBox>
          </>
        )}
      </div>

      {shown && (
        <SeasonFile
          state={state}
          row={shown}
          onClose={() => setOpen(null)}
          onGo={() => {
            setOpen(null);
            onOpenSeason(shown.season);
          }}
          onEdit={() => {
            setOpen(null);
            setClosing(shown.season);
          }}
        />
      )}
      {toClose?.team && (
        <CloseSeason
          state={state}
          row={toClose}
          team={toClose.team}
          onClose={() => setClosing(null)}
          onSaved={(advance) => {
            setClosing(null);
            onAdvance(toClose.season, advance ? nextSeasonOf(toClose.season) : null);
          }}
        />
      )}
    </div>
  );
}

const PRIMARY = 'inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-brand-orange px-4 text-[14.5px] font-bold text-[#fff] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange';

const recordOf = (o: SeasonOutcome | null) => (o?.w !== undefined && o.l !== undefined ? `${o.w}-${o.l}` : null);

/** The season you are playing, in large: yours on one side and the real one on the other. */
function SeasonCard({ row, day, onOpen, onClose }: { row: SeasonRow; day?: string; onOpen: () => void; onClose: () => void }) {
  const { t, seasonShort, formatDate } = usePrefs();
  const lines = useMoveLines();
  const text = useOutcomeText();
  const { season, closed, team: id, mine, moves, real } = row;
  const team = useTableTeam(season);
  const did = moves ? lines(moves, 3) : [];
  // Past the first one, the seasons of the current era are only yours.
  const alone = ERA.id === 'modern' && season !== ERA.startSeason;
  const side = (o: SeasonOutcome | null, isReal: boolean): DuelSide => {
    const over = t(isReal ? 'Real NBA' : 'Your save');
    const state = isReal ? (ERA.id === 'modern' ? t('In progress') : t('No data')) : closed ? '' : t('In progress');
    const color = isReal ? REAL : undefined;
    const record = recordOf(o);
    if (id && record)
      return { team: team(id), color, over, name: record, big: true, sub: [o!.place ? text.place(o!.place, id, season) : '', o!.result ? text.result(o!.result, id, season) : o!.place ? '' : state].filter(Boolean) };
    if (o?.champion) return { team: team(o.champion), color, over, name: text.name(o.champion, season, isReal), sub: [t('Champion')] };
    return { team: id ? team(id) : undefined, color, over, name: state };
  };
  const [a, b] = [side(mine, false), side(real, true)];
  const details = ([[mine, false], [real, true]] as const).flatMap(([o, isReal]) => {
    const line = o && id ? text.detail(o, id, season, isReal) : '';
    return line ? [{ label: t(isReal ? 'Real NBA' : 'Your save'), line }] : [];
  });
  const count = moves && moves.total > 0 && t('{a} of {b} real moves', { a: moves.done, b: moves.total });
  const body = (
    <>
      {count && <p className="rt-cap">{count}</p>}
      {details.map((x) => (
        <p key={x.label} className="text-[13px] leading-snug">
          <b>{x.label}:</b> {x.line}
        </p>
      ))}
      {did.length > 0 && (
        <>
          <h3 className="rt-cap">{t('What you did')}</h3>
          <Dots lines={did} />
        </>
      )}
      <div className={`rt-sign ${details.length || did.length ? 'mt-2.5' : 'mt-0.5'}`} style={actStyle(id ? team(id).color : undefined)}>
        {!closed && id && (
          <button type="button" onClick={onClose}>
            {t('Close season')}
          </button>
        )}
        <button type="button" className="second" onClick={onOpen}>
          {t('See details')}
        </button>
      </div>
    </>
  );
  if (alone && id)
    return (
      <RosterHero team={team(id)} kicker={`${t('Your save')} · ${seasonShort(season)}`} name={a.name} longest={8} line={a.sub?.join(' · ')}>
        {body}
      </RosterHero>
    );
  return (
    <RosterBox>
      <div className="rt-top">
        <h2>{seasonShort(season)}</h2>
        <span>{!closed && day && formatDate(day)}</span>
        <i className="rt-flag">{t(closed ? 'Closed' : 'Now')}</i>
      </div>
      <RosterDuel a={a} b={b} />
      <div className="rt-body">{body}</div>
    </RosterBox>
  );
}

/** Half of the real NBA, so it does not look like your save. */
const REAL = '#3f4654';

/** A season you already played: how yours ended, with the real one under it. */
function PastRow({ row, onOpen, onClose }: { row: SeasonRow; onOpen: () => void; onClose: () => void }) {
  const { t, seasonShort } = usePrefs();
  const text = useOutcomeText();
  const { season, closed, team: id, mine, real } = row;
  const team = useTableTeam(season);
  const tell = (o: SeasonOutcome | null) => (id && o ? [recordOf(o), o.result && text.result(o.result, id, season)].filter(Boolean).join(' · ') : '');
  const realLine = tell(real) || (real?.champion && t('Champion: {team}', { team: text.name(real.champion, season, true) }));
  const colors = id ?? real?.champion;
  const other = closed?.champion && real?.champion && closed.champion !== real.champion;
  return (
    <RosterPlayer
      wide
      team={colors ? team(colors) : undefined}
      num={seasonShort(season)}
      name={tell(mine) || t('Not closed yet')}
      sub={
        <>
          {realLine && `${t('Real NBA')}: ${realLine}`}
          {other && <span className="rt-warn block font-semibold">{t('Another champion')}: {text.name(closed.champion, season)}</span>}
          {!closed && tell(mine) && <span className="rt-warn block font-semibold">{t('Not closed yet')}</span>}
        </>
      }
      onClick={onOpen}
    >
      {mine?.result === 'champion' && <Trophy size={18} className="!text-amber-600" aria-hidden="true" />}
      {!closed && id && (
        <button type="button" onClick={onClose} className="min-h-11 px-1 text-[13px] font-bold underline underline-offset-2">
          {t('Close it')}
        </button>
      )}
      <ChevronRight size={17} aria-hidden="true" />
    </RosterPlayer>
  );
}

/* ------------------------------------------------------------------ */
/* One season in full                                                   */
/* ------------------------------------------------------------------ */

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-slate-200 py-3">
    <h3 className="mb-1 text-xs font-semibold text-slate-500">{title}</h3>
    {children}
  </section>
);

function SeasonFile({ state, row, onClose, onGo, onEdit }: { state: LeagueLedgerState; row: SeasonRow; onClose: () => void; onGo: () => void; onEdit: () => void }) {
  const { t, seasonShort, eraNote, tradeTitle, showAllMoves } = usePrefs();
  const text = useOutcomeText();
  const lines = useMoveLines();
  const { season, active, played, closed, team, mine, moves, real } = row;
  const [roster, setRoster] = useState(team ?? '');
  const onlyMine = ERA.id === 'modern' && season !== ERA.startSeason;

  const cell = (o: SeasonOutcome | null, f: (o: SeasonOutcome) => string | undefined | null | false | 0) => (o && f(o)) || '—';
  const rows: [string, (o: SeasonOutcome, isReal: boolean) => string | undefined | null | false | 0][] = [
    [t('Record'), (o) => o.w !== undefined && `${o.w}-${o.l}`],
    [t('Place'), (o) => o.place && team && text.place(o.place, team, season)],
    [t('Playoffs'), (o) => o.result && team && text.result(o.result, team, season)],
    [t('Champion'), (o, r) => text.name(o.champion, season, r)],
    ['MVP', (o) => o.mvp?.name],
    [t('Finals MVP'), (o) => o.fmvp?.name],
  ];
  const did = moves ? [...lines({ ...moves, trades: [] }), ...moves.trades.map((x) => tradeTitle(x))] : [];
  const stars = HISTORICAL_TRADES.filter((tr) => tr.season === season && tr.significance === 'Blockbuster' && isMoveShown(tr.id, showAllMoves));
  const retired = HISTORICAL_RETIREMENTS.filter((r) => r.season === season && r.tier !== 'Veteran' && isMoveShown(r.id, showAllMoves));
  const teams = Object.keys(closed?.rosters ?? {}).sort((a, b) => text.name(a, season).localeCompare(text.name(b, season)));

  return (
    <Sheet
      title={team ? `${seasonShort(season)} · ${text.name(team, season)}` : seasonShort(season)}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          {closed && (
            <button type="button" onClick={onEdit} className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3.5 text-sm font-bold text-slate-900">
              <Pencil className="h-4 w-4" aria-hidden="true" />
              {t('Correct')}
            </button>
          )}
          <button type="button" onClick={onGo} className={`${PRIMARY} flex-1`}>
            {t(active ? 'See trades' : 'Go to this season')}
            <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      }
    >
      <table className="mb-1 w-full border-collapse text-[13.5px]">
        <thead>
          <tr className="text-left text-xs text-slate-500">
            <th className="w-[26%] py-2 font-semibold" />
            {played && <th className="px-2 py-2 font-semibold">{t('Your save')}</th>}
            {!onlyMine && <th className="px-2 py-2 font-semibold">{t('Real NBA')}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, f]) => {
            const a = cell(mine, (o) => f(o, false));
            const b = cell(real, (o) => f(o, true));
            return (
              <tr key={label} className="border-t border-slate-200 align-top">
                <th className="py-2 pr-2 text-left text-[12.5px] font-normal text-slate-500">{label}</th>
                {played && <td className={`px-2 py-2 leading-snug ${a !== b && a !== '—' ? 'font-bold' : ''}`}>{a}</td>}
                {!onlyMine && <td className="px-2 py-2 leading-snug">{b}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
      {closed && <SeasonVerdict state={state} closed={closed} season={season} />}
      {closed?.note && (
        <Block title={t('Your note')}>
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-800">{closed.note}</p>
        </Block>
      )}
      {did.length > 0 && (
        <Block title={t('What you did')}>
          <Dots lines={did} />
        </Block>
      )}
      {closed && closed.five.length > 0 && (
        <Block title={t('Your starting five at the end')}>
          <p className="text-[13px] leading-relaxed text-slate-800">{closed.five.join(', ')}</p>
        </Block>
      )}
      {closed && teams.length > 0 && (
        <Block title={t('Rosters at the end')}>
          <select value={roster} onChange={(e) => setRoster(e.target.value)} aria-label={t('Team')} className={`${FIELD} w-full`}>
            {teams.map((id) => (
              <option key={id} value={id}>
                {text.name(id, season)}
              </option>
            ))}
          </select>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-800">{closed.rosters[roster]?.join(', ')}</p>
        </Block>
      )}
      <Block title={t(onlyMine ? 'About this season' : 'What really happened')}>
        <p className="text-[13px] leading-relaxed text-slate-700">{eraNote(season)}</p>
        {!isSeasonReady(ERA, season) && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            {t('Season data in preparation')}
          </p>
        )}
        {(stars.length > 0 || retired.length > 0) && (
          <ul className="mt-2 flex flex-wrap gap-1">
            {stars.map((b) => (
              <li key={b.id} className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11.5px] text-slate-700">
                <ArrowLeftRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                {tradeTitle(b.title)}
              </li>
            ))}
            {retired.map((r) => (
              <li key={r.id} className="inline-flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-[11.5px] text-red-800">
                <UserMinus className="h-3 w-3 shrink-0" aria-hidden="true" />
                {PLAYER_MAP[r.playerId]?.name ?? r.playerId}
              </li>
            ))}
          </ul>
        )}
      </Block>
    </Sheet>
  );
}

/** What the board said of a season you closed with a goal. */
function SeasonVerdict({ state, season, closed }: { state: LeagueLedgerState; season: SeasonId; closed: SeasonRecord }) {
  const goal = useGoals(ERA.id)[season];
  const { teamId } = useMyTeam();
  // Your games and your standings are the ones of the team you play with now.
  return goal && teamId === closed.team ? <Verdict state={state} season={season} closed={closed} /> : null;
}
function Verdict({ state, season, closed }: { state: LeagueLedgerState; season: SeasonId; closed: SeasonRecord }) {
  const then = useMemo(() => ({ ...state, activeSeason: season }), [state, season]);
  const view = useSeasonView(useMatchup(then), then);
  const verdict = view?.goal && verdictOf(view, view.goal, closed);
  return verdict ? <div className="mt-3"><VerdictCard season={season} team={closed.team} verdict={verdict} /></div> : null;
}

/* ------------------------------------------------------------------ */
/* Close season                                                         */
/* ------------------------------------------------------------------ */

const FIELD = 'min-h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-base text-slate-900 sm:text-sm focus:outline-2 focus:outline-brand-orange';

const Line = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <div className="flex items-center gap-3 border-t border-slate-200 py-2.5">
    <div className="min-w-0 flex-1 text-sm text-slate-900">
      {label}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </div>
    {children}
  </div>
);

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function CloseSeason({ state, row, team, onClose, onSaved }: { state: LeagueLedgerState; row: SeasonRow; team: string; onClose: () => void; onSaved: (advance: boolean) => void }) {
  const { t, seasonShort, showAllMoves } = usePrefs();
  const text = useOutcomeText();
  const { season, closed, active } = row;
  // What the app knows on its own; a season already closed opens as you left it.
  const auto = useMemo(() => myOutcome(season, team), [season, team]);
  const from = closed ?? auto;
  const roster = useMemo(() => rostersOf(state, season, team), [state, season, team]);
  const moves = useMemo(() => movesOf(state, season, showAllMoves), [state, season, showAllMoves]);
  const { data: ages } = useAdvisorData(ERA.id);
  const [w, setW] = useState(from.w === undefined ? '' : String(from.w));
  const [l, setL] = useState(from.l === undefined ? '' : String(from.l));
  const [place, setPlace] = useState(from.place ? String(from.place) : '');
  const [result, setResult] = useState<Result | ''>(from.result ?? '');
  const [champion, setChampion] = useState(from.champion ?? '');
  const [mvp, setMvp] = useState(from.mvp?.name ?? '');
  const [fmvp, setFmvp] = useState(from.fmvp?.name ?? '');
  // Whether each award is yours; until you say so, the rosters do.
  const [own, setOwn] = useState<{ mvp?: boolean; fmvp?: boolean }>(closed ? { mvp: closed.mvp && closed.mvp.team === team, fmvp: closed.fmvp && closed.fmvp.team === team } : {});
  const [note, setNote] = useState(closed?.note ?? '');
  const [failed, setFailed] = useState(false);

  const teams = Object.keys(roster.rosters);
  const names = useMemo(() => [...new Set(Object.values(roster.rosters).flat())].sort((a, b) => a.localeCompare(b)), [roster]);
  const teamOf = (name: string) => teams.find((id) => roster.rosters[id].some((n) => plain(n) === plain(name)));
  const awardTeam = (name: string, mine: boolean | undefined) => {
    const found = teamOf(name);
    return mine === undefined ? found : mine ? team : found === team ? undefined : found;
  };
  const isOwn = (name: string, mine: boolean | undefined) => mine ?? teamOf(name) === team;

  const next = active && !closed ? nextSeasonOf(season) : null;
  const valid = w !== '' && l !== '' && Number(w) + Number(l) > 0 && Number(w) + Number(l) <= 82;

  const save = () => {
    // Written as in the rosters, so the same player always counts as one.
    const award = (name: string, mine: boolean | undefined) =>
      name.trim() ? { name: names.find((n) => plain(n) === plain(name)) ?? name.trim(), team: awardTeam(name, mine) } : undefined;
    const kept = from.result === result ? from : auto.result === result ? auto : {};
    const record: SeasonRecord = {
      team,
      w: Number(w),
      l: Number(l),
      place: Number(place) || undefined,
      result: result || undefined,
      // The last series and the playoff W-L only hold if the result is the one they came with.
      rival: kept.rival,
      score: kept.score,
      po: kept.po,
      champion: champion || undefined,
      mvp: award(mvp, own.mvp),
      fmvp: award(fmvp, own.fmvp),
      note: note.trim() || undefined,
      // Correcting a season keeps the picture taken when it was closed.
      moves: closed?.moves ?? moves,
      five: closed?.five ?? roster.five,
      rosters: closed?.rosters ?? roster.rosters,
      closedAt: closed?.closedAt ?? new Date().toISOString(),
    };
    if (!saveSeason(ERA.id, season, record)) return setFailed(true);
    // The verdict counts the young players you ended with, as the rest of the picture.
    const goal = goalOf(ERA.id, season);
    const young = !closed && goal && youngOn(computeLeagueRosters({ ...state, activeSeason: season })[team], ages, season);
    if (goal && young !== undefined && young !== false) setGoal(ERA.id, season, { ...goal, young });
    return onSaved(Boolean(next));
  };

  const digits = (set: (v: string) => void) => (e: { target: { value: string } }) => set(e.target.value.replace(/\D/g, '').slice(0, 2));
  const prize = (key: 'mvp' | 'fmvp', label: string, value: string, set: (v: string) => void) => (
    <div className="border-t border-slate-200 py-2.5">
      <label className="flex items-center gap-3 text-sm text-slate-900">
        <span className="min-w-0 flex-1">
          {label}
          <span className="block text-xs text-slate-500">{t('Optional')}</span>
        </span>
        <input
          value={value}
          onChange={(e) => {
            set(e.target.value);
            setOwn((o) => ({ ...o, [key]: undefined }));
          }}
          list="season-players"
          placeholder={t('Player')}
          autoComplete="off"
          className={`${FIELD} w-[56%]`}
        />
      </label>
      {value.trim() && (
        <label className="mt-2 flex min-h-8 cursor-pointer items-center justify-end gap-2 text-[13px] text-slate-700">
          <input type="checkbox" checked={isOwn(value, own[key])} onChange={(e) => setOwn((o) => ({ ...o, [key]: e.target.checked }))} className="h-4 w-4 accent-[var(--color-brand-orange)]" />
          {t('Plays for the {team}', { team: text.name(team, season) })}
        </label>
      )}
    </div>
  );

  return (
    <Sheet
      title={t(closed ? 'Correct {season}' : 'Close {season}', { season: seasonShort(season) })}
      onClose={onClose}
      footer={
        <>
          {failed && <p className="mb-2 text-[13px] text-red-800">{t('There is no room left on this device, so the season was not saved.')}</p>}
          <button type="button" onClick={save} disabled={!valid} className={`${PRIMARY} disabled:cursor-not-allowed disabled:opacity-45`}>
            {next ? t('Save and start {season}', { season: seasonShort(next) }) : t('Save')}
          </button>
        </>
      }
    >
      <p className="pb-3 text-[13px] leading-snug text-slate-600">{t('The app fills in what it already knows. Correct what does not match.')}</p>
      <Line label={t('Record')} hint={t(auto.w === undefined ? 'Wins and losses' : 'From your standings and games')}>
        <div className="flex items-center gap-1.5">
          <input inputMode="numeric" value={w} onChange={digits(setW)} aria-label={t('Wins')} className={`${FIELD} w-14 text-center`} />
          <span className="text-slate-400">-</span>
          <input inputMode="numeric" value={l} onChange={digits(setL)} aria-label={t('Losses')} className={`${FIELD} w-14 text-center`} />
        </div>
      </Line>
      <Line label={t('Place in the conference')} hint={auto.place ? t('From your standings and games') : t('Optional')}>
        <input inputMode="numeric" value={place} onChange={(e) => setPlace(e.target.value.replace(/\D/g, '').replace(/^(1[6-9]|[2-9]\d).*$/, '15').slice(0, 2))} aria-label={t('Place in the conference')} className={`${FIELD} w-14 text-center`} />
      </Line>
      <Line label={t('Playoffs')} hint={auto.result ? t('From your bracket') : undefined}>
        <select
          value={result}
          onChange={(e) => {
            const r = e.target.value as Result | '';
            setResult(r);
            if (r === 'champion') setChampion(team);
            else if (champion === team) setChampion('');
          }}
          aria-label={t('Playoffs')}
          className={`${FIELD} w-[56%]`}
        >
          <option value="">{t('Choose')}</option>
          {RESULTS.map((r) => (
            <option key={r} value={r}>
              {text.result(r, team, season)}
            </option>
          ))}
        </select>
      </Line>
      <Line label={t('Champion')} hint={auto.champion ? t('From your bracket') : undefined}>
        <select value={champion} disabled={result === 'champion'} onChange={(e) => setChampion(e.target.value)} aria-label={t('Champion')} className={`${FIELD} w-[56%] disabled:opacity-60`}>
          <option value="">{t('Choose')}</option>
          {[...teams]
            .filter((id) => id !== team || result === 'champion' || !result)
            .sort((a, b) => text.name(a, season).localeCompare(text.name(b, season)))
            .map((id) => (
              <option key={id} value={id}>
                {text.name(id, season)}
              </option>
            ))}
        </select>
      </Line>
      {prize('mvp', 'MVP', mvp, setMvp)}
      {(!result || inPlayoffs(result) || champion) && prize('fmvp', t('Finals MVP'), fmvp, setFmvp)}
      <datalist id="season-players">
        {names.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      {!closed && (
        <Line label={t('Moves and rosters')} hint={t('Every team, as it is now')}>
          <span className="text-sm font-bold text-slate-900">{t('Saved')}</span>
        </Line>
      )}
      <label className="block border-t border-slate-200 pt-2.5 text-sm text-slate-900">
        {t('Note (optional)')}
        <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 500))} rows={2} placeholder={t('Whatever you want to remember from this season')} className={`${FIELD} mt-1.5 w-full py-2 leading-snug`} />
      </label>
      {closed && (
        <button
          type="button"
          onClick={() => {
            reopenSeason(ERA.id, season);
            onClose();
          }}
          className="mt-2 min-h-10 cursor-pointer text-[13px] font-semibold text-red-800"
        >
          {t('Open it again (erases what was saved)')}
        </button>
      )}
    </Sheet>
  );
}
