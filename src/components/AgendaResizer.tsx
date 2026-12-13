import { useEffect, useRef } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';

const KEY = 'ui-agenda-width';
const MIN = 320;
const MAX = 560;
/** Space the main column keeps however wide the Agenda gets. */
const MAIN_MIN = 520;

function clamp(w: number) {
  const max = Math.max(MIN, Math.min(MAX, window.innerWidth - MAIN_MIN));
  return Math.round(Math.min(max, Math.max(MIN, w)));
}

/** The chosen width goes in --agenda-w; without one the column keeps 360px (420px from 1280px). */
function apply(w: number | null) {
  const root = document.documentElement.style;
  if (w === null) root.removeProperty('--agenda-w');
  else root.setProperty('--agenda-w', `${w}px`);
}

export function readAgendaWidth(): number | null {
  try {
    const v = Number(localStorage.getItem(KEY));
    return v ? v : null;
  } catch {
    return null;
  }
}

function save(w: number | null) {
  try {
    if (w === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(w));
  } catch {
    /* ignore */
  }
}

/**
 * Drag handle on the left edge of the Agenda column (PC and landscape tablets). Drag to resize,
 * arrow keys to nudge, double-click to go back to the default width. The width is remembered.
 */
export function AgendaResizer() {
  const { t } = usePrefs();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fit = () => {
      const stored = readAgendaWidth();
      apply(stored === null ? null : clamp(stored));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      apply(null);
    };
  }, []);

  const current = () => ref.current?.parentElement?.getBoundingClientRect().width ?? 360;
  const set = (w: number) => {
    const c = clamp(w);
    apply(c);
    save(c);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const aside = ref.current?.parentElement;
    if (!aside) return;
    e.preventDefault();
    const right = aside.getBoundingClientRect().right;
    const move = (ev: PointerEvent) => apply(clamp(right - ev.clientX));
    const up = (ev: PointerEvent) => {
      set(right - ev.clientX);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div
      ref={ref}
      role="separator"
      aria-orientation="vertical"
      aria-label={t('Resize the agenda')}
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      aria-valuenow={Math.round(current())}
      tabIndex={0}
      title={t('Drag to resize · double-click to reset')}
      onPointerDown={onPointerDown}
      onDoubleClick={() => {
        apply(null);
        save(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') set(current() + 16);
        else if (e.key === 'ArrowRight') set(current() - 16);
        else return;
        e.preventDefault();
      }}
      className="group absolute -left-1.5 top-0 bottom-0 w-3 z-10 cursor-col-resize touch-none focus-visible:outline-none"
    >
      <span className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-[3px] bg-transparent group-hover:bg-brand-orange/60 group-focus-visible:bg-brand-orange group-active:bg-brand-orange transition-colors" />
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-1.5 rounded-full bg-slate-300 group-hover:bg-brand-orange" />
    </div>
  );
}
