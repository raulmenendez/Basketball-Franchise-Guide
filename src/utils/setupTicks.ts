import { useState } from 'react';
import type { EraId } from '../data/eras';

/** The MyNBA settings you have already put in your 2K (Era Setup), per era and only on this device. */
const ticksKey = (era: EraId) => `ui-setup-ticks-${era}`;

function read(era: EraId): string[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(ticksKey(era)) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function useSetupTicks(era: EraId): [ReadonlySet<string>, (setting: string) => void] {
  const [ticks, setTicks] = useState(() => new Set(read(era)));
  const toggle = (setting: string) => {
    const next = new Set(ticks);
    if (!next.delete(setting)) next.add(setting);
    setTicks(next);
    try {
      localStorage.setItem(ticksKey(era), JSON.stringify([...next]));
    } catch {
      /* storage full: it stays for this visit */
    }
  };
  return [ticks, toggle];
}

export function clearSetupTicks(era: EraId) {
  try {
    localStorage.removeItem(ticksKey(era));
  } catch {
    /* ignore */
  }
}
