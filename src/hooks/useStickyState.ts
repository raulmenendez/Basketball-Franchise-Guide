import { Dispatch, SetStateAction, useEffect, useState } from 'react';

/**
 * useState kept in localStorage, so a filter stays as you left it when you leave the
 * section and come back (Trades, Signings and Retirements share some of these keys).
 * `allowed` lists the valid values: anything else stored falls back to `initial`.
 */
export function useStickyState<T extends string>(key: string, initial: T, allowed?: readonly T[]): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key) as T | null;
      if (raw !== null && (!allowed || allowed.includes(raw))) return raw;
    } catch {
      /* ignore */
    }
    return initial;
  });
  useEffect(() => {
    try {
      if (value === initial) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  }, [key, value, initial]);
  return [value, setValue];
}

export type MoveStatusFilter = 'all' | 'pending' | 'executed' | 'skipped';
export type MoveSort = 'oldest' | 'newest';
const STATUS = ['all', 'pending', 'executed', 'skipped'] as const;
const SCOPE = ['season', 'all'] as const;
const SORT = ['oldest', 'newest'] as const;

/**
 * Filters of the Trades, Signings and Retirements lists, kept per era. The status filter and
 * the order are shared by the three sections (pick «Pending» once and every list shows only
 * what is pending); the scope (this season / whole era) is kept per section.
 */
export function useMoveFilters(eraId: string, section: 'trades' | 'signings' | 'retirements') {
  const [scope, setScope] = useStickyState<'season' | 'all'>(`ui-filter-${eraId}-${section}-scope`, 'season', SCOPE);
  const [statusFilter, setStatusFilter] = useStickyState<MoveStatusFilter>(`ui-filter-${eraId}-status`, 'all', STATUS);
  const [sort, setSort] = useStickyState<MoveSort>(`ui-filter-${eraId}-sort`, 'oldest', SORT);
  return { scope, setScope, statusFilter, setStatusFilter, sort, setSort };
}

/** Puts a list in date order (YYYY-MM-DD), oldest or newest first; same-day moves keep their order. */
export function sortByDate<T extends { date: string }>(list: T[], sort: MoveSort): T[] {
  const indexed = list.map((item, i) => ({ item, i }));
  indexed.sort((a, b) => (a.item.date === b.item.date ? a.i - b.i : a.item.date < b.item.date ? -1 : 1));
  const out = indexed.map((x) => x.item);
  return sort === 'newest' ? out.reverse() : out;
}
