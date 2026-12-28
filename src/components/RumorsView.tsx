import { ArrowRight, ChevronDown, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { markRumorsSeen, readRumors, refreshRumors, Rumor, RumorKind, RumorList, tradeForRumor, unseenRumorIds } from '../data/modern/rumors';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { resolveIdentity } from '../teamLook';
import { useStickyState } from '../hooks/useStickyState';
import { SeasonId } from '../types/nba';
import { isRegionFilter, matchesTeamFilter, REGION_FILTERS, RegionFilter, regionName } from '../utils/region';
import { RegionOptions } from './FilterBar';
import { useTableTeam } from './RealLeague';
import { RosterBox, RosterHead, RosterHero, RosterNews } from './RosterArt';

const SCOPES = ['all', 'mine', ...REGION_FILTERS] as const;

const KIND_LABEL: Record<RumorKind, string> = {
  trade: 'Trade talk',
  signing: 'Contract',
  injury: 'Injury',
  other: 'Rumor',
};
const KIND_STYLE: Record<RumorKind, string> = {
  trade: 'rt-warn',
  signing: 'rt-info',
  injury: 'rt-warn',
  other: '',
};
/** Days are shown whole until there are this many headlines; the rest, on demand. */
const FIRST_HEADLINES = 25;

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
  const { t, lang } = usePrefs();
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

  const team = useTableTeam(season);
  const teamOf = (r: Rumor) => (r.teams.length ? team(r.teams[0]) : { id: '', abbr: 'NBA', name: '', color: '#3f4654', color2: '#8a93a5' });
  // In large, the latest about your team; without any, the latest
  const mine = myTeam ? items.find((r) => r.teams.includes(myTeam)) : undefined;
  const lead = mine ?? items[0];
  const [allDays, setAllDays] = useState(false);
  const days: { day: string; date: Date; rumors: Rumor[] }[] = [];
  for (const r of items) {
    if (r === lead) continue;
    const date = new Date(r.date);
    const day = date.toDateString();
    const last = days[days.length - 1];
    if (last?.day === day) last.rumors.push(r);
    else days.push({ day, date, rumors: [r] });
  }
  let shown = 0;
  const shownDays = allDays ? days : days.filter((d) => shown < FIRST_HEADLINES && (shown += d.rumors.length));
  const hidden = days.slice(shownDays.length).reduce((n, d) => n + d.rumors.length, 0);
  const dayName = (date: Date) => {
    const today = new Date();
    if (date.toDateString() === today.toDateString()) return t('Today');
    today.setDate(today.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return t('Yesterday');
    return date.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', { weekday: 'long', day: 'numeric' });
  };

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

      {lead && (
        <RosterHero
          team={mine ? team(myTeam!) : teamOf(lead)}
          kicker={mine ? t('Latest about your team') : t('Latest')}
          name={
            <a href={lead.link} target="_blank" rel="noopener noreferrer" lang="en">
              {lead.title}
            </a>
          }
          line={`${t(KIND_LABEL[lead.kind])} · ${ago(lead.date)} · ${lead.source}`}
        >
          <RealTrade rumor={lead} onOpenTrade={onOpenTrade} />
        </RosterHero>
      )}

      {shownDays.map(({ day, date, rumors }) => (
        <section key={day} className="pt-3">
          <RosterHead title={dayName(date)} note={rumors.length === 1 ? t('1 headline') : t('{n} headlines', { n: rumors.length })} />
          <RosterBox>
            <ul>
              {rumors.map((r) => (
                <RosterNews
                  key={r.id}
                  team={teamOf(r)}
                  title={r.title}
                  href={r.link}
                  lang="en"
                  sub={[r.teams.map((id) => team(id).name).join(', '), r.source].filter(Boolean).join(' · ')}
                  meta={
                    <>
                      <b className={KIND_STYLE[r.kind]}>{t(KIND_LABEL[r.kind])}</b>
                      {fresh.has(r.id) && <span className="rt-new">{t('New')}</span>}
                      <span>{ago(r.date)}</span>
                      <RealTrade rumor={r} onOpenTrade={onOpenTrade} />
                    </>
                  }
                />
              ))}
            </ul>
          </RosterBox>
        </section>
      ))}
      {hidden > 0 && (
        <button type="button" className="rt-more" onClick={() => setAllDays(true)}>
          {t('Show earlier days ({n})', { n: hidden })}
        </button>
      )}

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

/** A rumor that came true: the way to its trade. */
function RealTrade({ rumor, onOpenTrade }: { rumor: Rumor; onOpenTrade: (playerName: string) => void }) {
  const { t } = usePrefs();
  const real = useMemo(() => tradeForRumor(rumor), [rumor]);
  if (!real) return null;
  return (
    <button type="button" onClick={() => onOpenTrade(real.player)} className="inline-flex items-center gap-1 min-h-9 font-bold text-emerald-700">
      {t('Now real')} · {t('See in Trades')}
      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
    </button>
  );
}
