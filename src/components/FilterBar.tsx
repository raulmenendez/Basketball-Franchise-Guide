import { ArrowDownWideNarrow, ArrowUpNarrowWide, ChevronDown, Filter, Search, Shield, X } from 'lucide-react';
import type { MoveSort } from '../hooks/useStickyState';
import { ReactNode, useEffect, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { useIsMobile } from '../hooks/useIsMobile';
import { TEAMS } from '../data/era';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';
import { isRegionFilter, regionName, regionsIn } from '../utils/region';
import { isTeamActiveInSeason } from '../utils/rosterEngine';

interface TeamFilter {
  value: string; // team id, conference or division (see utils/region) or 'ALL'
  onChange: (value: string) => void;
  /** Only teams that exist that season; leave out to list every team of the era (whole-era scope). */
  season?: SeasonId;
}

/**
 * Franchise, conference or division filter shown as a pill next to the search box. A native <select>
 * sits invisibly on top, so phones get their own picker.
 */
export function TeamFilterChip({ value, onChange, season }: TeamFilter) {
  const { t } = usePrefs();
  const { fullName } = useTeamLook();
  const teams = TEAMS.filter((tm) => !season || tm.id === value || isTeamActiveInSeason(tm.id, season)).sort((a, b) =>
    a.city.localeCompare(b.city)
  );
  const regions = regionsIn(season);
  const region = isRegionFilter(value) ? value : null;
  // A division that did not exist that season (e.g. Midwest from 2004-05) would leave the list empty.
  const gone = region?.startsWith('div:') && !regions.some((r) => r.divisions.some((d) => `div:${d}` === region));
  useEffect(() => {
    if (gone) onChange('ALL');
  }, [gone, onChange]);
  const active = value !== 'ALL';
  return (
    <div
      className={`relative inline-flex items-center gap-1 sm:gap-1.5 h-10 pl-2.5 pr-2 rounded-md border shrink-0 text-sm font-medium transition-colors ${
        active
          ? 'border-red-700 bg-red-50 text-red-700'
          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
      }`}
    >
      <Shield className="w-4 h-4 shrink-0" />
      <span className="whitespace-nowrap">
        {active ? (
          region ? (
            <span className="font-semibold">{t(regionName(region))}</span>
          ) : (
            <span className="font-mono font-semibold">{value}</span>
          )
        ) : (
          <>
            <span className="hidden sm:inline">{t('Team')}: </span>
            {t('All')}
          </>
        )}
      </span>
      <ChevronDown className={`w-3.5 h-3.5 shrink-0 opacity-70 ${active ? 'hidden sm:block' : ''}`} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={t('Filter by team, conference or division')}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      >
        <option value="ALL">{t('All Franchises ({n})', { n: teams.length })}</option>
        <RegionOptions season={season} />
        <optgroup label={t('Teams')}>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.id} — {fullName(team.id)}
            </option>
          ))}
        </optgroup>
      </select>
      {active && (
        <button
          type="button"
          onClick={() => onChange('ALL')}
          aria-label={region ? t('Clear filter ({name})', { name: t(regionName(region)) }) : t('Clear Team ({team})', { team: value })}
          className="relative z-10 -mr-1 ml-0.5 inline-flex items-center justify-center w-6 h-6 rounded hover:bg-red-100 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/** The conferences and their divisions that season, as options of a <select>. */
export function RegionOptions({ season }: { season?: SeasonId }) {
  const { t } = usePrefs();
  return (
    <>
      {regionsIn(season).map(({ conference, divisions }) => {
        const name = t(conference === 'East' ? 'Eastern Conference' : 'Western Conference');
        return (
          <optgroup key={conference} label={name}>
            <option value={`conf:${conference}`}>{name}</option>
            {divisions.map((d) => (
              <option key={d} value={`div:${d}`}>
                {t('{name} Division', { name: t(d) })}
              </option>
            ))}
          </optgroup>
        );
      })}
    </>
  );
}

interface FilterChip {
  label: string;
  onRemove: () => void;
}

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchPlaceholder: string;
  /** Active non-default filters shown as removable chips on mobile. */
  chips: FilterChip[];
  /** Number of non-default filters active (drives the badge count). */
  activeFilterCount: number;
  /** The filter controls to show when expanded (or always on desktop). */
  children: ReactNode;
  /** Results count line, e.g. "4 traspasos". */
  resultCount?: ReactNode;
  /** Hide the search input (for views that only need the filter toggle). */
  hideSearch?: boolean;
  /** Franchise filter pill next to the search box. */
  teamFilter?: TeamFilter;
  /** Date order of the list, switched from the results line. */
  sort?: { value: MoveSort; onChange: (v: MoveSort) => void };
}

/**
 * Search bar with collapsible filters on mobile.
 * On phone: search + filter icon (with badge) + active-filter chips.
 * On tablet+: search + always-visible filter row.
 */
export function FilterBar({
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  chips,
  activeFilterCount,
  children,
  resultCount,
  hideSearch,
  teamFilter,
  sort,
}: FilterBarProps) {
  const { t } = usePrefs();
  const isMobile = useIsMobile();
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <div className="space-y-2">
      {/* Search row */}
      <div className="flex items-center gap-2">
        {!hideSearch && (
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-10 pl-9 pr-8 rounded-md border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t('Clear search')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {teamFilter && <TeamFilterChip {...teamFilter} />}

        {/* Filter toggle — phone only */}
        {isMobile && (
          <button
            type="button"
            onClick={() => setFiltersOpen(!filtersOpen)}
            aria-label={t('Filters')}
            aria-expanded={filtersOpen}
            className={`relative inline-flex items-center justify-center w-10 h-10 rounded-md border shrink-0 cursor-pointer transition-colors ${
              filtersOpen || activeFilterCount > 0
                ? 'border-red-700 bg-red-50 text-red-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 rounded-full bg-red-700 text-white text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Active filter chips — phone only, when filters are collapsed */}
      {isMobile && !filtersOpen && chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-50 text-red-700 text-[11px] font-medium cursor-pointer hover:bg-red-100"
            >
              {chip.label}
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>
      )}

      {/* Filter controls */}
      {(!isMobile || filtersOpen) && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}

      {/* Results count */}
      {resultCount && (
        <div className="flex items-center justify-between gap-2 min-h-8">
          <div className="text-xs text-slate-500 font-mono tabular-nums">{resultCount}</div>
          {sort && (
            <button
              type="button"
              onClick={() => sort.onChange(sort.value === 'newest' ? 'oldest' : 'newest')}
              aria-label={t('Order: {order}. Tap to switch', { order: t(sort.value === 'newest' ? 'Newest first' : 'Oldest first') })}
              className={`inline-flex items-center gap-1 min-h-8 px-2 -mr-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                sort.value === 'newest' ? 'text-brand-ink bg-slate-100' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {sort.value === 'newest' ? <ArrowDownWideNarrow className="w-4 h-4" aria-hidden="true" /> : <ArrowUpNarrowWide className="w-4 h-4" aria-hidden="true" />}
              {t(sort.value === 'newest' ? 'Newest first' : 'Oldest first')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
