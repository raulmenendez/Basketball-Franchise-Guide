import { AlertTriangle, CalendarDays, Camera, ChevronDown, ClipboardList, Images, Loader2, Network, Trophy, Users, X } from 'lucide-react';
import { ChangeEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState } from '../types/nba';
import { useTouch } from '../hooks/useTouch';
import { readLineupsPhoto } from '../utils/lineupOcr';
import { looksLikeBoxScore, readBoxScorePhoto } from '../utils/boxScoreOcr';
import { bracketClues } from '../utils/bracketOcr';
import { guessKind, photoClues, PhotoKind, readCalendarPhoto, readPhoto, readStandingsPhoto } from '../utils/photoOcr';
import { agendaDateOf } from '../utils/agenda';
import { saveStandings, useStandings } from '../utils/standings';
import { BracketRows, useBracketReview } from './BracketPhoto';
import { CalendarRows, useCalendarReview } from './CalendarPhoto';
import { useMatchup } from './GameDay';
import { BoxScoreRows, useBoxScoreReview } from './PlayoffGames';
import { photoLists } from './StandingsView';
import { LineupSides, MovePlayer, useLineupReview } from './LineupPhoto';
import { editRow, EditRow, mergeReadRows, MissingTeams, namesFor, ReviewRow, seasonTeams, validWL } from './StandingsView';

/**
 * «Sync with photos»: one button in the Agenda for every screen of your save. You pick several
 * photos at once (Team Standings, Calendar, Playoff Tree, Box Score, the lineups before a game); the app tells which
 * screen each one is and shows a single review with everything, applied with one tap.
 */
export function SyncPhotosButton({
  state,
  onSetDay,
  onMovePlayer,
  ask,
  big,
}: {
  state: LeagueLedgerState;
  onSetDay: (day: string) => void;
  onMovePlayer?: MovePlayer;
  /** Other words for the button, when it asks for one screen. */
  ask?: { title: string; text: string };
  /** Large buttons, for the Data and league page. */
  big?: boolean;
}) {
  const { t } = usePrefs();
  const touch = useTouch();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[] | null>(null);
  const onFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (list.length) setFiles(list);
  };
  return (
    <>
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={onFiles} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFiles} />
      {big ? (
        <div className={touch ? 'cf-two' : 'grid'}>
          <button type="button" className="cf-btn ui-go" onClick={() => (touch ? camera : input).current?.click()}>
            <Camera size={19} aria-hidden="true" /> {touch ? t('Take a photo') : t('Sync with photos')}
          </button>
          {touch && (
            <button type="button" className="cf-btn" onClick={() => input.current?.click()}>
              <Images size={19} aria-hidden="true" /> {t('Gallery')}
            </button>
          )}
        </div>
      ) : (
      <div className="mt-2.5 flex items-stretch rounded-xl border border-slate-200 bg-white overflow-hidden">
        <button
          type="button"
          // On a phone or tablet the camera opens straight away; on a PC, the files.
          onClick={() => (touch ? camera : input).current?.click()}
          className="flex-1 min-w-0 flex items-center gap-2.5 px-3 py-2.5 text-left cursor-pointer hover:bg-slate-50 active:scale-[0.99]"
        >
          <span className="w-8 h-8 rounded-full bg-brand-navy text-[#fff] dark:bg-brand-cream dark:text-brand-navy inline-flex items-center justify-center shrink-0" aria-hidden="true">
            <Camera className="w-4 h-4" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[14px] font-bold text-slate-900">{ask?.title ?? t('Sync with photos')}</span>
            <span className="block text-[12px] text-slate-500 leading-snug">
              {ask ? ask.text : touch ? t('Take a photo of the TV: standings, calendar, lineups or playoffs') : t('Standings, calendar, lineups and playoffs of your save, all at once')}
            </span>
          </span>
        </button>
        {touch && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="shrink-0 w-[68px] border-l border-slate-200 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-slate-600 cursor-pointer hover:bg-slate-50"
          >
            <Images className="w-4 h-4" />
            {t('Gallery')}
          </button>
        )}
      </div>
      )}
      {files && <SyncSheet state={state} onSetDay={onSetDay} onMovePlayer={onMovePlayer} files={files} onClose={() => setFiles(null)} />}
    </>
  );
}

