import { AlertTriangle, ArrowLeftRight, Camera, Images, Loader2, Pencil, X } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePrefs } from '../i18n/PreferencesContext';
import { useTouch } from '../hooks/useTouch';
import { useTeamLook } from '../teamLook';
import type { Game } from '../utils/gameDay';
import { cleanStat, cleanStats, type GameStats, pointsOf, readStatsPhoto, shotOf, STAT_KEYS, type StatKey, statPair, STATS, swapSides } from '../utils/gameStats';
import { useMatchupColors } from './GameDay';
import { TeamCrest } from './TeamCrest';

const TITLE = 'font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500';
const BUTTON = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-[13.5px] font-semibold';

interface Props {
  game: Game;
  myTeam: string;
  onSave: (stats: GameStats | null) => void;
}

/** The team stats of a game you played, or how to add them: a photo of the game's screen or by hand. */
export function GameStatsCard({ game, myTeam, onSave }: Props) {
  const { t } = usePrefs();
  const touch = useTouch();
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [sheet, setSheet] = useState<{ file?: File } | null>(null);
  const { stats } = game;
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setSheet({ file });
  };
  return (
    <section className="mb-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-3" aria-label={t('Game stats')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={TITLE}>{t('Game stats')}</h2>
        {stats && (
          <button type="button" onClick={() => setSheet({})} className="-my-2 inline-flex min-h-11 cursor-pointer items-center gap-1 text-[13px] font-semibold text-slate-700">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Edit')}
          </button>
        )}
      </div>
      {stats ? (
        <StatsTable stats={stats} myTeam={myTeam} rival={game.rival} />
      ) : (
        <>
          <p className="mt-1.5 text-[13.5px] leading-snug text-slate-600">{t('Add the team stats from the end of the game, and the report will tell how it was won.')}</p>
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={onFile} />
          <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
          <div className="mt-2.5 flex gap-2">
            {/* On a phone or tablet the camera opens straight away; on a PC, the files. */}
            <button type="button" onClick={() => (touch ? camera : input).current?.click()} className={`${BUTTON} flex-1 bg-brand-navy text-[#fff] dark:bg-brand-cream dark:text-brand-navy`}>
              <Camera className="h-4 w-4" aria-hidden="true" />
              {t('Take a photo')}
            </button>
            {touch && (
              <button type="button" onClick={() => input.current?.click()} aria-label={t('Gallery')} title={t('Gallery')} className={`${BUTTON} border border-slate-300 text-slate-800`}>
                <Images className="h-4 w-4" />
              </button>
            )}
            <button type="button" onClick={() => setSheet({})} className={`${BUTTON} border border-slate-300 text-slate-800`}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              {t('By hand')}
            </button>
          </div>
        </>
      )}
      {sheet && <StatsSheet game={game} myTeam={myTeam} file={sheet.file} onSave={onSave} onClose={() => setSheet(null)} />}
    </section>
  );
}

function StatsTable({ stats, myTeam, rival }: { stats: GameStats; myTeam: string; rival: string }) {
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

function StatsSheet({ game, myTeam, file, onSave, onClose }: Props & { file?: File; onClose: () => void }) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const [stats, setStats] = useState<GameStats>(game.stats ?? {});
  const [reading, setReading] = useState<number | null>(file ? 0 : null);
  const [result, setResult] = useState<{ found: number; sure: boolean } | 'error' | null>(null);
  const [url, setUrl] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    if (!file) return;
    let alive = true;
    const src = URL.createObjectURL(file);
    setUrl(src);
    readStatsPhoto(file, game.score, Boolean(game.away), (p) => alive && setReading(p))
      .then((read) => {
        if (!alive) return;
        setStats(read.stats);
        setResult({ found: read.found, sure: read.sure });
      })
      .catch(() => alive && setResult('error'))
      .finally(() => alive && setReading(null));
    return () => {
      alive = false;
      URL.revokeObjectURL(src);
    };
    // The photo is read once, when the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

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
          {reading !== null ? (
            <p className="flex items-center gap-2 py-6 text-[14px] text-slate-700" aria-live="polite">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t('Reading…')} {Math.round(reading * 100)}%
            </p>
          ) : (
            <>
              {result === 'error' && <p className={WARN}>{t('Could not read it')}. {t('You can type them below.')}</p>}
              {result && result !== 'error' && (result.found === 0
                ? <p className={WARN}>{t('No stats found in the photo. Take it straighter and closer to the TV, or type them below.')}</p>
                : <p className={result.sure ? `${NOTE} bg-emerald-50 text-emerald-800` : WARN}>
                    {t('{n} of {total} stats read.', { n: result.found, total: STAT_KEYS.length })}{' '}
                    {t(result.sure ? 'The shots add up to your score. Check the rest.' : 'Check the numbers and which side each team is on.')}
                  </p>)}
              <div className="sticky top-0 z-10 grid grid-cols-[92px_1fr_92px] items-center gap-1 bg-white py-2 text-[13px] font-bold text-slate-900">
                <span className="truncate text-center">{names[0]}</span>
                <button type="button" onClick={() => setStats(swapSides(stats))} className="mx-auto inline-flex min-h-9 cursor-pointer items-center gap-1 px-2 text-[12.5px] font-semibold text-slate-600 hover:text-slate-900">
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
            disabled={reading !== null || bad || !clean}
            onClick={() => {
              onSave(clean ?? null);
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
