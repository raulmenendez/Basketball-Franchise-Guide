import { AlertTriangle, ArrowLeftRight, Camera, Images, Loader2, Pencil, X } from 'lucide-react';
import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTouch } from '../hooks/useTouch';
import { useTeamLook } from '../teamLook';
import type { SeasonId } from '../types/nba';
import { looksLikeBoxScore } from '../utils/boxScoreOcr';
import { cleanBox, type GameBox, quartersOf, rosterName, standouts, swapBox, withTotals } from '../utils/gameBox';
import type { Game } from '../utils/gameDay';
import { cleanStat, cleanStats, type GameStats, pointsOf, readStatsPhoto, shotOf, STAT_KEYS, type StatKey, statPair, STATS, swapSides } from '../utils/gameStats';
import { readPhoto } from '../utils/photoOcr';
import { type BoxPlayer, readTeamBoxPhoto, type TeamBox } from '../utils/playerBoxOcr';
import { type useMatchup, useMatchupColors } from './GameDay';
import { namesFor, seasonTeams } from './StandingsView';
import { TeamCrest } from './TeamCrest';

const TITLE = 'font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500';
const BUTTON = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-[13.5px] font-semibold';

interface Props {
  game: Game;
  myTeam: string;
  season: SeasonId;
  rosters: ReturnType<typeof useMatchup>['rosters'];
  onSave: (stats: GameStats | null, box?: GameBox) => void;
}

/** The buttons to add photos: the camera or several from the gallery. */
function PhotoButtons({ label, quiet, onFiles, children }: { label: string; quiet?: boolean; onFiles: (files: File[]) => void; children?: ReactNode }) {
  const { t } = usePrefs();
  const touch = useTouch();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (files.length) onFiles(files);
  };
  return (
    <div className="mt-2.5 flex gap-2">
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={onChange} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={onChange} />
      {/* On a phone or tablet the camera opens straight away; on a PC, the files. */}
      <button type="button" onClick={() => (touch ? camera : input).current?.click()} className={`${BUTTON} flex-1 ${quiet ? 'border border-slate-300 text-slate-800' : 'bg-brand-navy text-[#fff] dark:bg-brand-cream dark:text-brand-navy'}`}>
        <Camera className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
      {touch && (
        <button type="button" onClick={() => input.current?.click()} aria-label={t('Gallery')} title={t('Gallery')} className={`${BUTTON} border border-slate-300 text-slate-800`}>
          <Images className="h-4 w-4" />
        </button>
      )}
      {children}
    </div>
  );
}

