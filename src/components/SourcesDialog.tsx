import { ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { UNOFFICIAL_NOTICE } from '../pwaUpdate';

const OPEN_EVENT = 'open-sources';

/** Opens «Sources and licenses» from anywhere (mounted once in EraRoot). */
export const openSources = () => window.dispatchEvent(new Event(OPEN_EVENT));

interface Source {
  name: string;
  url: string;
  use: string;
  license?: { name: string; url: string };
  note?: string;
}

/** Where each piece of data comes from. Keep it in step with the scripts that build src/data. */
const SOURCES: Source[] = [
  {
    name: 'Wikipedia',
    url: 'https://en.wikipedia.org/',
    use: 'Real rosters, draft, player averages (the estimated OVR and percentiles come from them), jersey numbers, transactions, playoffs, awards, calendars since 2016 and the results of the current season.',
    license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    note: 'Adapted from articles written by Wikipedia contributors; the adapted data is shared under the same license.',
  },
  {
    name: 'Wikidata',
    url: 'https://www.wikidata.org/',
    use: 'Dates of birth.',
    license: { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  },
  {
    name: 'FiveThirtyEight',
    url: 'https://github.com/fivethirtyeight/data/tree/master/nba-elo',
    use: 'Calendars of the first season of the Magic vs. Bird, Jordan, Kobe and LeBron eras, adapted from its historical game list.',
    license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  },
  {
    name: 'Basketball-Reference',
    url: 'https://www.basketball-reference.com/',
    use: 'Checked for single facts: league averages of the sliders, opening rosters and dates of some transactions.',
  },
  {
    name: 'Hoops Rumors · RealGM',
    url: 'https://www.hoopsrumors.com/',
    use: 'Headlines in Rumors. Each one links to the original article.',
  },
];

export function SourcesDialog() {
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const link = 'underline decoration-dotted underline-offset-2 hover:text-slate-900';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sources-title"
      onClick={() => setOpen(false)}
    >
      <div
        className="flex flex-col bg-white text-slate-900 border border-slate-200 rounded-t-2xl sm:rounded-xl max-w-lg w-full max-h-[88dvh] text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pl-5 pr-3 py-3 border-b border-slate-200">
          <h2 id="sources-title" className="font-display text-lg font-bold leading-tight">{t('Sources and licenses')}</h2>
          <button
            type="button"
            autoFocus
            onClick={() => setOpen(false)}
            aria-label={t('Close')}
            className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <ul className="divide-y divide-slate-200">
            {SOURCES.map((s) => (
              <li key={s.name} className="py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline">
                    {s.name}
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  </a>
                  {s.license && (
                    <a href={s.license.url} target="_blank" rel="noopener noreferrer" className={`shrink-0 text-xs text-slate-600 ${link}`}>
                      {s.license.name}
                    </a>
                  )}
                </div>
                <p className="mt-1 text-[13px] leading-snug text-slate-600">{t(s.use)}</p>
                {s.note && <p className="mt-1 text-xs leading-snug text-slate-500">{t(s.note)}</p>}
              </li>
            ))}
          </ul>
          <div className="pt-3.5 border-t border-slate-200 space-y-2 text-[13px] leading-snug text-slate-600">
            <p>{t('The app includes no team logos. The ones you import stay on this device.')}</p>
            <p>{t(UNOFFICIAL_NOTICE)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
