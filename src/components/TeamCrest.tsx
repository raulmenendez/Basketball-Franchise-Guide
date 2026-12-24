import { useTeamLook } from '../teamLook';
import { SeasonId } from '../types/nba';

interface TeamCrestProps {
  teamId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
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
    {
      xs: 'w-5 h-5 text-[7.5px]',
      sm: 'w-7 h-7 text-[10px]',
      md: 'w-7 h-7 min-[360px]:w-8 min-[360px]:h-8 text-[11px]',
      lg: 'w-10 h-10 text-xs',
      xl: 'w-12 h-12 text-sm',
    }[size];
  const label = `${look.city} ${look.name}`;

  if (look.logo) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded shrink-0 select-none bg-brand-cream border border-slate-200 overflow-hidden ${dimensions}`}
        style={{ boxShadow: `inset 0 -2px 0 ${look.secondary}` }}
        title={label}
        aria-label={label}
      >
        <img src={look.logo} alt="" className="w-full h-full object-contain p-0.5" draggable={false} />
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
