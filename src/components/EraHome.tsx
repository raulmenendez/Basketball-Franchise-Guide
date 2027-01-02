import { CheckCircle2, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { type CoverAction, CoverHero, CoverTile, CoverTiles } from './CoverArt';
import { EraArt } from './EraArt';
import { ResetEraDialog } from './ResetEraDialog';
import type { ActiveTab } from './TopBar';
import { ERA_DATASETS, EraId } from '../data/eras';
import { usePrefs } from '../i18n/PreferencesContext';
import { resolveIdentity } from '../teamLook';
import type { SeasonId } from '../types/nba';
import { UNOFFICIAL_NOTICE } from '../pwaUpdate';
import { notedGamesOf, totalRecord, typedRecordOf } from '../utils/gameDay';
import { notedResults, standingsNow } from '../utils/standings';
import { openSources } from './SourcesDialog';

/** Every MyNBA era in NBA 2K (eras debuted in 2K23; later editions added more), in chronological order. */
type HomeEra = { id: EraId; start: string; name: string; from: string; to: string };

const HOME_ERAS: HomeEra[] = [
  { id: 'magic', start: '1983–84', name: 'Magic vs. Bird', from: '#5b3a8c', to: '#2e1d4d' },
  { id: 'jordan', start: '1991–92', name: 'Jordan Era', from: '#c8102e', to: '#3a0a12' },
  { id: 'kobe', start: '2002–03', name: 'Kobe Era', from: '#4b2a7b', to: '#1b1030' },
  { id: 'lebron', start: '2010–11', name: 'LeBron Era', from: '#8a1c3c', to: '#2a0a14' },
  { id: 'steph', start: '2016–17', name: 'Steph Era', from: '#1d4fa0', to: '#0b1e45' },
  { id: 'modern', start: '2026–27', name: 'Current Season', from: '#1f8a8a', to: '#0b2e33' },
];

type Save = {
  /** Season as shown ("1993–94"). */
  season: string;
  done: number;
  /** Day the MyNBA save is on in the active season (YYYY-MM-DD), if set in the Agenda. */
  day?: string;
  /** Team the player runs in this era, if chosen. */
  team?: string;
  /** Its W-L this season ("18-11"), as the standings or the games noted tell it. */
  record?: string;
};

/** Your team's W-L: the one of your standings, or the games you noted. */
function recordNow(era: EraId, team: string, season: SeasonId): string | undefined {
  const row = standingsNow(era, season)[team];
  const results = Object.values(notedResults(notedGamesOf(era, team), team, season));
  const w = results.filter(([, r]) => r === 'W').length;
  const wl = row && row.w + row.l > 0 ? row : totalRecord(typedRecordOf(era, team, season), { w, l: results.length - w });
  return wl.w + wl.l > 0 ? `${wl.w}-${wl.l}` : undefined;
}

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
    const teamId = localStorage.getItem(`ui-my-team-${id}`);
    const team = teamId ? resolveIdentity(teamId, season, false, ERA_DATASETS[id])?.name : undefined;
    return {
      season: season.replace('-', '–'),
      done: count(s.decisions) + count(s.retirementDecisions) + count(s.signingDecisions),
      day,
      team,
      record: teamId ? recordNow(id, teamId, season) : undefined,
    };
  } catch {
    return null;
  }
}

