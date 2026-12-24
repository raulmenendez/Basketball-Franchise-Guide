import { ArrowRight, ChevronDown, ExternalLink, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { markRumorsSeen, readRumors, refreshRumors, Rumor, RumorKind, RumorList, tradeForRumor, unseenRumorIds } from '../data/modern/rumors';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { resolveIdentity } from '../teamLook';
import { useStickyState } from '../hooks/useStickyState';
import { SeasonId } from '../types/nba';
import { isRegionFilter, matchesTeamFilter, REGION_FILTERS, RegionFilter, regionName } from '../utils/region';
import { RegionOptions } from './FilterBar';

const SCOPES = ['all', 'mine', ...REGION_FILTERS] as const;

const KIND_LABEL: Record<RumorKind, string> = {
  trade: 'Trade talk',
  signing: 'Contract',
  injury: 'Injury',
  other: 'Rumor',
};
const KIND_STYLE: Record<RumorKind, string> = {
  trade: 'bg-amber-100 text-amber-800',
  signing: 'bg-sky-100 text-sky-800',
  injury: 'bg-rose-100 text-rose-800',
  other: 'bg-slate-100 text-slate-700',
};

function useRelativeTime() {
  const { lang } = usePrefs();
  return useMemo(() => {
    const rtf = new Intl.RelativeTimeFormat(lang === 'es' ? 'es-ES' : 'en-US', { numeric: 'auto' });
    return (iso: string) => {
      const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
      if (mins < 60) return rtf.format(-Math.max(mins, 1), 'minute');
      const hours = Math.round(mins / 60);
      if (hours < 24) return rtf.format(-hours, 'hour');
      return rtf.format(-Math.round(hours / 24), 'day');
    };
  }, [lang]);
}

interface RumorsViewProps {
  season: SeasonId;
  /** Opens the real trade a rumor turned into (in «Done»), searching for that player. */
  onOpenTrade: (playerName: string) => void;
}

/** Traspasos → Rumores (Modern Era): what the real NBA is talking about, with links to the source. */
export function RumorsView({ season, onOpenTrade }: RumorsViewProps) {
  const { t } = usePrefs();
  const { teamId: myTeam, openPicker } = useMyTeam();
  const ago = useRelativeTime();
  const [list, setList] = useState<RumorList | null>(readRumors);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // «Whole league», «My team» (the team you run in your save) or a conference or division; remembered between visits.
  const [scopePick, setScope] = useStickyState<'all' | 'mine' | RegionFilter>('ui-rumors-scope', 'all', SCOPES);
  const scope = scopePick === 'mine' && !myTeam ? 'all' : scopePick;
  const region = isRegionFilter(scope) ? scope : null;
  const [tradesOnly, setTradesOnly] = useState(false);
  // Headlines that were new when this tab opened: they keep their «New» mark while you are here,
  // and are remembered as seen right away (so the counters go back to zero).
  const [fresh, setFresh] = useState<Set<string>>(() => unseenRumorIds(list));

  const load = (force = false) => {
    setLoading(true);
    refreshRumors(force).then((r) => {
      setLoading(false);
      if (r) {
        const unseen = unseenRumorIds(r);
        setFresh((prev) => new Set([...prev, ...unseen]));
        setList(r);
        setFailed(false);
        markRumorsSeen(r);
      } else setFailed(true);
    });
  };
  useEffect(() => {
    if (list) markRumorsSeen(list);
    load();
  }, []);

  const items = useMemo(() => {
    return (list?.items ?? []).filter((r) => {
      if (r.kind === 'injury') return false; // injury reports are not shown (older lists may hold some)
      if (scope === 'mine' && myTeam && !r.teams.includes(myTeam)) return false;
      if (region && !matchesTeamFilter(region, r.teams, season)) return false;
      if (tradesOnly && r.kind !== 'trade') return false;
      return true;
    });
  }, [list, scope, region, season, myTeam, tradesOnly]);

  const color = (teamId: string) => resolveIdentity(teamId, season)?.primary ?? '#94a3b8';
  const chip = (on: boolean) =>
    `px-3 py-1.5 min-h-9 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
      on ? 'bg-brand-navy text-white dark:bg-brand-cream dark:text-brand-navy' : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'
    }`;

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-0.5">
        <button type="button" className={chip(scope === 'all')} onClick={() => setScope('all')}>
          {t('Whole league')}
        </button>
        {myTeam ? (
          <button type="button" className={chip(scope === 'mine')} onClick={() => setScope('mine')}>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color(myTeam) }} aria-hidden="true" />
              {t('My team · {team}', { team: myTeam })}
            </span>
          </button>
        ) : (
          // No team picked yet: the chip asks for it, then filters by it.
          <button type="button" className={chip(false)} onClick={() => {
            setScope('mine');
            openPicker();
          }}>
            {t('My team…')}
          </button>
        )}
        {/* A native <select> sits invisibly on top, so phones get their own picker. */}
        <span className={`relative inline-flex items-center gap-1 shrink-0 focus-within:ring-2 ${chip(region !== null)}`}>
          {region ? t(regionName(region)) : t('Conference / Division')}
          <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
          <select
            value={region ?? 'all'}
            onChange={(e) => setScope(e.target.value as 'all' | RegionFilter)}
            aria-label={t('Filter by conference or division')}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          >
            <option value="all">{t('Whole league')}</option>
            <RegionOptions season={season} />
          </select>
        </span>
        <button type="button" className={chip(tradesOnly)} onClick={() => setTradesOnly((v) => !v)}>
          {t('Trades only')}
        </button>
      </div>

      {!list && loading && <p className="text-sm text-slate-500 py-8 text-center">{t('Loading rumors…')}</p>}
      {!list && !loading && failed && (
        <div className="bg-white rounded-xl p-6 text-center">
          <p className="text-sm text-slate-600">{t('Could not load the rumors. Check your connection and try again.')}</p>
          <button type="button" onClick={() => load(true)}
            className="mt-3 inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-md bg-slate-900 text-white text-xs font-medium cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            {t('Try again')}
          </button>
        </div>
      )}

      {list && items.length === 0 && (
        <p className="bg-white rounded-xl p-6 text-center text-sm text-slate-500">
          {scope === 'mine' ? t('No rumors about your team in the last two weeks.') : t('No rumors match these filters.')}
        </p>
      )}

      <div className="space-y-2">
        {items.map((r) => (
          <RumorCard key={r.id} rumor={r} isNew={fresh.has(r.id)} color={color} ago={ago} onOpenTrade={onOpenTrade} />
        ))}
      </div>

      {list && (
        <p className="text-[11px] text-slate-500 text-center leading-relaxed px-2">
          {t('Headlines from {sources} · updated {when}', {
            sources: (list.sources.length ? list.sources : ['Hoops Rumors', 'RealGM']).join(' & '),
            when: ago(list.updatedAt),
          })}
          {' · '}
          <button type="button" onClick={() => load(true)} disabled={loading}
            className="underline underline-offset-2 cursor-pointer disabled:opacity-50">
            {loading ? t('Updating…') : t('Refresh')}
          </button>
        </p>
      )}
    </div>
  );
}