interface Photo {
  url: string;
  status: 'waiting' | 'reading' | 'done' | 'error';
  progress: number;
  kind?: PhotoKind | null;
  /** What it found: teams, results or players. */
  found: number;
}

export function SyncSheet({
  state,
  onSetDay,
  onMovePlayer,
  files,
  onClose,
}: {
  state: LeagueLedgerState;
  onSetDay: (day: string) => void;
  onMovePlayer?: MovePlayer;
  files: File[];
  onClose: () => void;
}) {
  const { t } = usePrefs();
  const m = useMatchup(state, null, onSetDay);
  const season = state.activeSeason;
  const startYear = Number(season.slice(0, 4));
  const teams = useMemo(() => seasonTeams(season), [season]);
  const names = useMemo(() => namesFor(teams, season), [teams, season]);
  const savedStandings = useStandings(ERA.id, season)?.rows ?? {};

  const [standings, setStandings] = useState<EditRow[]>([]);
  const calendar = useCalendarReview(m);
  const lineups = useLineupReview(m, onMovePlayer);
  // With the standings of these photos, when there are.
  const rowsNow = useMemo(
    () => ({ ...savedStandings, ...Object.fromEntries(standings.filter(validWL).map((r) => [r.id, { ...savedStandings[r.id], w: Number(r.w), l: Number(r.l) }])) }),
    [savedStandings, standings],
  );
  const [use, setUse] = useState<Record<PhotoKind, boolean>>({ standings: true, calendar: true, playoffs: true, boxScore: true, lineups: true });
  const [open, setOpen] = useState<Record<PhotoKind, boolean>>({ standings: false, calendar: true, playoffs: false, boxScore: false, lineups: false });

  const bracket = useBracketReview(season, teams, use.standings ? rowsNow : savedStandings);
  const boxScores = useBoxScoreReview(season, teams, use.standings ? rowsNow : savedStandings);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const queue = useRef<{ file: File; index: number }[]>([]);
  const count = useRef(0);
  const busy = useRef(false);
  const alive = useRef(true);
  const urls = useRef<string[]>([]);
  const more = useRef<HTMLInputElement>(null);
  const moreCamera = useRef<HTMLInputElement>(null);
  const touch = useTouch();
  // The latest values for the reading loop (it outlives renders).
  const latest = useRef({ names, startYear, calendar, lineups, bracket, boxScores });
  latest.current = { names, startYear, calendar, lineups, bracket, boxScores };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const patch = (i: number, p: Partial<Photo>) => setPhotos((prev) => prev.map((x, j) => (j === i ? { ...x, ...p } : x)));

  /** First the usual reading (standings and calendar); when it is neither, the bracket and lineups readers. */
  const readOne = async (file: File, index: number) => {
    const progress = (p: number) => alive.current && patch(index, { progress: p });
    const { names: n, startYear: year } = latest.current;
    const first = await readPhoto(file, (p) => progress(p * 0.4));
    const clues = photoClues(first.text, first.words, n, year);
    // Doubtful photos are read again by each reader, starting from this first reading.
    const rest = (p: number) => progress(0.4 + p * 0.6);
    const asBoxScore = async () => {
      const read = await readBoxScorePhoto(file, n, rest, first);
      if (read) latest.current.boxScores.add(read);
      return read && { kind: 'boxScore' as const, found: Number(Boolean(read.away)) + Number(Boolean(read.home)) };
    };
    const box = looksLikeBoxScore(first.text);
    const sureBox = box === 'yes' ? await asBoxScore() : null;
    if (sureBox) return sureBox;
    const kind = guessKind(clues);
    if (kind === 'standings') {
      const read = await readStandingsPhoto(file, n, rest, first);
      setStandings((prev) => mergeReadRows(prev, read));
      return { kind, found: read.length };
    }
    if (kind === 'calendar') {
      const read = await readCalendarPhoto(file, latest.current.calendar.context, rest, first);
      latest.current.calendar.merge(read);
      return { kind, found: read.games.length + read.matchups.filter((u) => !read.games.some((g) => g.day === u.day)).length };
    }
    const maybeBox = box === 'maybe' ? await asBoxScore() : null;
    if (maybeBox) return maybeBox;
    const asBracket = async (onProgress: (p: number) => void) => {
      const read = await latest.current.bracket.readPhoto(file, onProgress);
      if (read) latest.current.bracket.add(read);
      return read && { kind: 'playoffs' as const, found: read.found };
    };
    const looksLikeIt = bracketClues(first);
    const playoffs = looksLikeIt ? await asBracket(rest) : null;
    if (playoffs) return playoffs;
    const read = await readLineupsPhoto(file, latest.current.lineups.league, rest);
    const players = read.reduce((s, side) => s + side.starters.length, 0);
    if (players >= 4) {
      latest.current.lineups.addRead(read);
      return { kind: 'lineups' as const, found: players };
    }
    return (!looksLikeIt && (await asBracket(rest))) || { kind: null, found: 0 };
  };

  const run = async () => {
    if (busy.current) return;
    busy.current = true;
    while (queue.current.length && alive.current) {
      const { file, index } = queue.current.shift()!;
      patch(index, { status: 'reading' });
      try {
        const { kind, found } = await readOne(file, index);
        if (!alive.current) break;
        patch(index, { status: 'done', progress: 1, kind, found });
      } catch {
        if (alive.current) patch(index, { status: 'error' });
      }
    }
    busy.current = false;
  };

  const enqueue = (list: File[]) => {
    const added = list.map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      return { file, index: count.current++, url };
    });
    setPhotos((prev) => [...prev, ...added.map(({ url }) => ({ url, status: 'waiting' as const, progress: 0, found: 0 }))]);
    queue.current.push(...added.map(({ file, index }) => ({ file, index })));
    void run();
  };

  useEffect(() => {
    enqueue(files);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onMore = (e: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (list.length) enqueue(list);
  };

  // Standings
  const setRow = (id: string, p: Partial<EditRow>) => setStandings((prev) => prev.map((r) => (r.id === id ? editRow(r, p) : r)));
  const standingsToSave = standings.filter(validWL);
  const doubtful = standings.filter((r) => r.read?.status === 'check');
  const changedTeams = standings.filter((r) => {
    const b = savedStandings[r.id];
    return !b || String(b.w) !== r.w || String(b.l) !== r.l;
  });
  // Folded, only what needs a look: doubtful readings first, then the teams that change.
  const standingsShown = open.standings ? standings : [...doubtful, ...changedTeams.filter((r) => !doubtful.includes(r))].slice(0, Math.max(3, doubtful.length));

  const has: Record<PhotoKind, boolean> = {
    standings: standings.length > 0,
    calendar: calendar.rows.length > 0 || calendar.known > 0,
    playoffs: bracket.has,
    boxScore: boxScores.has,
    lineups: lineups.sides.length > 0,
  };
  const reading = photos.some((p) => p.status === 'waiting' || p.status === 'reading');
  const bracketOk = !(use.playoffs && bracket.has) || bracket.valid;
  const willApply =
    (use.boxScore && boxScores.toSave.length > 0) ||
    (use.playoffs && bracket.has) ||
    (use.standings && standingsToSave.length > 0) || (use.calendar && calendar.toSave.length > 0) || (use.lineups && lineups.sides.length > 0);

  const apply = () => {
    if (use.standings && standingsToSave.length)
      saveStandings(ERA.id, season, Object.fromEntries(standingsToSave.map((r) => [r.id, { w: Number(r.w), l: Number(r.l) }])), photoLists(standingsToSave), agendaDateOf(state, season));
    if (use.playoffs && bracket.has) bracket.apply();
    if (use.boxScore && boxScores.toSave.length) boxScores.apply();
    if (use.calendar && calendar.toSave.length) calendar.save();
    if (use.lineups && lineups.sides.length) lineups.apply();
    onClose();
  };

  const KIND_LABEL: Record<PhotoKind, string> = {
    standings: t('Standings'),
    calendar: t('Calendar'),
    playoffs: t('Playoffs'),
    boxScore: t('Box Score'),
    lineups: t('Lineups'),
  };
  const foundLabel = (p: Photo) =>
    p.kind === 'standings'
      ? t('{n} teams read', { n: p.found })
      : p.kind === 'calendar'
        ? t(calendar.own ? '{n} games read' : '{n} results read', { n: p.found })
        : p.kind === 'playoffs' || p.kind === 'boxScore'
          ? t('{n} teams read', { n: p.found })
          : p.kind === 'lineups'
            ? t('{n} players read', { n: p.found })
            : t('Not recognised');

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={t('Check the sync')}>
      <button type="button" className="absolute inset-0 bg-brand-navy-deep/50 cursor-default" aria-label={t('Close')} onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[92vh] flex flex-col bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl">
        <div className="px-4 pt-2">
          <div className="w-10 h-1 rounded bg-slate-300 mx-auto mb-3 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <h2 className="ui-h text-slate-900">{t('Check the sync')}</h2>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 -mr-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
              aria-label={t('Close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-[12.5px] text-slate-500 mt-0.5 mb-2">{t('One review for every photo. Correct what you need and apply it all at once.')}</p>
        </div>

        <div className="overflow-y-auto px-4 pb-3">
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 [scrollbar-width:none]">
            {photos.map((p, i) => (
              <div key={i} className="shrink-0 w-[118px]">
                <div className="relative h-[66px] rounded-lg overflow-hidden bg-slate-800">
                  <img src={p.url} alt="" className="w-full h-full object-cover" />
                  {p.status !== 'done' ? (
                    <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center text-[#fff] text-[11px] font-semibold gap-1">
                      {p.status === 'error' ? (
                        <>
                          <AlertTriangle className="w-4 h-4" />
                          {t('Could not read it')}
                        </>
                      ) : (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {p.status === 'waiting' ? t('Waiting') : `${Math.round(p.progress * 100)}%`}
                        </>
                      )}
                    </div>
                  ) : (
                    <span
                      className={`absolute left-1 bottom-1 px-1.5 py-px rounded text-[10.5px] font-bold ${
                        p.kind ? 'bg-[#fff]/90 text-[#0f172a]' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {p.kind ? KIND_LABEL[p.kind] : '?'}
                    </span>
                  )}
                </div>
                <div className={`mt-1 text-[11px] truncate ${p.status === 'done' && !p.kind ? 'text-amber-800 dark:text-amber-300 font-semibold' : 'text-slate-500'}`}>
                  {p.status === 'done' ? foundLabel(p) : p.status === 'error' ? t('Check your connection') : t('Reading…')}
                </div>
              </div>
            ))}
            <input ref={more} type="file" accept="image/*" multiple className="hidden" onChange={onMore} />
            <input ref={moreCamera} type="file" accept="image/*" capture="environment" className="hidden" onChange={onMore} />
            <button
              type="button"
              onClick={() => (touch ? moreCamera : more).current?.click()}
              className="shrink-0 w-[96px] h-[66px] rounded-lg border-2 border-dashed border-slate-300 text-slate-600 text-[12px] font-semibold flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-slate-400"
            >
              <Camera className="w-4 h-4" />
              {touch ? t('Take another') : t('Another photo')}
            </button>
            {touch && (
              <button
                type="button"
                onClick={() => more.current?.click()}
                className="shrink-0 w-[80px] h-[66px] rounded-lg border-2 border-dashed border-slate-300 text-slate-600 text-[12px] font-semibold flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-slate-400"
              >
                <Images className="w-4 h-4" />
                {t('Gallery')}
              </button>
            )}
          </div>

          {photos.some((p) => p.status === 'done' && !p.kind) && (
            <p className="text-[12px] text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/10 rounded-lg px-2.5 py-1.5 mb-1">
              {t('A photo was not recognised. Take it straighter and closer to the TV: Standings › Team Standings, the Calendar, the Playoff Tree, a Box Score, or the lineups before a game.')}
            </p>
          )}

          {has.standings && (
            <Section
              icon={<Trophy className="w-4 h-4" />}
              title={t('Standings')}
              badge={
                doubtful.length
                  ? { text: t('{n} to check', { n: doubtful.length }), tone: 'warn' }
                  : { text: t('{n} teams', { n: standings.length }), tone: 'ok' }
              }
              summary={t('{n} of {total} teams · {c} change', { n: standings.length, total: teams.length, c: changedTeams.length })}
              on={use.standings}
              onToggle={(v) => setUse((u) => ({ ...u, standings: v }))}
            >
              <ul>
                {standingsShown.map((r) => (
                  <ReviewRow
                    key={r.id}
                    row={r}
                    season={season}
                    before={savedStandings[r.id]}
                    manual={false}
                    onChange={setRow}
                    onAccept={(id, wl) => setRow(id, { w: String(wl.w), l: String(wl.l) })}
                    onRemove={(id) => setStandings((prev) => prev.filter((x) => x.id !== id))}
                  />
                ))}
              </ul>
              {!reading && <MissingTeams rows={standings} teams={teams} season={season} />}
              {standings.length > standingsShown.length || open.standings ? (
                <MoreButton open={open.standings} onClick={() => setOpen((o) => ({ ...o, standings: !o.standings }))}>
                  {open.standings ? t('Show fewer') : t('See the {n} teams', { n: standings.length })}
                </MoreButton>
              ) : null}
            </Section>
          )}

          {has.calendar && (
            <Section
              icon={<CalendarDays className="w-4 h-4" />}
              title={t(calendar.own ? 'Calendar' : 'Results')}
              badge={
                calendar.toPick
                  ? { text: t('{n} to check', { n: calendar.toPick }), tone: 'warn' }
                  : calendar.unread
                  ? { text: calendar.unread === 1 ? t('1 not read') : t('{n} not read', { n: calendar.unread }), tone: 'warn' }
                  : { text: calendar.toSave.length === 1 ? t('1 new') : t('{n} new', { n: calendar.toSave.length }), tone: 'ok' }
              }
              summary={!m.myTeam ? t('Pick your team to note your results.') : undefined}
              on={use.calendar}
              onToggle={(v) => setUse((u) => ({ ...u, calendar: v }))}
            >
              <CalendarRows review={calendar} />
            </Section>
          )}

          {has.playoffs && (
            <Section
              icon={<Network className="w-4 h-4 -rotate-90" />}
              title={t('Playoffs')}
              badge={
                bracket.doubtful.length
                  ? { text: t('{n} to check', { n: bracket.doubtful.length }), tone: 'warn' }
                  : { text: t('{n} teams', { n: bracket.found }), tone: 'ok' }
              }
              on={use.playoffs}
              onToggle={(v) => setUse((u) => ({ ...u, playoffs: v }))}
            >
              <BracketRows review={bracket} all={open.playoffs} />
              <MoreButton open={open.playoffs} onClick={() => setOpen((o) => ({ ...o, playoffs: !o.playoffs }))}>
                {open.playoffs ? t('Show fewer') : t('See the {n} series', { n: bracket.list.length })}
              </MoreButton>
            </Section>
          )}

          {has.boxScore && (
            <Section
              icon={<ClipboardList className="w-4 h-4" />}
              title={t('Results')}
              badge={
                boxScores.doubtful
                  ? { text: t('{n} to check', { n: boxScores.doubtful }), tone: 'warn' }
                  : { text: boxScores.toSave.length === 1 ? t('1 game') : t('{n} games', { n: boxScores.toSave.length }), tone: 'ok' }
              }
              on={use.boxScore}
              onToggle={(v) => setUse((u) => ({ ...u, boxScore: v }))}
            >
              <BoxScoreRows review={boxScores} />
            </Section>
          )}

          {has.lineups && (
            <Section
              icon={<Users className="w-4 h-4" />}
              title={t('Starting fives')}
              badge={{ text: lineups.sides.map((s) => s.team).join(' @ '), tone: 'ok' }}
              summary={
                lineups.changes === 1
                  ? t('1 change to the five · {o} OVR', { o: lineups.ovrs })
                  : t('{n} changes to the five · {o} OVR', { n: lineups.changes, o: lineups.ovrs })
              }
              on={use.lineups}
              onToggle={(v) => setUse((u) => ({ ...u, lineups: v }))}
            >
              {open.lineups ? (
                <LineupSides review={lineups} />
              ) : (
                <ul className="text-[13px]">
                  {lineups.sides.map((s) => {
                    const now = new Set(lineups.current(s.team).map((p) => p.player.id));
                    const enter = s.rows.filter((r) => lineups.inFive(r, s.team) && !now.has(r.playerId));
                    return (
                      <li key={s.team} className="flex items-center gap-2 py-1.5 border-t border-slate-100 dark:border-slate-200 first:border-t-0">
                        <b className="w-12 shrink-0 text-slate-900">{s.team}</b>
                        <span className="flex-1 min-w-0 text-slate-600 truncate">
                          {enter.length
                            ? t('{names} enter', { names: enter.map((r) => lastName(lineups.byId.get(r.playerId)?.name ?? '')).join(', ') })
                            : t('Same starting five')}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              <MoreButton open={open.lineups} onClick={() => setOpen((o) => ({ ...o, lineups: !o.lineups }))}>
                {open.lineups ? t('Show fewer') : t('Check player by player')}
              </MoreButton>
            </Section>
          )}

          {!reading && photos.length > 0 && !has.standings && !has.calendar && !has.playoffs && !has.boxScore && !has.lineups && (
            <p className="mt-2 text-[13px] text-slate-600">{t('Nothing read yet. Try straighter photos, closer to the TV.')}</p>
          )}
          <p className="mt-3 text-[11.5px] text-slate-500">
            {t('The photos are read on your device and are neither saved nor sent. The first time, the reader is downloaded (about 7 MB).')}
          </p>
        </div>

        <div className="px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-200 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 h-11 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 cursor-pointer">
            {t('Discard')}
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={reading || !willApply || !bracketOk}
            className="flex-[2] h-11 ui-go text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-default"
          >
            {reading ? t('Reading…') : t('Apply all')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

const lastName = (name: string) => name.split(' ').slice(1).join(' ') || name;

function Section({
  icon,
  title,
  badge,
  summary,
  on,
  onToggle,
  children,
}: {
  icon: ReactNode;
  title: string;
  badge: { text: string; tone: 'ok' | 'warn' };
  summary?: string;
  on: boolean;
  onToggle: (on: boolean) => void;
  children: ReactNode;
}) {
  const { t } = usePrefs();
  return (
    <section className="mt-2.5 rounded-xl border border-slate-200 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <span className="text-slate-700">{icon}</span>
        <b className="text-[15px] text-slate-900">{title}</b>
        <span
          className={`px-2 py-px rounded-full text-[11px] font-bold truncate ${
            badge.tone === 'warn' ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200' : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
          }`}
        >
          {badge.text}
        </span>
        <label className="ml-auto inline-flex items-center gap-1.5 text-[12px] text-slate-600 cursor-pointer shrink-0">
          <input type="checkbox" checked={on} onChange={(e) => onToggle(e.target.checked)} className="w-4 h-4 accent-[var(--color-brand-orange)]" />
          {t('Apply')}
        </label>
      </div>
      {summary && <p className="text-[12px] text-slate-500 mt-0.5">{summary}</p>}
      <div className={`mt-1 ${on ? '' : 'opacity-40 pointer-events-none'}`}>{children}</div>
    </section>
  );
}

function MoreButton({ open, onClick, children }: { open: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="mt-1 inline-flex items-center gap-1 min-h-8 text-[12.5px] font-semibold text-slate-700 cursor-pointer">
      {children}
      <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
  );
}

/** Phones and tablets (a finger, not a mouse): there the button opens the camera. */
