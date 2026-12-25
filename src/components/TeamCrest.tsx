import type { CSSProperties } from 'react';
import '../teamCrest.css';
import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';

interface TeamCrestProps {
  teamId: string;
  size?: 'sm' | 'md' | 'lg';
  /** Show the team as it looked in this season (defaults to the simulated season). */
  season?: SeasonId;
  /** As the real NBA knew the team that season (e.g. OKC from 2008-09). */
  real?: boolean;
}

export function TeamCrest({ teamId, size = 'md', season, real }: TeamCrestProps) {
  const { getLook } = useTeamLook();
  const look = getLook(teamId, season, real);
  if (!look) return null;

  const dimensions =
    size === 'sm'
      ? 'w-7 h-7 text-[10px]'
      : size === 'lg'
        ? 'w-10 h-10 text-xs'
        : 'w-8 h-8 text-[11px]';
  const label = `${look.city} ${look.name}`;

  if (look.logo) {
    return (
      <span
        className="crest-logo"
        style={{ '--crest': size === 'sm' ? '1.75rem' : size === 'lg' ? '2.5rem' : '2rem', '--crest-line': look.secondary } as CSSProperties}
        title={label}
        aria-label={label}
      >
        <img src={look.logo} alt="" draggable={false} />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded font-mono font-semibold tracking-tight shrink-0 select-none ${dimensions}`}
      style={{
        backgroundColor: look.primary,
        color: '#ffffff',
        boxShadow: `inset 0 -2px 0 ${look.secondary}`,
      }}
      title={label}
      aria-label={label}
    >
      {look.abbr}
    </span>
  );
}
