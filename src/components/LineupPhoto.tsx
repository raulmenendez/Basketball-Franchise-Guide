import { AlertTriangle, Camera, Images, Loader2, X } from 'lucide-react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTouch } from '../hooks/useTouch';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTeamLook } from '../teamLook';
import { Player } from '../types/nba';
import { Lineup, PlayerProfile, lineupFor, profileOf, slotOf, startingFive, useGameDaySaved, useInjuries, useLineups } from '../utils/gameDay';
import { LeaguePlayer, ReadLineups, SLOTS, readLineupsPhoto } from '../utils/lineupOcr';
import { MiniCrest, useMatchup } from './GameDay';

type Matchup = ReturnType<typeof useMatchup>;
/** Release the player from his team in the app and sign him with another (goes to the Log). */
export type MovePlayer = (playerId: string, fromTeamId: string | null, toTeamId: string) => void;

/** «Photo of the lineups» button: opens the gallery/camera, then the review sheet. */
export function LineupPhotoButton({ m, onMovePlayer, className }: { m: Matchup; onMovePlayer?: MovePlayer; className?: string }) {
  const { t } = usePrefs();
  const touch = useTouch();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) setFile(f);
  };
  return (
    <>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={onFile} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
      <span className="inline-flex items-stretch shrink-0 gap-1.5">
        <button
          type="button"
          // On a phone or tablet the camera opens straight away; on a PC, the files.
          onClick={() => (touch ? camera : input).current?.click()}
          className={
            className ??
            'inline-flex items-center gap-1.5 min-h-8 px-2.5 rounded-md border border-slate-200 text-[12px] font-semibold text-slate-700 cursor-pointer shrink-0'
          }
        >
          <Camera className="w-3.5 h-3.5" />
          {t('Lineups photo')}
        </button>
        {touch && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            aria-label={t('Gallery')}
            title={t('Gallery')}
            className="inline-flex items-center justify-center min-h-8 w-9 rounded-md border border-slate-200 text-slate-700 cursor-pointer shrink-0"
          >
            <Images className="w-3.5 h-3.5" />
          </button>
        )}
      </span>
      {file && <LineupPhotoSheet m={m} file={file} onMovePlayer={onMovePlayer} onClose={() => setFile(null)} onAnother={(f) => setFile(f)} />}
    </>
  );
}

/** «Starting fives from your save · 19 Dec» with the button to go back to the automatic ones. */
export function LineupNote({ m }: { m: Matchup }) {
  const { t } = usePrefs();
  const { clearLineup } = useLineups(ERA.id);
  const teams = [m.myLineup && m.myTeam, m.rivalLineup && m.rival].filter(Boolean) as string[];
  if (!teams.length) return null;
  return (
    <p className="text-[11px] text-slate-500 pb-2 leading-snug flex items-center gap-1 flex-wrap">
      <Camera className="w-3 h-3 shrink-0" />
      <span>
        {teams.length === 2
          ? t('Both starting fives come from your save.')
          : t('The {team} starting five comes from your save.', { team: teams[0] })}
      </span>
      <button
        type="button"
        onClick={() => teams.forEach(clearLineup)}
        className="underline underline-offset-2 text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        {t('Back to the automatic one')}
      </button>
    </p>
  );
}

interface Row {
  slot: (typeof SLOTS)[number];
  /** '' = not set (the automatic five fills it). */
  playerId: string;
  ovr: string;
  /** Team the app has him on, when it is not this side's team. */
  elsewhere?: string;
  /** Move him to this team on apply (only when elsewhere). */
  move: boolean;
}

interface Side {
  team: string;
  rows: Row[];
}

/**
 * State of the lineups read from a photo, to check them before applying (the sheet of the
 * lineups photo and the «Sync with photos» review both use it).
 */
