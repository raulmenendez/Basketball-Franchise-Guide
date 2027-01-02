import { Check, ChevronDown } from 'lucide-react';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import '../setupArt.css';
import { RosterBox, RosterHead } from './RosterArt';

/**
 * Pages of settings: the value to set in large, lists to tick, numbered steps and rows of numbers.
 * Only the looks: every text comes from the page.
 */

interface HeroProps {
  from: string;
  to: string;
  art: ReactNode;
  kicker: string;
  title: string;
  range: string;
}

export const SetupHero = ({ from, to, art, kicker, title, range }: HeroProps) => (
  <header className="cf-hero" style={{ '--a': from, '--b': to } as CSSProperties}>
    {art}
    <small>{kicker}</small>
    <h1>{title}</h1>
    <small>{range}</small>
  </header>
);

export const SetupSection = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <section>
    <RosterHead title={title} note={note} />
    <RosterBox>{children}</RosterBox>
  </section>
);

export const SetupProgress = ({ count, of, title, text }: { count: number; of: number; title: string; text: string }) => (
  <RosterBox>
    <div className="cf-prog">
      <b>{title}</b>
      <span>{text}</span>
      <i style={{ '--w': `${(count / of) * 100}%` } as CSSProperties} aria-hidden="true" />
    </div>
  </RosterBox>
);

export interface TickRow {
  id: string;
  name: string;
  value: string;
  tone: 'on' | 'off' | 'neutral';
  /** Where it is in the game's menus */
  path: string;
  why: ReactNode;
}

/** Tap a row to tick it; its arrow opens the reason. */
export function TickRows({ rows, ticks, onTick, whyLabel }: { rows: TickRow[]; ticks: ReadonlySet<string>; onTick: (id: string) => void; whyLabel: (name: string) => string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul>
      {rows.map((r) => {
        const on = ticks.has(r.id);
        const shown = open === r.id;
        return (
          <li key={r.id}>
            <div className="cf-tickrow">
              <button type="button" role="checkbox" aria-checked={on} className="cf-row tick" onClick={() => onTick(r.id)}>
                <i className={`cf-tick ${on ? 'y' : ''}`}>{on && <Check size={20} strokeWidth={3} />}</i>
                <b>{r.name}</b>
                <span className={`cf-val ${r.tone}`}>{r.value}</span>
              </button>
              <button type="button" className="cf-more" aria-expanded={shown} aria-label={whyLabel(r.name)} onClick={() => setOpen(shown ? null : r.id)}>
                <ChevronDown size={20} />
              </button>
            </div>
            {shown && (
              <p className="cf-why">
                <small>{r.path}</small>
                {r.why}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export const Steps = ({ items }: { items: { title: string; body: ReactNode }[] }) => (
  <ol className="cf-steps">
    {items.map((s) => (
      <li key={s.title}>
        <div>
          <b>{s.title}</b>
          <p>{s.body}</p>
        </div>
      </li>
    ))}
  </ol>
);

/** Short texts under their title. */
export const Notes = ({ items }: { items: { title: string; body: ReactNode }[] }) => (
  <ul className="cf-notes">
    {items.map((n) => (
      <li key={n.title}>
        <b>{n.title}</b>
        <p>{n.body}</p>
      </li>
    ))}
  </ul>
);

/** One season of a row that slides sideways. */
export function SeasonChips({ items, value, now, label, onPick }: { items: { id: string; label: string }[]; value: string; now: string; label: string; onPick: (id: string) => void }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row.current && el) row.current.scrollLeft = el.offsetLeft - (row.current.clientWidth - el.clientWidth) / 2;
  }, [value]);
  return (
    <div ref={row} className="cf-seas" role="group" aria-label={label}>
      {items.map((s) => (
        <button key={s.id} type="button" aria-pressed={s.id === value} className={s.id === now ? 'now' : ''} onClick={() => onPick(s.id)}>
          {s.label}
        </button>
      ))}
    </div>
  );
}

export const Numbers = ({ items }: { items: { label: string; value: string }[] }) => (
  <dl className="cf-nums">
    {items.map((n) => (
      <div key={n.label}>
        <dd>{n.value}</dd>
        <dt>{n.label}</dt>
      </div>
    ))}
  </dl>
);

export interface SliderRow {
  name: string;
  /** "20 / 100" is drawn as 20 with its bar; pairs such as "52 / 40" stay as they are */
  value: string;
  line: string;
  why: string;
}

export function SliderRows({ rows }: { rows: SliderRow[] }) {
  const [open, setOpen] = useState<string | null>(rows[0]?.name ?? null);
  return (
    <ul>
      {rows.map((r) => {
        const single = r.value.match(/^(\d+) \/ 100$/);
        const shown = open === r.name;
        return (
          <li key={r.name}>
            <button type="button" className="cf-row" aria-expanded={shown} onClick={() => setOpen(shown ? null : r.name)}>
              <span>
                <b>{r.name}</b>
                <small>{r.line}</small>
              </span>
              <span className="cf-val num">{single ? single[1] : r.value}</span>
              <ChevronDown size={20} />
            </button>
            {single && <div className="cf-bar" style={{ '--w': `${single[1]}%` } as CSSProperties} aria-hidden="true" />}
            {shown && <p className="cf-why">{r.why}</p>}
          </li>
        );
      })}
    </ul>
  );
}