/** The team stats of a game you played, or how to add them: photos of the Box Score or by hand. */
export function GameStatsCard(props: Props) {
  const { game, myTeam } = props;
  const { t } = usePrefs();
  const [sheet, setSheet] = useState<File[] | null>(null);
  const { stats } = game;
  return (
    <section className="mb-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-3" aria-label={t('Game stats')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={TITLE}>{t('Game stats')}</h2>
        {stats && (
          <button type="button" onClick={() => setSheet([])} className="-my-2 inline-flex min-h-11 cursor-pointer items-center gap-1 text-[13px] font-semibold text-slate-700">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Edit')}
          </button>
        )}
      </div>
      {stats ? (
        <StatsTable game={game} stats={stats} myTeam={myTeam} />
      ) : (
        <>
          <p className="mt-1.5 text-[13.5px] leading-snug text-slate-600">{t('Add a photo of the Box Score of each team, and the report will tell how the game was won and who stood out.')}</p>
          <PhotoButtons label={t('Take a photo')} onFiles={setSheet}>
            <button type="button" onClick={() => setSheet([])} className={`${BUTTON} border border-slate-300 text-slate-800`}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              {t('By hand')}
            </button>
          </PhotoButtons>
        </>
      )}
      {sheet && <StatsSheet {...props} files={sheet} onClose={() => setSheet(null)} />}
    </section>
  );
}

/** The points of each quarter, one row per team. */
function Quarters({ game, myTeam }: { game: Game; myTeam: string }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const quarters = quartersOf(game.box, game.score);
  if (!quarters || !game.score) return null;
  const heads = quarters[0].map((_, i) => (i < 4 ? String(i + 1) : quarters[0].length > 5 ? `${t('OT')}${i - 3}` : t('OT')));
  return (
    <table className="mt-3 w-full border-t border-slate-100 text-[14px] tabular-nums text-slate-700">
      <caption className="sr-only">{t('Points by quarter')}</caption>
      <thead>
        <tr className="text-[12px] text-slate-500">
          <th scope="col" className="pt-2 text-left font-medium">{t('By quarter')}</th>
          {heads.map((h) => <th key={h} scope="col" className="pt-2 text-right font-medium">{h}</th>)}
          <th scope="col" className="pt-2 text-right font-medium">{t('Final')}</th>
        </tr>
      </thead>
      <tbody>
        {[myTeam, game.rival].map((id, i) => (
          <tr key={id}>
            <th scope="row" className="py-1 text-left font-semibold text-slate-900">{getLook(id)?.name ?? id}</th>
            {quarters[i].map((n, q) => <td key={q} className={`text-right ${n > quarters[1 - i][q] ? 'font-bold text-slate-900' : ''}`}>{n}</td>)}
            <td className="text-right font-extrabold text-slate-900">{game.score![i]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** «23 pts · 3 reb · 6 ast». */
function PlayerLine({ p }: { p: BoxPlayer }) {
  const { t } = usePrefs();
  return <>{[t('{n} pts', { n: p.pts }), p.reb !== undefined && t('{n} reb', { n: p.reb }), p.ast !== undefined && t('{n} ast', { n: p.ast })].filter(Boolean).join(' · ')}</>;
}

/** The best three of each team. */
function BestPlayers({ game, myTeam }: { game: Game; myTeam: string }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const players = game.box?.players;
  if (!players) return null;
  return (
    <div className="mt-3 grid grid-cols-2 gap-x-4 border-t border-slate-100 pt-2">
      {players.map((list, i) => (
        <div key={i} className="min-w-0">
          <h3 className="text-[12px] font-medium text-slate-500">{t('Best of the {team}', { team: getLook(i ? game.rival : myTeam)?.name ?? '' })}</h3>
          <ul>
            {list.filter((p) => p.name).slice(0, 3).map((p) => (
              <li key={p.name} className="mt-1.5 text-[13.5px] leading-tight">
                <span className="block font-semibold text-slate-900">{p.name}</span>
                <span className="text-[12.5px] tabular-nums text-slate-600"><PlayerLine p={p} /></span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function StatsTable({ game, stats, myTeam }: { game: Game; stats: GameStats; myTeam: string }) {
  const { rival } = game;
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const { ca, cb } = useMatchupColors(myTeam, rival);
  const team = (id: string, right?: boolean) => (
    <span className={`flex min-w-0 items-center gap-2 text-[14px] font-semibold text-slate-900 ${right ? 'flex-row-reverse' : ''}`}>
      <TeamCrest teamId={id} size="sm" />
      <span className="truncate">{getLook(id)?.name ?? id}</span>
    </span>
  );
  return (
    <>
      <div className="mt-2 flex justify-between gap-3">
        {team(myTeam)}
        {team(rival, true)}
      </div>
      <ul className="mt-1.5">
        {STAT_KEYS.filter((k) => stats[k]).map((k) => {
          const pair = statPair(stats, k);
          const best = !pair || pair[0] === pair[1] ? 0 : pair[0] > pair[1] === !STATS[k].less ? 1 : -1;
          const value = (i: 0 | 1) => {
            const text = stats[k]![i];
            const shot = STATS[k].ratio ? shotOf(text) : undefined;
            return (
              <span className={`min-w-0 tabular-nums ${i ? 'text-right' : ''} ${best === (i ? -1 : 1) ? 'font-extrabold text-slate-900' : 'font-medium text-slate-500'}`}>
                {text || '–'}
                {shot && <small className="ml-1.5 text-[12px] font-medium text-slate-500">{Math.round((shot.made / shot.tried) * 100)} %</small>}
              </span>
            );
          };
          return (
            <li key={k} className="border-t border-slate-100 py-1.5 first:border-t-0">
              <div className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-2 text-[15px]">
                {value(0)}
                <span className="text-center text-[12.5px] text-slate-600">{t(STATS[k].label)}</span>
                {value(1)}
              </div>
              {pair && pair[0] + pair[1] > 0 && (
                <div className="mt-1 flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                  <i style={{ flexGrow: pair[0], backgroundColor: ca }} />
                  <i style={{ flexGrow: pair[1], backgroundColor: cb }} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Quarters game={game} myTeam={myTeam} />
      <BestPlayers game={game} myTeam={myTeam} />
    </>
  );
}

/** One number, or made and tried for the shots: two boxes, as the number pad has no slash. */
function StatInput({ k, value, label, onChange }: { k: StatKey; value: string; label: string; onChange: (v: string) => void }) {
  const { t } = usePrefs();
  const box = 'h-10 rounded-lg border bg-white text-center text-[15px] font-semibold tabular-nums text-slate-900 focus:border-brand-orange focus:outline-none';
  const bad = value !== '' && value !== '/' && cleanStat(k, value) === undefined;
  const tone = bad ? 'border-rose-500' : 'border-slate-300';
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 3);
  const field = (v: string, aria: string, set: (v: string) => void, width: string) => (
    <input inputMode="numeric" autoComplete="off" value={v} aria-label={aria} aria-invalid={bad} placeholder="–" onFocus={(e) => e.target.select()} onChange={(e) => set(digits(e.target.value))} className={`${box} ${tone} ${width}`} />
  );
  if (!STATS[k].ratio) return field(value, label, onChange, 'w-14');
  const [made = '', tried = ''] = value.split('/');
  const join = (a: string, b: string) => onChange(a || b ? `${a}/${b}` : '');
  return (
    <span className="inline-flex items-center gap-0.5">
      {field(made, `${label} · ${t('made')}`, (v) => join(v, tried), 'w-10')}
      <span className="text-slate-400">/</span>
      {field(tried, `${label} · ${t('attempted')}`, (v) => join(made, v), 'w-10')}
    </span>
  );
}

interface Note {
  text: string;
  good?: boolean;
}

function StatsSheet({ game, myTeam, season, rosters, files, onSave, onClose }: Props & { files: File[]; onClose: () => void }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const [stats, setStats] = useState<GameStats>(game.stats ?? {});
  const [box, setBox] = useState<GameBox>(game.box ?? {});
  const [queue, setQueue] = useState(files);
  const [progress, setProgress] = useState(0);
  /** What came out of each photo. */
  const [notes, setNotes] = useState<Note[]>([]);
  const [url, setUrl] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const file = queue[0];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

  /** Puts what a Box Score says on the side of its team. Tells what is wrong with it otherwise. */
  const fill = (read: TeamBox): Note => {
    const { away, home, score, sure, quarters } = read.box;
    const name = (id: string) => getLook(id)?.name ?? id;
    if ([away, home].some((id) => id && id !== myTeam && id !== game.rival)) {
      return { text: t('That photo is from another game: {game}.', { game: [away, home].flatMap((id) => (id ? [name(id)] : [])).join(' – ') }) };
    }
    const first = away ? away === myTeam : home ? home !== myTeam : Boolean(game.away);
    const mine = first ? score : [score[1], score[0]];
    if (game.score && sure[0] && sure[1] && (mine[0] !== game.score[0] || mine[1] !== game.score[1])) {
      return { text: t('The photo is of a {a}-{b}, and this game says {score}. Check the result of the game or use another photo.', { a: mine[0]!, b: mine[1]!, score: game.score.join('-') }) };
    }
    const side = read.team === myTeam ? 0 : read.team === game.rival ? 1 : undefined;
    if (quarters) setBox((prev) => ({ ...prev, quarters: first ? quarters : [quarters[1], quarters[0]] }));
    if (side === undefined) return { text: t('Could not tell which team the table is from. Take it straighter and closer to the TV, or type the numbers below.') };
    const team = name(read.team!);
    if (!Object.keys(read.totals).length) return { text: t('The «Total» row of the {team} was not read. Scroll down to the end of the table and take the photo again.', { team }) };
    setStats((prev) => withTotals(prev, read.totals, side));
    const roster = (id: string) => (rosters[id]?.activePlayers ?? []).map((e) => e.player.name);
    const best = standouts(read.players).map((p) => ({ ...p, name: rosterName(p.name, roster(read.team!)) }));
    setBox((prev) => ({ ...prev, players: side ? [prev.players?.[0] ?? [], best] : [best, prev.players?.[1] ?? []] }));
    return { good: true, text: t('Table of the {team} read. Check the numbers.', { team }) };
  };

  useEffect(() => {
    if (!file) return;
    let alive = true;
    setProgress(0);
    setUrl(URL.createObjectURL(file));
    const on = (from: number, to: number) => (p: number) => alive && setProgress(from + p * (to - from));
    const read = async (): Promise<Note> => {
      const first = await readPhoto(file, on(0, 0.15));
      const table = looksLikeBoxScore(first.text) ? await readTeamBoxPhoto(file, namesFor(seasonTeams(season), season), on(0.15, 1), first) : null;
      if (!alive) return { text: '' };
      if (table) return fill(table);
      // Not the Box Score: any other screen with the stats of both teams.
      const other = await readStatsPhoto(file, game.score, Boolean(game.away), on(0.15, 1));
      if (!alive) return { text: '' };
      if (!other.found) return { text: t('No stats found in the photo. Take it straighter and closer to the TV, or type them below.') };
      setStats((prev) => ({ ...prev, ...other.stats }));
      return { good: other.sure, text: `${t('{n} of {total} stats read.', { n: other.found, total: STAT_KEYS.length })} ${t(other.sure ? 'The shots add up to your score. Check the rest.' : 'Check the numbers and which side each team is on.')}` };
    };
    read()
      .catch((): Note => ({ text: `${t('Could not read it')}. ${t('You can type them below.')}` }))
      .then((note) => {
        if (!alive) return;
        setNotes((prev) => [...prev, note]);
        setQueue((prev) => prev.slice(1));
      });
    return () => {
      alive = false;
    };
    // Each photo is read once, when its turn comes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const reading = Boolean(file);
  const turn = notes.length + 1;
  const addPhotos = (more: File[]) => {
    setNotes([]);
    setQueue(more);
  };
  const names = [myTeam, game.rival].map((id) => getLook(id)?.name ?? id);
  const set = (k: StatKey, i: 0 | 1, v: string) =>
    setStats((prev) => {
      const both: [string, string] = [...(prev[k] ?? ['', ''])];
      both[i] = v;
      return { ...prev, [k]: both };
    });
  const bad = STAT_KEYS.some((k) => stats[k]?.some((v) => v !== '' && cleanStat(k, v) === undefined));
  const clean = cleanStats(stats);
  // The shots have to add up to the score you noted.
  const off = ([0, 1] as const).flatMap((i) => {
    const pts = pointsOf(stats, i);
    return game.score && pts !== undefined && pts !== game.score[i] ? [{ name: names[i], pts, score: game.score[i] }] : [];
  });
  // Numbers of one team and none of the other: its photo is missing.
  const has = ([0, 1] as const).map((i) => STAT_KEYS.some((k) => stats[k]?.[i]));
  const missing = has[0] === has[1] ? undefined : names[has[0] ? 1 : 0];
  const NOTE = 'mt-2 rounded-lg px-2.5 py-1.5 text-[12.5px] leading-snug';
  const WARN = `${NOTE} bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200`;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t('Game stats')}>
      <button type="button" className="absolute inset-0 cursor-default bg-[#050a14]/55" aria-label={t('Close')} onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:max-w-md sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 px-4 pt-3">
          <h2 className="font-display text-lg font-bold text-slate-900">{t('Game stats')}</h2>
          <button type="button" onClick={onClose} className="-mr-1 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100" aria-label={t('Close')}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
          {url && <img src={url} alt={t('Your photo')} className="mt-1 max-h-44 w-full rounded-lg bg-slate-800 object-contain" />}
          {reading ? (
            <p className="flex items-center gap-2 py-6 text-[14px] text-slate-700" aria-live="polite">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {queue.length + notes.length > 1 ? t('Reading photo {n} of {total}…', { n: turn, total: queue.length + notes.length }) : t('Reading…')} {Math.round(progress * 100)}%
            </p>
          ) : (
            <>
              {notes.map((n, i) => <p key={i} className={n.good ? `${NOTE} bg-emerald-50 text-emerald-800` : WARN}>{n.text}</p>)}
              {missing && <p className={WARN}>{t('The table of the {team} is missing: change team in the Box Score and add its photo.', { team: missing })}</p>}
              <PhotoButtons label={t(missing ? 'Add the other photo' : has[0] ? 'Another photo' : 'Take a photo')} quiet={has[0] && !missing} onFiles={addPhotos} />
              <div className="sticky top-0 z-10 grid grid-cols-[92px_1fr_92px] items-center gap-1 bg-white py-2 text-[13px] font-bold text-slate-900">
                <span className="truncate text-center">{names[0]}</span>
                <button type="button" onClick={() => {
                  setStats(swapSides(stats));
                  setBox(swapBox(box));
                }} className="mx-auto inline-flex min-h-9 cursor-pointer items-center gap-1 px-2 text-[12.5px] font-semibold text-slate-600 hover:text-slate-900">
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Swap sides')}
                </button>
                <span className="truncate text-center">{names[1]}</span>
              </div>
              <ul>
                {STAT_KEYS.map((k) => (
                  <li key={k} className="grid grid-cols-[92px_1fr_92px] items-center gap-1 border-t border-slate-100 py-1">
                    <span className="text-center"><StatInput k={k} value={stats[k]?.[0] ?? ''} label={`${t(STATS[k].label)} · ${names[0]}`} onChange={(v) => set(k, 0, v)} /></span>
                    <span className="text-center text-[13px] leading-tight text-slate-700">{t(STATS[k].label)}</span>
                    <span className="text-center"><StatInput k={k} value={stats[k]?.[1] ?? ''} label={`${t(STATS[k].label)} · ${names[1]}`} onChange={(v) => set(k, 1, v)} /></span>
                  </li>
                ))}
              </ul>
              {off.map((o) => (
                <p key={o.name} className={`${WARN} flex items-start gap-1.5`}>
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {t('The shots of the {team} add up to {pts} points, and your score says {score}.', { team: o.name, pts: o.pts, score: o.score })}
                </p>
              ))}
              {box.players?.some((x) => x.length) && (
                <div className="mt-3 border-t border-slate-200 pt-2">
                  <h3 className="text-[13px] font-bold text-slate-900">{t('Who stood out')}</h3>
                  {box.players.map((list, i) => (
                    <ul key={i} aria-label={names[i]}>
                      {list.length > 0 && <li className="mt-2 text-[12.5px] text-slate-500">{names[i]}</li>}
                      {list.map((p, j) => (
                        <li key={j} className="mt-1.5 flex items-center gap-2 text-[12.5px] tabular-nums text-slate-600">
                          <input
                            value={p.name}
                            placeholder={t('Name')}
                            autoComplete="off"
                            aria-label={`${t('Player name')} · ${names[i]} · ${p.pts}`}
                            onChange={(e) => {
                              const next = box.players!.map((l, k) => (k === i ? l.map((q, m) => (m === j ? { ...q, name: e.target.value } : q)) : l)) as [BoxPlayer[], BoxPlayer[]];
                              setBox({ ...box, players: next });
                            }}
                            className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 text-[14px] font-semibold text-slate-900 focus:border-brand-orange focus:outline-none"
                          />
                          <span className="w-[136px] shrink-0"><PlayerLine p={p} /></span>
                        </li>
                      ))}
                    </ul>
                  ))}
                  <p className="mt-1.5 text-[12px] leading-snug text-slate-500">{t('Correct a name if it is not well read. Without a name, the report does not mention that player.')}</p>
                </div>
              )}
              <p className="mt-2 text-[12px] leading-snug text-slate-500">{t('Leave empty what the game does not show. The photo is read on your device and is neither saved nor sent.')}</p>
            </>
          )}
        </div>
        <div className="flex gap-2 border-t border-slate-200 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {game.stats && (
            <button
              type="button"
              onClick={() => {
                if (!confirmDelete) return setConfirmDelete(true);
                onSave(null);
                onClose();
              }}
              className={`${BUTTON} border ${confirmDelete ? 'border-rose-600 bg-rose-600 text-[#fff]' : 'border-slate-200 text-rose-700 dark:text-rose-300'}`}
            >
              {t(confirmDelete ? 'Yes, delete' : 'Delete')}
            </button>
          )}
          <button
            type="button"
            disabled={reading || bad || !clean}
            onClick={() => {
              onSave(clean ?? null, cleanBox(box));
              onClose();
            }}
            className={`${BUTTON} flex-1 bg-brand-navy text-[#fff] disabled:cursor-default disabled:opacity-40 dark:bg-brand-cream dark:text-brand-navy`}
          >
            {t('Save')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
