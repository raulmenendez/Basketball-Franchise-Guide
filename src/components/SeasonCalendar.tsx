import { Check, ChevronLeft, ChevronRight, ClipboardPaste, MapPin, Pencil, Plus, Share2, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ERA, TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useBigLogo, useTeamLook } from '../teamLook';
import { LeagueLedgerState } from '../types/nba';
import {
  addDays,
  agendaDateOf,
  agendaItems,
  dueCount,
  isDecided,
  isoOf,
  Milestone,
  seasonMilestones,
  seasonWindow,
} from '../utils/agenda';
import { gameDayAvailable, ownCalendar, record, scheduleText } from '../utils/gameDay';
import { CalendarPhotoButton } from './CalendarPhoto';
import { GameEditor, MiniCrest, ScoreSheet, RecordEditor, ScheduleImport, useDateFmt, useGameLabel, useMatchup } from './GameDay';
import { MonthCover, MonthGrid, MonthMatch, MonthTabs, type MonthDay, type MonthTeam } from './SeasonMonth';

const MILESTONE_CHIP: Record<Milestone['key'], string> = {
  draft: 'Draft night',
  freeAgency: 'Free agency opens',
  season: 'Regular season',
  deadline: 'Trade deadline',
  playoffs: 'Playoffs',
  finals: 'Finals',
};

/** The same, short enough to go under its month. */
const MONTH_NOTE: Record<Milestone['key'], string> = {
  draft: 'Draft',
  freeAgency: 'Free agents',
  season: 'Opener',
  deadline: 'Deadline',
  playoffs: 'Playoffs',
  finals: 'Finals',
};

/**
 * The season calendar: the only one in the app. Each day shows your game (rival, @ when away,
 * W/L) and a dot when real moves happen. From here you set the day your save is on, note games
 * and results, paste a schedule and type your W-L. Opened from the Agenda and from Game Day.
 * With imported logos the days wear the rival's colours (SeasonMonth.tsx).
 */
