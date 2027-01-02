import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isCurrentSeason, SEASONS } from '../data/era';
import { RetirementTier, SeasonId, TradeSignificance } from '../types/nba';
import { ES } from './es';
import { ERA_NOTES_ES } from './esData';
import { ES_SLIDERS } from './esSliders';

export type Lang = 'en' | 'es';
export type Theme = 'light' | 'dark';

const LANG_KEY = 'ui-lang';
const THEME_KEY = 'ui-theme';
const ALL_MOVES_KEY = 'ui-all-moves';

type Vars = Record<string, string | number>;

interface Preferences {
  lang: Lang;
  setLang: (lang: Lang) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  /** Show every historical move, not only the key ones (starters and rotation). */
  showAllMoves: boolean;
  setShowAllMoves: (v: boolean) => void;
  /** Translate a UI string. English source text is the key; {vars} are interpolated. */
  t: (text: string, vars?: Vars) => string;
  /** Format an ISO date (YYYY-MM-DD or full ISO) for the current language. */
  formatDate: (iso: string, style?: 'short' | 'long') => string;
  /**
   * Date of a historical move. When the source only knows the month or the season
   * (displayDate "Jul 2006", "Late Feb 2006", "Spring/Summer/Fall/Winter 2005"), show that instead
   * of the exact day used for sorting.
   */
  formatEventDate: (iso: string, displayDate?: string) => string;
  seasonLabel: (id: SeasonId) => string;
  seasonShort: (id: SeasonId) => string;
  eraNote: (id: SeasonId) => string;
  significance: (s: TradeSignificance) => string;
  tier: (s: RetirementTier) => string;
  pick: (text: string) => string;
  tradeTitle: (text: string) => string;
}

function interpolate(text: string, vars?: Vars) {
  if (!vars) return text;
  const out = text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  // An empty value (e.g. no season in the Current Season) leaves no double or trailing space.
  if (!Object.values(vars).some((v) => v === '')) return out;
  return out
    .replace(/\s*\(\s*\)/g, '')
    .replace(/\s*·\s*\)/g, ')')
    .replace(/ {2,}/g, ' ')
    .replace(/\s*·\s*$/, '')
    .trim();
}

function readLang(): Lang {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === 'en' || stored === 'es') return stored;
  } catch {
    /* ignore */
  }
  return (navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en';
}

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    /* ignore */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const ORDINAL_ROUND_ES: Record<string, string> = { '1st': '1.ª', '2nd': '2.ª' };

/** "1992 2nd Rd Pick (SAC — Corey Williams)" → "2.ª ronda del draft 1992 (SAC — Corey Williams)" */
function pickEs(text: string): string {
  return text
    .replace(
      /(?:(\d{4}) )?(1st|2nd) (?:Rd|Round|round)(?: Draft)? Pick/g,
      (_m, year, rd) =>
        year ? `${ORDINAL_ROUND_ES[rd]} ronda del draft ${year}` : `elección de ${ORDINAL_ROUND_ES[rd]} ronda`
    )
    .replace(/\bCash Considerations\b/gi, 'compensación económica')
    .replace(/\bDraft Rights\b/gi, 'derechos de draft')
    .replace(/\bfuture\b/gi, 'futura')
    .replace(/\bprotected\b/gi, 'protegida')
    .replace(/\bconditional\b/gi, 'condicional')
    .replace(/\bcash\b/gi, 'dinero');
}

/** Rule-based Spanish rendering of trade titles ("X to Team for Y" → "X a Team por Y"). */
function tradeTitleEs(text: string): string {
  let out = text;
  out = out
    .replace(/^(.+) Sign-and-Trade to (.+)$/, '$1 a $2 (sign-and-trade)')
    .replace(/^(.+) Draft Rights to (.+)$/, 'Derechos de draft de $1 a $2')
    .replace(/^(.+) (\d{4}) Expansion Draft$/, 'Draft de expansión $2 de los $1')
    .replace(/ Back to /, ' vuelve a ')
    .replace(/ to the /g, ' a los ')
    .replace(/^(.+) Salary Dump to (.+)$/, '$1 a $2 (descarga salarial)')
    .replace(/^(.+) (\d+)-Team Trade to (.+)$/, '$1 a $3 en traspaso a $2 bandas')
    .replace(/\((\d+)-Team Mega-Deal\)/, '(megatraspaso a $1 bandas)')
    .replace(/ in (\d+)-Team Deal$/, ' en traspaso a $1 bandas')
    .replace(/ (\d+)-Team Blockbuster$/, ': bombazo a $1 bandas')
    .replace(/ (\d+)-Team (?:Deal|Trade)$/, ': traspaso a $1 bandas')
    .replace(/ (\d+)-Player Swap$/, ': intercambio de $1 jugadores')
    .replace(/ Draft-Night Swap$/, ': intercambio en la noche del draft')
    .replace(/ Deadline Swap$/, ': intercambio al cierre del mercado')
    .replace(/ Returns to /, ' vuelve a ')
    .replace(/ from (.+?) to /, ' de $1 a ')
    .replace(/ to /g, ' a ')
    .replace(/ for /g, ' por ')
    .replace(/ & /g, ' y ')
    .replace(/ and /g, ' y ');
  return pickEs(out);
}