/** A save counts as "in progress" once something was done in it: a move, a day or a team. */
const inProgress = (save: Save | null): save is Save => !!save && (save.done > 0 || !!save.day || !!save.team);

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
  const { t, lang } = usePrefs();
  // Era whose reset is being confirmed.
  const [confirmReset, setConfirmReset] = useState<EraId | null>(null);
  const [hiddenNotice, setHiddenNotice] = useState(0);
  const notice = resetNotice && resetNotice.n !== hiddenNotice ? resetNotice : null;

  const eras = HOME_ERAS.map((era) => {
    const save = readSave(era.id);
    // A season never splits in two lines
    return { ...era, start: era.start.replace('–', '\u2060–\u2060'), name: t(era.name), save: inProgress(save) ? save : null };
  });
  // In large: the era you were in, else one in progress, else the one to start with.
  const last = eras.find((e) => e.id === eraId) ?? eras[0];
  const main = last.save ? last : (eras.find((e) => e.save) ?? last);
  const save = main.save;
  const dayOf = (s: Save) =>
    s.day
      ? new Date(`${s.day}T12:00:00`).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '')
      : s.season;
  const moves = (n: number) => (n === 1 ? t('1 move done') : t('{n} moves done', { n }));
  const label = (e: (typeof eras)[number]) => [t('Enter {era}', { era: e.name }), ...(e.save ? [t('In progress'), e.save.team, dayOf(e.save)] : [])].filter(Boolean).join(' · ');
  const actions = (e: (typeof eras)[number]): CoverAction[] => [
    { label: t('Set up {era}', { era: e.name }), icon: <SlidersHorizontal size={19} aria-hidden="true" />, onClick: () => onEnter(e.id, 'timeline') },
    ...(e.save ? [{ label: t('Reset {era}', { era: e.name }), icon: <RotateCcw size={19} aria-hidden="true" />, onClick: () => setConfirmReset(e.id), danger: true }] : []),
  ];
  const facts = save
    ? [
        { value: dayOf(save), label: save.day ? t('Day of your save') : t('Season') },
        ...(save.record ? [{ value: save.record, label: t('Record') }] : []),
      ]
    : [];

  const about = (
    <p className="text-base leading-relaxed text-slate-900 max-w-[680px]">
      {t('It tells you which trades, signings, retirements and drafts to make each season so your MyNBA Era follows real NBA history.')}
    </p>
  );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="h-1 retro-stripes" aria-hidden="true" />
      <div className="max-w-[1040px] mx-auto px-4 sm:px-8 pt-4 sm:pt-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3">
          <AppIcon className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl shadow-sm" />
          <div>
            <h1 className="font-condensed text-[28px] sm:text-[32px] font-extrabold uppercase leading-none">Hoops Era</h1>
            <p className="text-[15px] text-slate-700">{t('Basketball Guide')}</p>
          </div>
        </div>

        {/* New here: what the app does comes first */}
        {!save && (
          <section className="mt-4">
            <h2 className="ui-title mb-2">{t('Simulate your league the way it really happened')}</h2>
            {about}
          </section>
        )}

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

        <div className="mt-4">
          <CoverHero
            title={main.name}
            sub={save ? (save.team ?? moves(save.done)) : main.id === 'modern' ? main.start : t('Starts in {season}', { season: main.start })}
            from={main.from}
            to={main.to}
            art={<EraArt id={main.id} />}
            pill={save ? t('Your save') : t('Start here')}
            facts={facts}
            go={save ? t('Continue') : t('Enter')}
            label={label(main)}
            onOpen={() => onEnter(main.id)}
            actions={actions(main).reverse()}
          />
        </div>

        <h2 className="ui-title mt-6 mb-3 !text-[27px]">{t('Other eras')}</h2>
        <CoverTiles>
          {eras.filter((e) => e !== main).map((e) => (
            <CoverTile
              key={e.id}
              title={e.name}
              sub={e.save ? [e.save.team, dayOf(e.save)].filter((x): x is string => !!x) : [e.id === 'modern' ? e.start : t('Since {season}', { season: e.start })]}
              from={e.from}
              to={e.to}
              art={<EraArt id={e.id} />}
              pill={e.save ? t('In progress') : undefined}
              label={label(e)}
              onOpen={() => onEnter(e.id)}
              actions={actions(e)}
            />
          ))}
        </CoverTiles>

        <div className="mt-5 space-y-3">
          <p className="flex items-start gap-2 text-base leading-snug text-slate-900">
            <SlidersHorizontal className="w-5 h-5 shrink-0" aria-hidden="true" />
            {t('Tap the settings icon to set up that era in your save.')}
          </p>
          {save && about}
        </div>

        <p className="mt-4 text-[13px] leading-normal text-slate-600">
          {t(UNOFFICIAL_NOTICE)}
        </p>
        <div>
          <button type="button" onClick={openSources} className="min-h-10 text-[15px] font-medium text-slate-700 underline decoration-dotted underline-offset-2 hover:text-slate-900 cursor-pointer">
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