export function useLineupReview(m: Matchup, onMovePlayer?: MovePlayer) {
  const { lineups, applyLineups } = useLineups(ERA.id);
  const { injured } = useInjuries(ERA.id);
  const { saved } = useGameDaySaved(ERA.id, '');
  const [sides, setSides] = useState<Side[]>([]);

  // Every player of the league in the app, with his team.
  const league = useMemo(() => {
    const list: (LeaguePlayer & { player: Player })[] = [];
    for (const [team, snap] of Object.entries(m.rosters)) for (const e of snap.activePlayers) list.push({ id: e.player.id, name: e.player.name, team, player: e.player });
    return list;
  }, [m.rosters]);
  const byId = useMemo(() => new Map(league.map((p) => [p.id, p])), [league]);

  /** Adds what a photo read (a later photo of the same team replaces it; `replace` drops the rest). */
  const addRead = (read: ReadLineups, replace = false) => {
    // Sides with no team recognised: the game in focus (away team on the left).
    const expected = m.game && m.rival && m.myTeam ? (m.game.away ? [m.myTeam, m.rival] : [m.rival, m.myTeam]) : [];
    const next: Side[] = [];
    read.forEach((side, i) => {
      const team = side.teamId ?? expected[i];
      if (!team || !side.starters.length) return;
      next.push({
        team,
        rows: SLOTS.map((slot) => {
          const st = side.starters.find((s) => s.slot === slot);
          const elsewhere = st && st.appTeam !== team ? st.appTeam : undefined;
          return { slot, playerId: st?.playerId ?? '', ovr: st?.ovr ? String(st.ovr) : '', elsewhere, move: Boolean(elsewhere && onMovePlayer) };
        }),
      });
    });
    setSides((prev) => (replace ? next : [...prev.filter((s) => !next.some((n) => n.team === s.team)), ...next]));
    return next.length;
  };

  // The five each team has now (to say who enters it).
  const current = (team: string): PlayerProfile[] =>
    m.data ? startingFive(m.rosters[team], m.data, saved.ovr, injured, lineupFor(lineups, team, m.season)) : [];
  const estimated = (id: string) => {
    const p = byId.get(id);
    return p && m.data ? profileOf(p.player, m.data, {}).ovr : undefined;
  };

  const setRow = (si: number, slot: string, patch: Partial<Row>) =>
    setSides((prev) => prev.map((s, i) => (i !== si ? s : { ...s, rows: s.rows.map((r) => (r.slot === slot ? { ...r, ...patch } : r)) })));

  const validOvr = (r: Row) => /^\d{2}$/.test(r.ovr) && Number(r.ovr) >= 40;
  const inFive = (r: Row, team: string) =>
    Boolean(r.playerId && (!r.elsewhere || r.move) && byId.has(r.playerId) && (byId.get(r.playerId)!.team === team || r.move));
  const changes = sides.reduce((n, s) => {
    const now = new Set(current(s.team).map((p) => p.player.id));
    return n + s.rows.filter((r) => inFive(r, s.team) && !now.has(r.playerId)).length;
  }, 0);
  const ovrs = sides.reduce((n, s) => n + s.rows.filter((r) => r.playerId && validOvr(r)).length, 0);

  const apply = () => {
    const next: Record<string, Lineup> = {};
    const ovr: Record<string, number> = {};
    for (const s of sides) {
      for (const r of s.rows) {
        if (r.playerId && validOvr(r)) ovr[r.playerId] = Number(r.ovr);
        if (r.elsewhere && r.move && r.playerId) onMovePlayer?.(r.playerId, r.elsewhere, s.team);
      }
      next[s.team] = { ids: s.rows.map((r) => (inFive(r, s.team) ? r.playerId : '')), season: m.season, day: m.day };
    }
    applyLineups(next, ovr);
  };

  return { sides, addRead, current, estimated, setRow, inFive, changes, ovrs, apply, league, byId, canMove: Boolean(onMovePlayer) };
}

export type LineupReview = ReturnType<typeof useLineupReview>;

/**
 * The starting fives read from the photo of the lineups screen, to check before saving them:
 * who enters the five, the OVR of your save (editable), and players the app has on another team.
 */
