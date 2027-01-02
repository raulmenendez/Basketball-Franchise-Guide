import { type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, Star } from 'lucide-react';
import { inkOn } from '../teamTheme';
import '../duelArt.css';

/** Players and teams face to face in the colours of both teams. The texts come from outside. */

/** One star in large. */
export interface PosterSide {
  name: string;
  /** «Shai · PG» */
  over?: string;
  /** «31.1 pts · 6.6 ast» */
  line?: string;
  /** His jersey or photo. */
  art?: ReactNode;
}
/** One side of a duel in a row. */
export interface DuelSide {
  name: string;
  value: number;
  /** Under his name when the row is open: who he covers for, his strengths. */
  notes?: ReactNode;
  /** The value was typed by the user, or can be. */
  typed?: boolean;
  editTitle?: string;
  onEdit?: () => void;
}
export interface DuelLine {
  label: string;
  a: number;
  b: number;
}

export const DuelColors = ({ a, b, children }: { a: string; b: string; children: ReactNode }) => (
  <div className="du" style={{ '--ca': a, '--cb': b, '--on-a': inkOn(a), '--on-b': inkOn(b) } as CSSProperties}>
    {children}
  </div>
);

/** A long surname takes a smaller letter instead of being cut. */
const fit = (name: string) => {
  const longest = Math.max(...name.split(/[\s-]+/).map((w) => w.length));
  return name.length > 15 || longest > 11 ? 'xl' : name.length > 9 ? 'l' : undefined;
};

/** The two stars in large, each on the colour of his team, with what they win each in the middle. */
export function DuelPoster({ a, b, mid }: { a: PosterSide; b: PosterSide; mid: string }) {
  const half = (s: PosterSide, side: 'a' | 'b') => (
    <div className={side}>
      {s.art}
      {s.over && <small>{s.over}</small>}
      <b className={fit(s.name)}>{s.name}</b>
      {s.line && <span>{s.line}</span>}
    </div>
  );
  return (
    <div className="du-poster">
      {half(a, 'a')}
      {half(b, 'b')}
      <u>{mid}</u>
    </div>
  );
}

/** What is compared, one line each: both numbers, the better one on its colour, and a bar split between the two. */
export const DuelLines = ({ items, soft }: { items: DuelLine[]; soft?: boolean }) => (
  <ul className={`du-lines ${soft ? 'soft' : ''}`}>
    {items.map(({ label, a, b }) => (
      <li key={label}>
        <b className={a > b ? 'a' : undefined}>{a}</b>
        <div>
          <span>{label}</span>
          <i aria-hidden="true" style={{ '--w': `${a + b ? (a / (a + b)) * 100 : 50}%` } as CSSProperties} />
        </div>
        <b className={b > a ? 'b' : undefined}>{b}</b>
      </li>
    ))}
  </ul>
);

/** Unfolds the rest of the lines. */
export const DuelMore = ({ open, label, onToggle }: { open: boolean; label: string; onToggle: () => void }) => (
  <button type="button" className="du-more" aria-expanded={open} onClick={onToggle}>
    {label}
    <ChevronDown size={18} aria-hidden="true" />
  </button>
);

/**
 * A duel in a row: the better side on its colour, which takes more of the row the bigger the gap.
 * It opens to compare them line by line.
 */
export function DuelRow({ a, b, mid, tip, star, open, title, onToggle, children }: {
  a: DuelSide;
  b: DuelSide;
  mid: string;
  tip: string;
  /** Name of the mark of the best duel. */
  star?: string;
  open: boolean;
  title: string;
  onToggle: () => void;
  children?: ReactNode;
}) {
  const gap = a.value - b.value;
  const num = (s: DuelSide) =>
    s.onEdit ? (
      <button type="button" className={`du-num ${s.typed ? 'typed' : ''}`} title={s.editTitle} aria-label={`${s.name}: ${s.value}. ${s.editTitle ?? ''}`} onClick={(e) => (e.stopPropagation(), s.onEdit?.())}>
        {s.value}
      </button>
    ) : (
      <strong className="du-num">{s.value}</strong>
    );
  return (
    <li className={open ? 'open' : undefined}>
      <div className="du-row" style={{ '--gap': Math.max(-10, Math.min(10, gap)) } as CSSProperties} onClick={onToggle}>
        <div className={`a ${gap >= 0 ? 'win' : ''}`}>{num(a)}<em className={fit(a.name)}>{a.name}</em></div>
        <div className={`b ${gap <= 0 ? 'win' : ''}`}><em className={fit(b.name)}>{b.name}</em>{num(b)}</div>
        <u>{mid}</u>
      </div>
      <button type="button" className="du-tip" aria-expanded={open} title={title} onClick={onToggle}>
        <span>
          {star && <Star size={15} fill="currentColor" role="img" aria-label={star} />}
          {tip}
        </span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {(a.notes || b.notes) && <div className="du-notes"><div>{a.notes}</div><div>{b.notes}</div></div>}
      {children}
    </li>
  );
}

export const DuelRows = ({ children }: { children: ReactNode }) => <ul className="du-rows">{children}</ul>;

/** The best mark of each side in a row, the better one on its colour. Nothing opens. */
export const DuelMarks = ({ items }: { items: { label: string; a?: { name: string; value: number }; b?: { name: string; value: number } }[] }) => (
  <ul className="du-rows">
    {items.map(({ label, a, b }) => {
      const gap = (a?.value ?? 0) - (b?.value ?? 0);
      const name = (s?: { name: string }) => <em className={s && fit(s.name)}>{s?.name ?? ''}</em>;
      return (
        <li key={label}>
          <div className="du-row still" style={{ '--gap': Math.max(-10, Math.min(10, gap)) } as CSSProperties}>
            <div className={`a ${a && gap >= 0 ? 'win' : ''}`}><strong className="du-num">{a?.value ?? '–'}</strong>{name(a)}</div>
            <div className={`b ${b && gap <= 0 ? 'win' : ''}`}>{name(b)}<strong className="du-num">{b?.value ?? '–'}</strong></div>
            <u>{label}</u>
          </div>
        </li>
      );
    })}
  </ul>
);

/** Facts of both sides as text, the better one on its colour. */
export const DuelFacts = ({ items }: { items: { label: string; a: string; b: string; best?: 'a' | 'b' }[] }) => (
  <ul className="du-facts">
    {items.map(({ label, a, b, best }) => (
      <li key={label}>
        <b className={best === 'a' ? 'a' : undefined}><i>{a}</i></b>
        <span>{label}</span>
        <b className={best === 'b' ? 'b' : undefined}><i>{b}</i></b>
      </li>
    ))}
  </ul>
);

/** One thing in large, what it means and a button. */
export const DuelResult = ({ title, text, action }: { title?: string; text: string; action?: { label: string; icon: ReactNode; onClick: () => void } }) => (
  <div className="du-result">
    <p>{title && <b>{title}</b>}{text}</p>
    {action && <button type="button" className="ui-go" onClick={action.onClick}>{action.icon}{action.label}</button>}
  </div>
);

/** What to do, in order. */
export const DuelKeys = ({ items }: { items: string[] }) => (
  <ol className="du-keys">
    {items.map((x) => <li key={x}>{x}</li>)}
  </ol>
);

/** Both teams over their lines. */
export const DuelTeams = ({ a, b }: { a: string; b: string }) => <div className="du-teams"><b>{a}</b><b>{b}</b></div>;
/** The advice under a duel. */
export const DuelSay = ({ children }: { children: ReactNode }) => <p className="du-say">{children}</p>;