const PreferencesContext = createContext<Preferences | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);
  const [theme, setThemeState] = useState<Theme>(readTheme);
  const [showAllMoves, setShowAllMovesState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ALL_MOVES_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang === 'es' ? 'es-ES' : 'en';
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0B1628' : '#13233F');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const setLang = useCallback((l: Lang) => setLangState(l), []);
  const setTheme = useCallback((th: Theme) => setThemeState(th), []);
  const setShowAllMoves = useCallback((v: boolean) => {
    setShowAllMovesState(v);
    try {
      localStorage.setItem(ALL_MOVES_KEY, v ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<Preferences>(() => {
    const isEs = lang === 'es';
    const locale = isEs ? 'es-ES' : 'en-US';

    const t = (text: string, vars?: Vars) =>
      interpolate(isEs ? (ES[text] ?? ES_SLIDERS[text] ?? text) : text, vars);

    const formatDate = (iso: string, style: 'short' | 'long' = 'short') => {
      const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleDateString(locale, {
        day: 'numeric',
        month: style === 'long' ? 'long' : 'short',
        year: 'numeric',
      });
    };

    const formatEventDate = (iso: string, displayDate?: string) => {
      const label = displayDate?.trim() ?? '';
      const season = label.match(/^(Spring|Summer|Fall|Winter) (\d{4})$/);
      if (season) return t(`${season[1]} {year}`, { year: season[2] });
      const month = label.match(/^(Late )?[A-Z][a-z]{2} \d{4}$/);
      if (!month) return formatDate(iso);
      const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
      if (Number.isNaN(d.getTime())) return label;
      const monthYear = d.toLocaleDateString(locale, { month: 'short', year: 'numeric' });
      return month[1] ? t('Late {month}', { month: monthYear }) : monthYear;
    };

    const seasonMeta = (id: SeasonId) => SEASONS.find((s) => s.id === id);

    const seasonLabel = (id: SeasonId) => {
      // The Current Season's name stands in for the year (no «2026–27»).
      if (isCurrentSeason(id)) return t('Current Season');
      const label = seasonMeta(id)?.label ?? id;
      if (!isEs) return label;
      return label
        .replace(/^(\d{4}–\d{2}) Season \(Start\)$/, 'Temporada $1 (inicio)')
        .replace(/^(\d{4}–\d{2}) Season$/, 'Temporada $1')
        .replace(/^(\d{4}) Offseason$/, 'Verano $1');
    };

    const seasonShort = (id: SeasonId) => {
      const s = seasonMeta(id)?.shortLabel ?? id;
      return isEs ? s.replace(/^(\d{2}) Off$/, 'Verano $1') : s;
    };

    const eraNote = (id: SeasonId) =>
      isEs ? (ERA_NOTES_ES[id] ?? t(seasonMeta(id)?.eraNote ?? '')) : (seasonMeta(id)?.eraNote ?? '');

    const significance = (s: TradeSignificance) =>
      isEs ? ({ Blockbuster: 'Bombazo', Major: 'Importante', Notable: 'Destacado' } as const)[s] : s;

    const tier = (s: RetirementTier) =>
      isEs ? ({ Legend: 'Leyenda', 'All-Star': 'All-Star', Veteran: 'Veterano' } as const)[s] : s;

    return {
      lang,
      setLang,
      theme,
      setTheme,
      showAllMoves,
      setShowAllMoves,
      t,
      formatDate,
      formatEventDate,
      seasonLabel,
      seasonShort,
      eraNote,
      significance,
      tier,
      pick: (text) => (isEs ? pickEs(text) : text),
      tradeTitle: (text) => (isEs ? tradeTitleEs(text) : text),
    };
  }, [lang, theme, showAllMoves, setLang, setTheme, setShowAllMoves]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePrefs(): Preferences {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePrefs must be used inside <PreferencesProvider>');
  return ctx;
}
