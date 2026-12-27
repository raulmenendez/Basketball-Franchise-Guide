import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import '../teamHero.css';
import { useTeamLine } from '../hooks/useTeamLine';
import { usePrefs } from '../i18n/PreferencesContext';
import { hasOwnBackground } from '../logoShape';
import { useMyTeam } from '../myTeam';
import { type TeamLook, useBigLogo, useTeamLook } from '../teamLook';
import type { SeasonId } from '../types/nba';

/* Whether the big header is on screen: while it is, the bar over it does not repeat the team. */
let inView = false;
const listeners = new Set<() => void>();
const show = (x: boolean) => {
  if (x === inView) return;
  inView = x;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useHeroInView = () => useSyncExternalStore(subscribe, () => inView, () => false);

/** For the title of a header that continues the bar: while it is in view the bar keeps its slanted block in line and does not repeat the team. */
export function useHeroWatch() {
  const name = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    show(true);
    const bar = document.querySelector('.hero-bar')?.getBoundingClientRect().height ?? 60;
    const seen = new IntersectionObserver(([e]) => show(e.isIntersecting), { rootMargin: `-${Math.round(bar)}px 0px 0px 0px` });
    seen.observe(name.current!);
    return () => {
      seen.disconnect();
      show(false);
    };
  }, []);
  return name;
}

/** The logo the player imported, outlined so it reads on its own colours, or the abbreviation. */
export function HeroCrest({ look }: { look: TeamLook }) {
  const { src } = useBigLogo(look);
  // A logo with its own background goes on a rounded tile: an outline would only frame the box.
  const [tile, setTile] = useState<string | null>(null);
  if (!src) return <span className="hero-crest hero-abbr" aria-hidden="true">{look.abbr}</span>;
  return (
    <img
      className={`hero-crest ${tile === src ? 'hero-tile' : ''}`}
      src={src}
      alt=""
      draggable={false}
      onLoad={(e) => setTile(hasOwnBackground(e.currentTarget) ? src : null)}
    />
  );
}

/** «4th» / «4.º» */
export function useOrdinal() {
  const { lang } = usePrefs();
  return (n: number) => {
    if (lang === 'es') return `${n}.º`;
    const tens = n % 100;
    return `${n}${tens > 10 && tens < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
  };
}

/** Width of a word in letters of the headline: M and W take more than one and I takes less. */
const lettersWide = (w: string) => [...w.toUpperCase()].reduce((n, c) => n + (c === 'M' || c === 'W' ? 1.35 : c === 'I' ? 0.55 : 1), 0);

/**
 * The top of the home screen: your team with its logo and colours, and the week of your save inside
 * (`children`). On a wide screen it is a band over your league and the Agenda, with your record on the right.
 * Nothing without a team.
 */
export function TeamHero({ season, wide = false, children }: { season: SeasonId; wide?: boolean; children?: ReactNode }) {
  const { teamId } = useMyTeam();
  const { getLook } = useTeamLook();
  const look = teamId ? getLook(teamId, season) : null;
  return look && <Hero look={look} season={season} wide={wide}>{children}</Hero>;
}

function Hero({ look, season, wide, children }: { look: TeamLook; season: SeasonId; wide: boolean; children?: ReactNode }) {
  const { t } = usePrefs();
  const ordinal = useOrdinal();
  const line = useTeamLine(look.id, season);
  const name = useHeroWatch();
  const words = look.name.split(' ');
  const wl = line.record && `${line.record.w}-${line.record.l}`;
  const conference = line.conference && t(line.conference);
  return (
    <section
      className={`teamhero on-hero ${wide ? 'th-wide' : ''}`}
      aria-label={t('Your team')}
      style={{ '--len': Math.max(...words.map(lettersWide)) } as CSSProperties}
    >
      <div className="th-id">
        <span className="hero-slab" aria-hidden="true" />
        <HeroCrest look={look} />
        <div className="th-text">
          <small>{look.city}</small>
          <h1 ref={name}>{words.join(wide ? ' ' : '\n')}</h1>
          {!wide && <p>{[wl, line.place && conference ? `${ordinal(line.place)} ${conference}` : !wl && conference].filter(Boolean).join(' · ')}</p>}
        </div>
        {wide && (
          <dl>
            {wl && (
              <div>
                <dd>{wl}</dd>
                <dt>{t('W-L')}</dt>
              </div>
            )}
            {line.place && (
              <div>
                <dd>{ordinal(line.place)}</dd>
                <dt>{conference}</dt>
              </div>
            )}
            {line.behind !== undefined && line.behind > 0 && (
              <div>
                <dd>{line.behind}</dd>
                <dt>{t('Games behind')}</dt>
              </div>
            )}
          </dl>
        )}
      </div>
      {children && <div className="th-day">{children}</div>}
    </section>
  );
}