export function SeasonCalendarSheet({
  state,
  start,
  onShow,
  onSetDay,
  onClose,
}: {
  state: LeagueLedgerState;
  /** Day it opens on, instead of the one of your save. */
  start?: string;
  /** Shows a day in the Agenda without moving your save. */
  onShow?: (day: string) => void;
  onSetDay: (day: string | null) => void;
  onClose: () => void;
}) {
  const { t, showAllMoves, seasonLabel } = usePrefs();
  const { getLook } = useTeamLook();
  const fmt = useDateFmt();
  const gameLabel = useGameLabel();
  const season = state.activeSeason;
  const items = useMemo(() => agendaItems(state, season, showAllMoves), [state, season, showAllMoves]);
  const win = useMemo(() => seasonWindow(season, items), [season, items]);
  const milestones = useMemo(() => seasonMilestones(season), [season]);
  const savedDay = agendaDateOf(state, season);
  const m = useMatchup(state, null, (d) => onSetDay(d));
  const games = gameDayAvailable(ERA.id, season) && Boolean(m.myTeam);

  // Where you are to note your own games, it opens on the first weeks of the season.
  const opening = ownCalendar(ERA.id, season) ? milestones.find((x) => x.key === 'season')?.date : undefined;
  const initial = start ?? savedDay ?? opening ?? items.find((i) => !isDecided(i.status))?.date.slice(0, 10) ?? win.start;
  const [sel, setSel] = useState(initial);
  const [month, setMonth] = useState(initial.slice(0, 7)); // YYYY-MM
  const [editDay, setEditDay] = useState<string | null>(null);
  const [scoreDay, setScoreDay] = useState<string | null>(null);
  const [tool, setTool] = useState<'record' | 'paste' | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !editDay && !scoreDay && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, editDay, scoreDay]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const pendingByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const i of items) if (!isDecided(i.status)) map.set(i.date.slice(0, 10), (map.get(i.date.slice(0, 10)) ?? 0) + 1);
    return map;
  }, [items]);
  const deadline = milestones.find((x) => x.key === 'deadline');

  const [y, mo] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1, 12));
  const daysInMonth = new Date(Date.UTC(y, mo, 0, 12)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const shift = (n: number) => setMonth(isoOf(new Date(Date.UTC(y, mo - 1 + n, 1, 12))).slice(0, 7));
  const canPrev = month > win.start.slice(0, 7);
  const canNext = month < win.end.slice(0, 7);
  const weekdays = [1, 2, 3, 4, 5, 6, 7].map((d) => fmt(`2024-01-0${d}`, { weekday: 'narrow' }).toUpperCase());
  const due = dueCount(items, sel);

  const choose = (d: string) => {
    setSel(d);
    setMonth(d.slice(0, 7));
  };

  // Your next playoff games are on their proposed days, with or without a known rival.
  const upcoming = games ? (m.playoffs.run?.upcoming ?? []) : [];
  const comingOn = (d: string) => upcoming.find((g) => g.day === d);
  const selComing = comingOn(sel);
  const selGame = games ? m.calendar[sel] : undefined;
  const selInSeason = sel >= m.from && sel <= m.to;
  const selMoves = pendingByDay.get(sel) ?? 0;

  /* With logos: the month in the rivals' colours */
  const myLook = m.myTeam ? getLook(m.myTeam, season) : undefined;
  const myLogo = useBigLogo(myLook).src;
  const poster = Boolean(myLook) && TEAMS.some((x) => getLook(x.id, season)?.logo);
  const teamLook = (id: string): MonthTeam => {
    const look = getLook(id, season);
    return { abbr: look?.abbr ?? id, logo: look?.logo, color: look?.primary, color2: look?.secondary };
  };
  const inMonth = games ? m.games.filter(([d]) => d.startsWith(month)) : [];
  const monthRecord = record(inMonth);
  const facts = [
    monthRecord.w + monthRecord.l > 0
      ? t('{r} this month', { r: `${monthRecord.w}-${monthRecord.l}` })
      : inMonth.length > 0 && t('{n} games', { n: inMonth.length }),
    m.record.w + m.record.l > 0 && t('{r} overall', { r: `${m.record.w}-${m.record.l}` }),
  ].filter((x): x is string => Boolean(x));
  const monthTabs = () => {
    const list: { id: string; name: string; note?: string }[] = [];
    for (let i = 0, id = win.start.slice(0, 7); id <= win.end.slice(0, 7); id = isoOf(new Date(Date.UTC(Number(win.start.slice(0, 4)), Number(win.start.slice(5, 7)) - 1 + ++i, 1, 12))).slice(0, 7)) {
      const key = milestones.filter((x) => x.date.startsWith(id)).pop();
      list.push({ id, name: fmt(`${id}-15`, { month: 'short' }), note: key && t(MONTH_NOTE[key.key]) });
    }
    return list;
  };
  const monthDays = (): MonthDay[] =>
    Array.from({ length: daysInMonth }, (_, i) => {
      const d = `${month}-${String(i + 1).padStart(2, '0')}`;
      const saved = games ? m.calendar[d] : undefined;
      const coming = comingOn(d);
      const g = saved && saved.rival !== m.myTeam ? saved : undefined;
      const count = pendingByDay.get(d) ?? 0;
      const key = milestones.find((x) => x.date === d);
      const letter = g?.result && t(g.result === 'W' ? 'W' : 'L');
      const score = g?.score && `${g.score[0]}-${g.score[1]}`;
      const place = t(g?.away ? 'Away' : 'Home');
      return {
        id: d,
        number: i + 1,
        selected: d === sel,
        save: d === savedDay,
        key: Boolean(key),
        moves: count ? (d < sel ? 'late' : 'due') : undefined,
        disabled: d < addDays(win.start, -1) || d > win.end,
        label: [
          fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }),
          d === savedDay && t('your day'),
          g && `${place}, ${getLook(g.rival, season)?.name ?? g.rival}`,
          letter && [letter, score].filter(Boolean).join(' '),
          coming && !coming.game && `${t('Playoffs')}, ${t('To be decided')}`,
          coming && !coming.sure && t('If needed'),
          key && t(MILESTONE_CHIP[key.key]),
          count > 0 && t('{n} moves', { n: count }),
        ].filter(Boolean).join(' · '),
        game: g
          ? { ...teamLook(g.rival), away: Boolean(g.away), place, result: g.result ? { won: g.result === 'W', letter: letter || undefined, score } : undefined }
          : coming && !saved
            ? { abbr: '?', away: false, place: '' }
            : undefined,
      };
    });
  const selKey = milestones.find((x) => x.date === sel);

  // On the body, so the sticky header and season strip never cover it.
  return createPortal(
    <div className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={t('Season calendar')}>
      <button type="button" className="absolute inset-0 bg-brand-navy-deep/50 cursor-default" aria-label={t('Close')} onClick={onClose} />
      <div className={`relative w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl px-4 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl ${poster ? 'sm sm-sheet' : ''}`}>
        {poster ? (
          <>
            <MonthCover
              team={{ ...teamLook(m.myTeam!), logo: myLogo }}
              eyebrow={seasonLabel(season)}
              month={fmt(`${month}-15`, { month: 'long' })}
              facts={facts}
              onClose={onClose}
              closeLabel={t('Close')}
            />
            <MonthTabs months={monthTabs()} value={month} onPick={setMonth} label={t('Season calendar')} />
          </>
        ) : (
          <>
            <div className="w-10 h-1 rounded bg-slate-300 mx-auto mb-3 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">{t('What day is your MyNBA save on?')}</h2>
              <button type="button" onClick={onClose} className="w-9 h-9 -mr-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0" aria-label={t('Close')}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[12.5px] text-slate-500 mt-0.5 mb-3">
              {games ? t('Your games and the real moves, day by day. Tap a day to see it.') : t('Check the date at the top of the MyNBA menu and mark it here.')}
            </p>

            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 mb-3 [scrollbar-width:none]">
              {milestones.map((x) => {
                const on = sel === x.date;
                return (
                  <button
                    key={x.key}
                    type="button"
                    onClick={() => choose(x.date)}
                    className={`shrink-0 inline-flex items-baseline gap-1 px-2.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                      on ? 'border-brand-orange bg-red-50 text-slate-900' : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400'
                    }`}
                  >
                    {t(MILESTONE_CHIP[x.key])}
                    <span className="font-mono text-[11px] font-normal text-slate-500">
                      {x.approx ? '≈' : ''}
                      {fmt(x.date, { day: 'numeric', month: 'short' })}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mb-1.5">
              <button type="button" disabled={!canPrev} onClick={() => shift(-1)} aria-label={t('Previous month')} className="w-9 h-9 rounded-full bg-slate-100 disabled:opacity-30 inline-flex items-center justify-center cursor-pointer">
                <ChevronLeft className="w-4.5 h-4.5" />
              </button>
              <span className="font-condensed text-[17px] font-bold uppercase tracking-wider text-slate-900">
                {fmt(`${month}-15`, { month: 'long', year: 'numeric' })}
              </span>
              <button type="button" disabled={!canNext} onClick={() => shift(1)} aria-label={t('Next month')} className="w-9 h-9 rounded-full bg-slate-100 disabled:opacity-30 inline-flex items-center justify-center cursor-pointer">
                <ChevronRight className="w-4.5 h-4.5" />
              </button>
            </div>
          </>
        )}

        <div className={poster ? 'sm-cols' : undefined}>
        <div>
        {poster ? (
          <MonthGrid
            weekdays={weekdays}
            lead={lead}
            days={monthDays()}
            onPick={setSel}
            legend={{
              save: savedDay ? t('your day') : undefined,
              key: t('Key date'),
              due: t('day with moves'),
              late: t('overdue'),
              away: games ? t('Away').toLowerCase() : undefined,
            }}
          />
        ) : (
          <>
            <div className="grid grid-cols-7 gap-0.5">
              {weekdays.map((w, i) => (
                <div key={i} className="text-center text-[11px] font-semibold text-slate-500 pb-1">
                  {w}
                </div>
              ))}
              {Array.from({ length: lead }, (_, i) => (
                <div key={`b${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const d = `${month}-${String(i + 1).padStart(2, '0')}`;
                const isSel = d === sel;
                const isSave = d === savedDay;
                const count = pendingByDay.get(d) ?? 0;
                const g = games ? m.calendar[d] : undefined;
                const coming = comingOn(d);
                const isDeadline = deadline && !deadline.approx && d === deadline.date;
                const outside = d < addDays(win.start, -1) || d > win.end;
                const past = d < sel;
                const label = [
                  fmt(d, { day: 'numeric', month: 'long' }),
                  g ? `${g.away ? '@' : ''}${g.rival}${g.result ? ` ${g.result === 'W' ? t('W') : t('L')}` : ''}` : '',
                  coming && !coming.game ? `${t('Playoffs')}, ${t('To be decided')}` : '',
                  coming && !coming.sure ? t('If needed') : '',
                  count ? t('{n} moves', { n: count }) : '',
                ].filter(Boolean).join(' · ');
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={outside}
                    onClick={() => setSel(d)}
                    aria-pressed={isSel}
                    aria-label={label}
                    className={`h-[46px] rounded-lg flex flex-col items-center pt-1 gap-px text-[13px] leading-[14px] tabular-nums cursor-pointer disabled:opacity-25 disabled:cursor-default ${
                      isSel
                        ? 'bg-brand-navy text-white font-bold dark:bg-brand-cream dark:text-brand-navy'
                        : `${past ? 'text-slate-400' : 'text-slate-900'} hover:bg-slate-100 ${
                            isSave ? 'ring-2 ring-inset ring-brand-orange' : isDeadline ? 'ring-[1.5px] ring-inset ring-brand-orange' : ''
                          }`
                    }`}
                  >
                    {i + 1}
                    {g && <MiniCrest teamId={g.rival} away={g.away} faded={past && !isSel} small />}
                    {coming && !g && <span className="text-[11px] font-extrabold leading-none">?</span>}
                    <span className="h-[8px] flex items-center gap-0.5">
                      {g?.result && (
                        <span className={`text-[8px] font-extrabold leading-none ${isSel ? '' : g.result === 'W' ? 'text-emerald-700' : 'text-rose-700 dark:text-rose-300'}`}>
                          {g.result === 'W' ? t('W') : t('L')}
                        </span>
                      )}
                      {count > 0 && <i className={`block w-[5px] h-[5px] rounded-full ${past ? 'bg-red-600' : 'bg-brand-orange'}`} />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-slate-500 mt-2 mb-3">
              <span className="inline-flex items-center gap-1"><i className="block w-[7px] h-[7px] rounded-full bg-brand-orange" />{t('day with moves')}</span>
              <span className="inline-flex items-center gap-1"><i className="block w-[7px] h-[7px] rounded-full bg-red-600" />{t('overdue')}</span>
              {savedDay && (
                <span className="inline-flex items-center gap-1"><i className="block w-[9px] h-[9px] rounded-sm ring-2 ring-inset ring-brand-orange" />{t('your day')}</span>
              )}
              {games && <span>@ = {t('Away').toLowerCase()}</span>}
            </div>
          </>
        )}
        </div>

        <div>
        {/* The picked day: your game and its moves */}
        {(selGame || (games && selInSeason) || selMoves > 0 || (poster && selKey)) && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 mb-3 space-y-1.5">
            <div className="font-condensed text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
              {fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })}
            </div>
            {poster && selKey && (
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
                <Star className="sm-star shrink-0" fill="currentColor" aria-hidden />
                {t(MILESTONE_CHIP[selKey.key])}{selKey.approx ? ' ≈' : ''}
              </div>
            )}
            {poster && selGame && selGame.rival !== m.myTeam && (
              <MonthMatch me={teamLook(m.myTeam!)} rival={teamLook(selGame.rival)} away={Boolean(selGame.away)} score={selGame.score && `${selGame.score[0]}-${selGame.score[1]}`} />
            )}
            {selComing && !selGame && (
              <p className="text-[13px] text-slate-800">
                <b className="text-slate-900">{t('Playoffs')}</b> · {t('To be decided')}{!selComing.sure && ` · ${t('If needed')}`}
              </p>
            )}
            {selGame ? (
              <div className="flex items-center gap-2">
                {!poster && <MiniCrest teamId={selGame.rival} away={selGame.away} />}
                <span className="flex-1 min-w-0 text-[13px] leading-tight text-slate-800">{poster && <b className="block text-slate-900">{getLook(selGame.rival, season)?.name ?? selGame.rival}</b>}{gameLabel(sel, selGame, savedDay ?? '', true)}{selComing && !selComing.sure && ` · ${t('If needed')}`}</span>
                <button type="button" onClick={() => (m.games.some(([d]) => d === sel) ? setScoreDay(sel) : setEditDay(sel))} className="h-9 px-2.5 rounded-md border border-slate-200 bg-white text-[12.5px] font-semibold text-slate-900 cursor-pointer inline-flex items-center gap-1 shrink-0">
                  <Pencil className="w-3.5 h-3.5" />
                  {selGame.result ? t('Edit') : t('Note result')}
                </button>
              </div>
            ) : (
              games &&
              selInSeason && (
                <button type="button" onClick={() => setEditDay(sel)} className="inline-flex items-center gap-1 min-h-9 px-2.5 rounded-md border border-dashed border-slate-300 bg-white text-[12.5px] font-semibold text-slate-700 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  {t('Note a game this day')}
                </button>
              )
            )}
            {selMoves > 0 && (
              <div className="flex items-center gap-1.5 text-[12.5px] text-slate-700">
                <i className="block w-[7px] h-[7px] rounded-full bg-brand-orange shrink-0" />
                {t('{n} real moves this day', { n: selMoves })}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onSetDay(sel);
            onClose();
          }}
          className="w-full min-h-12 rounded-xl bg-brand-orange text-brand-navy text-[15px] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
        >
          <MapPin className="w-4 h-4" />
          {due > 0
            ? t('I am on {date} · {n} to do', { date: fmt(sel, { day: 'numeric', month: 'short', year: 'numeric' }), n: due })
            : t('I am on {date}', { date: fmt(sel, { day: 'numeric', month: 'short', year: 'numeric' }) })}
        </button>
        {onShow && savedDay && sel !== savedDay && (
          <button
            type="button"
            onClick={() => {
              onShow(sel);
              onClose();
            }}
            className="w-full min-h-11 mt-2 rounded-xl border border-slate-200 bg-white text-[14px] font-semibold text-slate-900 cursor-pointer hover:border-slate-400"
          >
            {t('Just look at that day')}
          </button>
        )}
        {savedDay && (
          <button
            type="button"
            onClick={() => {
              onSetDay(null);
              onClose();
            }}
            className="w-full min-h-10 mt-1 text-[13px] text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            {t('Clear the day (count the whole season)')}
          </button>
        )}

        {/* Your games: W-L by hand and paste a whole schedule */}
        {games && (
          <div className="mt-2 pt-3 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTool(tool === 'record' ? null : 'record')}
                aria-expanded={tool === 'record'}
                className="inline-flex items-center gap-1.5 min-h-9 px-2.5 rounded-md border border-slate-200 text-[12.5px] text-slate-700 cursor-pointer"
              >
                {t('Your W-L')} <b className="text-slate-900 tabular-nums">{m.record.w}-{m.record.l}</b>
                <Pencil className="w-3 h-3 text-slate-500" />
              </button>
              <button
                type="button"
                onClick={() => setTool(tool === 'paste' ? null : 'paste')}
                aria-expanded={tool === 'paste'}
                className="inline-flex items-center gap-1.5 min-h-9 px-2.5 rounded-md border border-slate-200 text-[12.5px] font-semibold text-slate-700 cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                {t('Paste a schedule')}
              </button>
              {m.myTeam && (m.games.length > 0 || ownCalendar(ERA.id, season)) && <CalendarPhotoButton m={m} />}
              {m.games.length > 0 && <ShareSchedule m={m} />}
              <span className="text-[11.5px] text-slate-500">{t('{n} games', { n: m.games.length })}</span>
            </div>
            {tool === 'record' && (
              <RecordEditor
                record={m.record}
                manual={m.manualRecord}
                fromGames={m.notedRecord}
                onSave={(v) => {
                  m.setRecord(v);
                  setTool(null);
                }}
              />
            )}
            {tool === 'paste' && <ScheduleImport m={m} onDone={() => setTool(null)} />}
          </div>
        )}
        </div>
        </div>
      </div>

      {scoreDay && m.myTeam && (
        <ScoreSheet
          day={scoreDay}
          games={m.games}
          myTeam={m.myTeam}
          onSave={m.setGame}
          onEditGame={(d) => {
            setScoreDay(null);
            setEditDay(d);
          }}
          onClose={() => setScoreDay(null)}
        />
      )}
      {editDay && m.myTeam && (
        <GameEditor
          day={editDay}
          game={m.calendar[editDay]}
          season={season}
          myTeam={m.myTeam}
          onSave={(g) => {
            m.setGame(editDay, g);
            setEditDay(null);
          }}
          onClose={() => setEditDay(null)}
        />
      )}
    </div>,
    document.body
  );
}

/**
 * Sends your games and results of the season as text (share sheet on phones, clipboard
 * elsewhere), in the format «Paste a schedule» reads: paste it on the other device.
 */
function ShareSchedule({ m }: { m: ReturnType<typeof useMatchup> }) {
  const { t } = usePrefs();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const rec = m.notedRecord;
    const text = scheduleText(m.games, [
      `${t('Hoops Era')} · ${m.myTeam} ${m.season} · ${rec.w}-${rec.l}`,
      t('On the other device: Calendar › Paste a schedule.'),
    ]);
    const title = `${m.myTeam} ${m.season}`;
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, text });
        return;
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex items-center gap-1.5 min-h-9 px-2.5 rounded-md border border-slate-200 text-[12.5px] font-semibold text-slate-700 cursor-pointer"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
      {copied ? t('Copied') : t('Send results')}
    </button>
  );
}
