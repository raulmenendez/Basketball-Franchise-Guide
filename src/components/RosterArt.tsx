import { ChevronDown, ChevronRight, Cross } from 'lucide-react';
import { useId, type CSSProperties, type ReactNode } from 'react';
import { inkOn, isHex } from './SeasonMonth';
import type { TableTeam } from './TableArt';
import '../rosterArt.css';

/**
 * The rosters in the colours of the teams: a row per team that unfolds its starting five, and the full roster of one
 * team under its band. Nothing here knows about the sport: texts, numbers and actions come in through the props.
 */
const paint = (team: TableTeam) => {
  const c = isHex(team.color) ? team.color : '#334155';
  const c2 = isHex(team.color2) ? team.color2 : '#64748b';
  return { '--c': c, '--c2': c2, '--on': inkOn(c), '--on2': inkOn(c2), '--len': Math.max(7, team.name.length) } as CSSProperties;
};

/** Heading of a group of teams, such as a division. */
export const RosterHead = ({ title, note }: { title: string; note?: string }) => (
  <div className="rt-h">
    <h2>{title}</h2>
    {note && <small>{note}</small>}
  </div>
);

/** Rows of teams, or the sheet of one of them. */
export const RosterBox = ({ children }: { children: ReactNode }) => <div className="rt">{children}</div>;

interface RowProps {
  team: TableTeam;
  /** Under the name: one text while folded, another one while open */
  line: string;
  openLine: string;
  /** Amber mark, such as how many players are missing */
  badge?: string;
  injured?: { n: number; label: string };
  /** Number in large, on the right */
  value?: ReactNode;
  valueTitle?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function RosterRow({ team, line, openLine, badge, injured, value, valueTitle, open, onToggle, children }: RowProps) {
  const bodyId = useId();
  return (
    <div className={`rt-item ${open ? 'open' : ''}`} style={paint(team)}>
      <h3>
        <button type="button" className="rt-row" onClick={onToggle} aria-expanded={open} aria-controls={bodyId}>
          <span className="rt-slab">{team.logo ? <img src={team.logo} alt="" draggable={false} /> : team.abbr}</span>
          <span className="rt-name">
            <b>{team.name}</b>
            <small>{open ? openLine : line}</small>
          </span>
          {injured && injured.n > 0 && (
            <span className="rt-hurt" title={injured.label}>
              <Cross size={12} aria-label={injured.label} />
              {injured.n}
            </span>
          )}
          {badge && <span className="rt-miss">{badge}</span>}
          {value != null && <strong title={valueTitle}>{value}</strong>}
          <ChevronDown size={17} aria-hidden="true" />
        </button>
      </h3>
      <div id={bodyId} className="rt-body" hidden={!open}>
        {open && children}
      </div>
    </div>
  );
}

export interface RosterLine {
  id: string;
  pos: string;
  name: string;
  /** Beside the name, such as who he starts for */
  note?: string;
  mark?: ReactNode;
  /** In grey before the number in large */
  extra?: string;
  value?: ReactNode;
}

export const RosterList = ({ players }: { players: RosterLine[] }) => (
  <ul className="rt-list">
    {players.map((p) => (
      <li key={p.id}>
        <span className="rt-pos">{p.pos}</span>
        <b>
          {p.name}
          {p.note && <small> {p.note}</small>}
        </b>
        {p.mark}
        {p.extra && <em>{p.extra}</em>}
        {p.value != null && <strong>{p.value}</strong>}
      </li>
    ))}
  </ul>
);

export const RosterMore = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="rt-foot" onClick={onClick}>
    <span>{label}</span>
    <ChevronRight size={17} aria-hidden="true" />
  </button>
);

/** One team's sheet: its band, and under it whatever the app puts there. */
export const RosterSheet = ({ team, city, line, children }: { team: TableTeam; city: string; line: string; children?: ReactNode }) => (
  <article className="rt" style={paint(team)}>
    <div className="rt-band">
      {team.logo ? <img src={team.logo} alt="" draggable={false} /> : <i aria-hidden="true">{team.abbr}</i>}
      <h2>
        <small>{city}</small> <strong>{team.name}</strong>
      </h2>
      {/* Breaks between the facts, not inside one */}
      <p>{line.split(' · ').map((x) => x.replace(/ /g, '\u00a0')).join(' · ')}</p>
    </div>
    {children}
  </article>
);

export const RosterSection = ({ children }: { children: ReactNode }) => <h3 className="rt-sec">{children}</h3>;

export const RosterPlayer = ({ num, name, sub, value, children }: { num: string; name: ReactNode; sub: ReactNode; value?: ReactNode; children?: ReactNode }) => (
  <li className="rt-pl">
    <span className="rt-slab">{num}</span>
    <span className="rt-name">
      <b>{name}</b>
      <small>{sub}</small>
    </span>
    {value != null && <strong>{value}</strong>}
    {children}
  </li>
);
