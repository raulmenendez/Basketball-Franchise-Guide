import { ArrowRight, CheckCircle2, Lock, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { ResetEraDialog } from './ResetEraDialog';
import type { ActiveTab } from './TopBar';
import { ERA_DATASETS, EraId } from '../data/eras';
import { usePrefs } from '../i18n/PreferencesContext';
import { resolveIdentity } from '../teamLook';
import type { SeasonId } from '../types/nba';
import { UNOFFICIAL_NOTICE } from '../pwaUpdate';
import { openSources } from './SourcesDialog';

/** Every MyNBA era in NBA 2K (eras debuted in 2K23; later editions added more), in chronological order. */
type HomeEra = {
  key: string;
  id?: EraId; // set when the app has data for it
  year: string;
  start: string;
  name: string;
  from: string;
  to: string;
};

const HOME_ERAS: HomeEra[] = [
  { key: 'magic', id: 'magic', year: '1983', start: '1983–84', name: 'Magic vs. Bird', from: '#5b3a8c', to: '#2e1d4d' },
  { key: 'jordan', id: 'jordan', year: '1991', start: '1991–92', name: 'Jordan Era', from: '#c8102e', to: '#3a0a12' },
  { key: 'kobe', id: 'kobe', year: '2002', start: '2002–03', name: 'Kobe Era', from: '#4b2a7b', to: '#1b1030' },
  { key: 'lebron', id: 'lebron', year: '2010', start: '2010–11', name: 'LeBron Era', from: '#8a1c3c', to: '#2a0a14' },
  { key: 'steph', id: 'steph', year: '2016', start: '2016–17', name: 'Steph Era', from: '#1d4fa0', to: '#0b1e45' },
  { key: 'modern', id: 'modern', year: '2026', start: '', name: 'Current Season', from: '#1f8a8a', to: '#0b2e33' },
];

type Status = 'ready' | 'partial' | 'locked';

function statusOf(era: HomeEra): Status {
  if (!era.id) return 'locked';
  return ERA_DATASETS[era.id].meta.readySeasons === 'all' ? 'ready' : 'partial';
}

type Save = {
  /** Season as shown ("1993–94"). */
  season: string;
  done: number;
  /** Day the MyNBA save is on in the active season (YYYY-MM-DD), if set in the Agenda. */
  day?: string;
  /** Team the player runs in this era, if chosen. */
  team?: { abbr: string; name: string; primary: string; secondary: string };
};

/** Reads an era's saved ledger without mounting the app. */
function readSave(id: EraId): Save | null {
  try {
    const raw = localStorage.getItem(ERA_DATASETS[id].meta.storageKey);
    if (!raw) return null;
    const s = JSON.parse(raw);
    const count = (m: unknown) =>
      m && typeof m === 'object' ? Object.values(m as Record<string, unknown>).filter((v) => v === 'executed').length : 0;
    const season: SeasonId = typeof s.activeSeason === 'string' ? s.activeSeason : ERA_DATASETS[id].meta.startSeason;
    const day = s.agendaDates && typeof s.agendaDates[season] === 'string' ? (s.agendaDates[season] as string) : undefined;
    let team: Save['team'];
    const teamId = localStorage.getItem(`ui-my-team-${id}`);
    if (teamId) {
      const look = resolveIdentity(teamId, season, false, ERA_DATASETS[id]);
      if (look) team = { abbr: look.abbr, name: look.name, primary: look.primary, secondary: look.secondary };
    }
    return {
      season: season.replace('-', '–'),
      done: count(s.decisions) + count(s.retirementDecisions) + count(s.signingDecisions),
      day,
      team,
    };
  } catch {
    return null;
  }
}

/** A save counts as "in progress" once something was done in it: a move, a day or a team. */
const inProgress = (save: Save | null): save is Save => !!save && (save.done > 0 || !!save.day || !!save.team);

function EraTile({
  era,
  current,
  save,
  onEnter,
  onSetup,
  onReset,
}: {
  era: HomeEra;
  current: boolean;
  save: Save | null;
  onEnter: (id: EraId) => void;
  onSetup: (id: EraId) => void;
  onReset: (id: EraId) => void;
}) {
  const { t, lang } = usePrefs();
  const status = statusOf(era);
  const locked = status === 'locked';
  const playing = !locked && inProgress(save) ? save : null;
  const dayLabel = playing?.day
    ? new Date(`${playing.day}T12:00:00`)
        .toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' })
        .replace('.', '')
    : null;
  const pill = 'rounded-full px-2 py-0.5 font-condensed text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.1em]';
  const badge = playing ? (
    <span className={`${pill} bg-[#fff] text-brand-navy inline-flex items-center gap-1`}>
      <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a] animate-pulse motion-reduce:animate-none" aria-hidden="true" />
      {t('In progress')}
    </span>
  ) : status === 'ready' ? (
      <span className={`${pill} bg-brand-orange text-[#fff]`}>{t('Available')}</span>
    ) : status === 'partial' ? (
      <span className={`${pill} bg-[#f2b632] text-brand-navy`}>{t('Partial')}</span>
    ) : (
      <span className={`${pill} bg-[#fffdf8]/90 text-brand-navy inline-flex items-center gap-1`}>
        <Lock className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">{t('Coming soon')}</span>
      </span>
    );

  const name = t(era.name);

  return (
    <div
      style={{ backgroundImage: `linear-gradient(150deg, ${era.from}, ${era.to})` }}
      className={`group relative overflow-hidden rounded-2xl p-3 sm:p-4 text-left text-[#fff] min-h-[132px] sm:min-h-[200px] flex flex-col justify-between transition has-[>button:first-of-type:focus-visible]:outline-3 has-[>button:first-of-type:focus-visible]:outline-offset-2 has-[>button:first-of-type:focus-visible]:outline-brand-orange ${
        locked ? 'grayscale-[.85] opacity-55' : 'hover:-translate-y-0.5 hover:shadow-lg'
      } ${current ? 'outline-3 outline-offset-2 outline-brand-orange' : ''}`}
    >
      {/* Whole tile enters the era; the gear on top opens its Era Setup. */}
      <button
        type="button"
        disabled={locked}
        aria-disabled={locked}
        aria-current={current ? 'true' : undefined}
        aria-label={
          locked
            ? `${name} · ${t('Coming soon')}`
            : playing
              ? [t('Enter {era}', { era: name }), t('In progress'), playing.team && `${playing.team.name}`, dayLabel ?? playing.season]
                  .filter(Boolean)
                  .join(' · ')
              : t('Enter {era}', { era: name })
        }
        onClick={() => era.id && onEnter(era.id)}
        className={`absolute inset-0 z-0 rounded-2xl focus:outline-none ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      />
      <span
        className="pointer-events-none absolute -right-5 -bottom-8 w-28 h-28 sm:w-36 sm:h-36 rounded-full border-[14px] border-[#fff]/10"
        aria-hidden="true"
      />
      <span className="pointer-events-none relative flex items-start justify-end" aria-hidden="true">
        <span className="shrink-0">{badge}</span>
      </span>
      {/* Era in progress: start its simulation over (asks first). */}
      {playing && era.id && (
        <button
          type="button"
          onClick={() => onReset(era.id as EraId)}
          aria-label={t('Reset {era}', { era: name })}
          title={t('Reset {era}', { era: name })}
          className="absolute z-10 left-2 top-2 sm:left-3 sm:top-3 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#fff]/15 border border-[#fff]/35 text-[#fff] backdrop-blur-sm hover:bg-[#b91c1c] hover:border-[#fff]/60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff]"
        >
          <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      )}
      <span className="pointer-events-none relative block whitespace-nowrap" aria-hidden="true">
        <span className="block font-condensed text-[40px] sm:text-5xl font-extrabold leading-[0.9] tabular-nums">{era.year}</span>
        {/* A long name without a start line (Current Season) wraps beside the setup button instead. */}
        <span
          className={`block font-display text-[15px] sm:text-lg font-bold mt-0.5 ${
            era.start ? '' : 'whitespace-normal pr-9 sm:pr-11 leading-tight'
          }`}
        >
          {name}
        </span>
        {playing ? (
          <span className="mt-1 pr-8 sm:pr-10 flex items-center gap-1.5 min-w-0 font-condensed text-[10.5px] sm:text-xs font-semibold uppercase tracking-[0.06em]">
            {playing.team && (
              <span
                className="shrink-0 inline-flex items-center justify-center rounded px-1 h-[18px] sm:h-5 font-mono text-[9.5px] sm:text-[10.5px] font-bold tracking-tight text-[#fff]"
                style={{ backgroundColor: playing.team.primary, boxShadow: `inset 0 -2px 0 ${playing.team.secondary}, 0 0 0 1px rgb(255 255 255 / .35)` }}
              >
                {playing.team.abbr}
              </span>
            )}
            <span className="truncate">
              {playing.team && <span className="max-[359px]:hidden sm:inline">{playing.team.name} · </span>}
              {dayLabel ?? playing.season}
            </span>
          </span>
        ) : era.start ? (
          <span className="block font-condensed text-[10.5px] sm:text-xs font-semibold uppercase tracking-[0.1em] opacity-75">
            <span className="max-[359px]:hidden">{t('Starts in')} </span>
            {era.start}
          </span>
        ) : null}
      </span>
      {!locked && era.id && (
        <button
          type="button"
          onClick={() => onSetup(era.id as EraId)}
          aria-label={t('Set up {era}', { era: name })}
          title={t('Set up {era}', { era: name })}
          className="absolute z-10 right-2 bottom-2 sm:right-3 sm:bottom-3 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#fff]/15 border border-[#fff]/35 text-[#fff] backdrop-blur-sm hover:bg-[#fff]/30 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      )}
    </div>
  );
}

/** The app icon (ball + arrow), the same one shown in the header once inside an era. */
function AppIcon({ className = '' }: { className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className={`shrink-0 ${className}`} />;
}

export function EraHome({
  eraId,
  onEnter,
  onReset,
  resetNotice,
}: {
  eraId: EraId;
  onEnter: (id: EraId, tab?: ActiveTab) => void;
  onReset: (id: EraId) => void;
  resetNotice?: { id: EraId; n: number } | null;
}) {
  const { t } = usePrefs();
  // Era whose reset is being confirmed.
  const [confirmReset, setConfirmReset] = useState<EraId | null>(null);
  const [hiddenNotice, setHiddenNotice] = useState(0);
  const notice = resetNotice && resetNotice.n !== hiddenNotice ? resetNotice : null;
  const save = readSave(eraId);
  const eraName = t(ERA_DATASETS[eraId].meta.name);
  const available = HOME_ERAS.filter((e) => statusOf(e) !== 'locked').length;

  const continueTitle = save
    ? t('{era} · season {season}', { era: eraName, season: save.season })
    : t('Start with the {era}', { era: eraName });
  const continueSub = save
    ? save.done === 1 ? t('1 move done') : t('{n} moves done', { n: save.done })
    : t('Your progress is saved on this device.');

  const tiles = HOME_ERAS.map((e) => (
    <EraTile key={e.key} era={e} current={e.id === eraId} save={e.id ? readSave(e.id) : null} onEnter={(id) => onEnter(id)} onSetup={(id) => onEnter(id, 'timeline')} onReset={setConfirmReset} />
  ));

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="h-1 retro-stripes" aria-hidden="true" />
      <div className="max-w-[1040px] mx-auto px-4 sm:px-8 pt-5 sm:pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {/* Brand (phones; on larger screens the emblem sits in the middle of the grid) */}
        <div className="flex items-center gap-3.5 sm:hidden">
          <AppIcon className="w-16 h-16 rounded-2xl shadow-sm" />
          <div className="leading-tight">
            <div className="font-condensed text-sm font-bold tracking-[0.12em] text-brand-orange">{t('Basketball Franchise Guide')}</div>
            <div className="font-display text-xl font-bold tracking-tight">Hoops Era</div>
          </div>
        </div>

        <section className="mt-4 sm:mt-0 max-w-[680px]">
          <div className="hidden sm:block font-condensed text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">
            Hoops Era · {t('Basketball Franchise Guide')}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight mt-1">
            {t('Simulate your league the way it really happened')}
          </h1>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-600">
            {t('It tells you which trades, signings, retirements and drafts to make each season so your MyNBA Era follows real NBA history.')}
          </p>
          <ul className="mt-3 flex flex-nowrap gap-[clamp(3px,1vw,6px)] text-[clamp(10px,2.75vw,12px)] text-slate-600 whitespace-nowrap">
            {[
              ['🔁', 'Trades'],
              ['👋', 'Retirements'],
              ['✍️', 'Signings'],
              ['📊', 'Reality %'],
            ].map(([icon, label]) => (
              <li key={label} className="rounded-full bg-white border border-slate-200 px-[clamp(6px,1.7vw,10px)] py-1">
                <span aria-hidden="true" className="max-[359px]:hidden">{icon} </span>{t(label)}
              </li>
            ))}
          </ul>
        </section>

        {notice && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span className="flex-1">
              {t('{era} reset. Start a new simulation when you like.', { era: t(ERA_DATASETS[notice.id].meta.name) })}
            </span>
            <button
              type="button"
              onClick={() => setHiddenNotice(notice.n)}
              aria-label={t('Close')}
              className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full hover:bg-emerald-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between mt-6 mb-2.5 font-condensed text-[13px] font-bold uppercase tracking-[0.14em] text-slate-500">
          <h2>{t('Choose your era')}</h2>
          <span>{t('{n} of {total} available', { n: available, total: HOME_ERAS.length })}</span>
        </div>

        <p className="-mt-1 mb-2.5 flex items-center gap-1.5 text-xs text-slate-500">
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {t('Tap the settings icon to set up that era in your save.')}
        </p>

        {/* Phones: 2 columns */}
        <div className="grid grid-cols-2 gap-2.5 sm:hidden">{tiles}</div>

        {/* Tablet and up: 3×3 with the emblem in the middle */}
        <div className="hidden sm:grid grid-cols-3 gap-3.5">
          {tiles.slice(0, 4)}
          <div className="flex flex-col items-center justify-center rounded-2xl bg-white border border-slate-200 p-3">
            <AppIcon className="w-32 h-32 lg:w-36 lg:h-36 rounded-[28px] shadow-sm" />
            <div className="mt-3 font-condensed text-[13px] font-bold uppercase tracking-[0.14em] text-slate-500">
              {t('6 eras · 42 seasons')}
            </div>
          </div>
          {tiles.slice(4)}
          <div className="col-span-2 flex flex-col justify-center gap-2 rounded-2xl bg-brand-navy text-brand-cream dark:bg-brand-navy-deep dark:border dark:border-slate-200 p-5">
            <div className="font-condensed text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">
              {save ? t('Your save') : t('Get started')}
            </div>
            <div className="font-display text-xl lg:text-2xl font-bold tracking-tight">{continueTitle}</div>
            <div className="text-sm opacity-80">{continueSub}</div>
            <button
              type="button"
              onClick={() => onEnter(eraId)}
              className="self-start mt-1 inline-flex items-center gap-2 rounded-xl bg-brand-orange text-[#fff] font-display font-bold px-5 py-3 cursor-pointer hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cream"
            >
              {save ? t('Continue') : t('Enter')}
              <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Phones: continue button */}
        <button
          type="button"
          onClick={() => onEnter(eraId)}
          className="sm:hidden mt-4 w-full flex items-center justify-center gap-2 rounded-2xl bg-brand-navy text-brand-cream dark:bg-brand-orange dark:text-brand-navy px-4 py-3.5 font-display font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
        >
          <span className="whitespace-nowrap">{save ? t('Continue · {era}', { era: eraName }) : t('Start with the {era}', { era: eraName })}</span>
          {save && <span className="max-[359px]:hidden font-sans text-xs font-medium opacity-75 tabular-nums whitespace-nowrap">{save.season}</span>}
          <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.5} />
        </button>

        <p className="mt-4 text-center text-[11px] text-slate-500">
          {t(UNOFFICIAL_NOTICE)}
        </p>
        <div className="text-center">
          <button type="button" onClick={openSources} className="min-h-10 px-3 text-xs font-medium text-slate-600 underline decoration-dotted underline-offset-2 hover:text-slate-900 cursor-pointer">
            {t('Sources and licenses')}
          </button>
        </div>
        {confirmReset && (
          <ResetEraDialog
            eraName={t(ERA_DATASETS[confirmReset].meta.name)}
            startLabel={ERA_DATASETS[confirmReset].meta.startLabel}
            onCancel={() => setConfirmReset(null)}
            onConfirm={() => {
              const id = confirmReset;
              setConfirmReset(null);
              onReset(id);
            }}
          />
        )}
      </div>
    </main>
  );
}