function RumorCard({ rumor, isNew, color, ago, onOpenTrade }: {
  rumor: Rumor;
  isNew: boolean;
  color: (teamId: string) => string;
  ago: (iso: string) => string;
  onOpenTrade: (playerName: string) => void;
}) {
  const { t } = usePrefs();
  const real = useMemo(() => tradeForRumor(rumor), [rumor]);
  return (
    <article className="bg-white rounded-xl border-l-4 p-3" style={{ borderLeftColor: color(rumor.teams[0] ?? '') }}>
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-slate-500">
        {real ? (
          <span className="px-1.5 py-px rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
            {t('Now real')}
          </span>
        ) : (
          <span className={`px-1.5 py-px rounded text-[10px] font-bold uppercase tracking-wider ${KIND_STYLE[rumor.kind]}`}>
            {t(KIND_LABEL[rumor.kind])}
          </span>
        )}
        {isNew && (
          <span className="px-1.5 py-px rounded text-[10px] font-bold uppercase tracking-wider bg-red-600 text-white">
            {t('New')}
          </span>
        )}
        <span>{rumor.source} · {ago(rumor.date)}</span>
      </div>
      <a href={rumor.link} target="_blank" rel="noopener noreferrer"
        className="block mt-1 font-semibold text-[15px] leading-snug text-slate-900 hover:underline" lang="en">
        {rumor.title}
      </a>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-x-2.5 gap-y-1 min-w-0">
          {rumor.teams.map((id) => (
            <span key={id} className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-slate-700">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color(id) }} aria-hidden="true" />
              {id}
            </span>
          ))}
        </div>
        {real ? (
          <button type="button" onClick={() => onOpenTrade(real.player)}
            className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-brand-ink cursor-pointer min-h-8">
            {t('See in Trades')}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : (
          <a href={rumor.link} target="_blank" rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-brand-ink min-h-8">
            {t('Read')}
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