function LineupPhotoSheet({
  m,
  file,
  onMovePlayer,
  onClose,
  onAnother,
}: {
  m: Matchup;
  file: File;
  onMovePlayer?: MovePlayer;
  onClose: () => void;
  onAnother: (f: File) => void;
}) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const review = useLineupReview(m, onMovePlayer);
  const { sides, changes, ovrs } = review;
  const [status, setStatus] = useState<'reading' | 'done' | 'error'>('reading');
  const [progress, setProgress] = useState(0);
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  const more = useRef<HTMLInputElement>(null);
  const moreCamera = useRef<HTMLInputElement>(null);
  const touch = useTouch();
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  useEffect(() => {
    let alive = true;
    setStatus('reading');
    setProgress(0);
    readLineupsPhoto(file, review.league, (p) => alive && setProgress(p))
      .then((read: ReadLineups) => {
        if (!alive) return;
        review.addRead(read, true);
        setStatus('done');
      })
      .catch(() => alive && setStatus('error'));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const apply = () => {
    review.apply();
    onClose();
  };

  const onMore = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) onAnother(f);
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={t('Check the lineups')}>
      <button type="button" className="absolute inset-0 bg-brand-navy-deep/50 cursor-default" aria-label={t('Close')} onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[92vh] flex flex-col bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl">
        <div className="px-4 pt-2">
          <div className="w-10 h-1 rounded bg-slate-300 mx-auto mb-3 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">{t('Check the lineups')}</h2>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 -mr-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
              aria-label={t('Close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-[12.5px] text-slate-500 mt-0.5 mb-2">{t('Photo of the lineups your save shows before the game. Tap an OVR or a player to correct it.')}</p>
        </div>

        <div className="overflow-y-auto px-4 pb-3">
          <div className="flex items-center gap-3 mb-1">
            <div className="relative w-[120px] h-[68px] shrink-0 rounded-lg overflow-hidden bg-slate-800">
              <img src={url} alt="" className="w-full h-full object-cover" />
              {status !== 'done' && (
                <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center text-[#fff] text-[11px] font-semibold gap-1">
                  {status === 'error' ? (
                    <>
                      <AlertTriangle className="w-4 h-4" />
                      {t('Could not read it')}
                    </>
                  ) : (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {`${Math.round(progress * 100)}%`}
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="min-w-0 text-[12.5px] text-slate-600 leading-snug">
              {status === 'done' && sides.length > 0 && (
                <div className="font-semibold text-slate-800 truncate">
                  {sides.map((s) => getLook(s.team)?.name ?? s.team).join(' @ ')}
                </div>
              )}
              <div>
                {status === 'reading'
                  ? t('Reading…')
                  : status === 'error'
                    ? t('Check your connection')
                    : t('{n} players and {o} OVR read', {
                        n: sides.reduce((n, s) => n + s.rows.filter((r) => r.playerId).length, 0),
                        o: sides.reduce((n, s) => n + s.rows.filter((r) => r.ovr).length, 0),
                      })}
              </div>
              <input ref={more} type="file" accept="image/*" className="hidden" onChange={onMore} />
              <input ref={moreCamera} type="file" accept="image/*" capture="environment" className="hidden" onChange={onMore} />
              <div className="mt-0.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => (touch ? moreCamera : more).current?.click()}
                  className="inline-flex items-center gap-1 min-h-8 font-semibold text-sky-700 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {touch ? t('Take another') : t('Another photo')}
                </button>
                {touch && (
                  <button type="button" onClick={() => more.current?.click()} className="inline-flex items-center gap-1 min-h-8 font-semibold text-sky-700 cursor-pointer">
                    <Images className="w-3.5 h-3.5" />
                    {t('Gallery')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <LineupSides review={review} />
          {status === 'done' && sides.length === 0 && (
            <p className="mt-3 text-[13px] text-slate-600">{t('No player found. Try a straighter photo of the lineups screen, closer to the TV.')}</p>
          )}
          <p className="mt-3 text-[11.5px] text-slate-500">
            {t('The starting fives are kept for this season until you change them or go back to the automatic ones. The photo is read on your device and is neither saved nor sent.')}
          </p>
        </div>

        <div className="px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-200">
          {status === 'done' && sides.length > 0 && (
            <p className="text-[12px] font-semibold text-amber-800 dark:text-amber-300 mb-1.5">
              {t(changes === 1 ? '1 change to the five · {o} OVR' : '{n} changes to the five · {o} OVR', { n: changes, o: ovrs })}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 cursor-pointer">
              {t('Discard')}
            </button>
            <button
              type="button"
              onClick={apply}
              disabled={status !== 'done' || sides.length === 0}
              className="flex-[2] h-11 rounded-xl bg-brand-orange text-[#fff] text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-default"
            >
              {status === 'reading' ? t('Reading…') : t('Apply')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Both starting fives as read, editable: player per position, OVR, and «Move to» for players the app has elsewhere. */
export function LineupSides({ review }: { review: LineupReview }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const { sides, current, inFive, byId, league, estimated, setRow } = review;
  const onMovePlayer = review.canMove;
  const ovrInput =
    'w-12 h-9 rounded-lg border border-slate-200 bg-white text-center text-[16px] font-extrabold tabular-nums text-slate-900 focus:border-brand-orange focus:outline-none';
  return (
    <>
      {sides.map((s, si) => {
        const now = current(s.team);
        const nowIds = new Set(now.map((p) => p.player.id));
        const newIds = new Set(s.rows.filter((r) => inFive(r, s.team)).map((r) => r.playerId));
        // Who leaves the five, by position (the one of the same position first).
        const leaving = now.filter((p) => !newIds.has(p.player.id));
        const roster = league.filter((p) => p.team === s.team).sort((a, b) => a.name.localeCompare(b.name));
        const teamChanges = s.rows.filter((r) => inFive(r, s.team) && !nowIds.has(r.playerId)).length;
        return (
          <section key={s.team} className="mt-3">
            <div className="flex items-center gap-2 mb-1">
              <MiniCrest teamId={s.team} />
              <b className="text-[14.5px] text-slate-900">{getLook(s.team)?.name ?? s.team}</b>
              <span className="ml-auto text-[12px] text-slate-500">
                {teamChanges === 1 ? t('1 change') : teamChanges ? t('{n} changes', { n: teamChanges }) : t('Same starting five')}
              </span>
            </div>
            <ul>
              {s.rows.map((r) => {
                const p = r.playerId ? byId.get(r.playerId) : undefined;
                const enters = inFive(r, s.team) && !nowIds.has(r.playerId);
                const out = enters ? (leaving.find((x) => slotOf(x) === r.slot) ?? leaving[0]) : undefined;
                if (out) leaving.splice(leaving.indexOf(out), 1);
                const est = r.playerId ? estimated(r.playerId) : undefined;
                const warn = Boolean(r.elsewhere) || !r.playerId;
                return (
                  <li
                    key={r.slot}
                    className={`grid grid-cols-[26px_1fr_auto] items-center gap-2 px-1.5 py-1.5 rounded-lg ${
                      warn ? 'bg-red-50 dark:bg-red-950/30 my-0.5' : enters ? 'bg-amber-50 dark:bg-amber-950/30 my-0.5' : 'border-b border-slate-100 dark:border-slate-200'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-slate-500">{r.slot}</span>
                    <div className="min-w-0">
                      <select
                        value={r.playerId}
                        onChange={(e) => {
                          const id = e.target.value;
                          const team = byId.get(id)?.team;
                          const elsewhere = id && team !== s.team ? team : undefined;
                          setRow(si, r.slot, { playerId: id, elsewhere, move: Boolean(elsewhere && onMovePlayer) });
                        }}
                        aria-label={t('Player at {pos}', { pos: r.slot })}
                        className="w-full max-w-full bg-transparent text-[14px] font-bold text-slate-900 truncate cursor-pointer appearance-none focus:outline-none"
                      >
                        <option value="">{t('— Not read: automatic —')}</option>
                        {p && p.team !== s.team && <option value={p.id}>{p.name}</option>}
                        {roster.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                      </select>
                      <div className={`text-[11.5px] leading-tight ${r.elsewhere ? 'text-red-700 dark:text-red-400' : enters ? 'text-amber-800 dark:text-amber-300' : 'text-slate-500'}`}>
                        {r.elsewhere ? (
                          <>
                            {t('In the app he is with {team}', { team: r.elsewhere })}
                            {onMovePlayer && (
                              <label className="flex items-center gap-1.5 mt-1 font-semibold text-slate-800 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={r.move}
                                  onChange={(e) => setRow(si, r.slot, { move: e.target.checked })}
                                  className="w-4 h-4 accent-[var(--color-brand-orange)]"
                                />
                                {t('Move to {team}', { team: s.team })}
                              </label>
                            )}
                          </>
                        ) : !r.playerId ? (
                          t('The best player left at the position starts')
                        ) : enters ? (
                          out ? t('Enters the five for {player}', { player: out.player.name }) : t('Enters the five')
                        ) : est !== undefined ? (
                          t('Already a starter · estimated {ovr}', { ovr: est })
                        ) : (
                          t('Already a starter')
                        )}
                      </div>
                    </div>
                    <input
                      aria-label={t('OVR of {player}', { player: p?.name ?? r.slot })}
                      inputMode="numeric"
                      placeholder={est !== undefined ? String(est) : '–'}
                      className={ovrInput}
                      value={r.ovr}
                      disabled={!r.playerId}
                      onChange={(e) => setRow(si, r.slot, { ovr: e.target.value.replace(/\D/g, '').slice(0, 2) })}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
