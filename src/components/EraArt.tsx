import type { ReactNode } from 'react';
import type { EraId } from '../data/eras';

/** An own drawing for each era: jerseys, a hoop and shapes, with no logos and no faces. */

const Shirt = ({ x, y, s = 1, r = 0, fill, trim, ink, n, stripes }: { x: number; y: number; s?: number; r?: number; fill: string; trim: string; ink: string; n: string; stripes?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M-30-52C-30-34-36-24-46-18V56H46V-18C36-24 30-34 30-52H17C15-36-15-36-17-52Z" fill={fill} stroke={trim} strokeWidth="5" strokeLinejoin="round" />
    {stripes && [-34, -20, 20, 34].map((k) => <path key={k} d={`M${k}-8V53`} stroke={stripes} strokeWidth="2" opacity=".55" />)}
    <path d="M-17-52C-15-36 15-36 17-52" fill="none" stroke={trim} strokeWidth="6" />
    <text x="0" y="35" textAnchor="middle" fill={ink} stroke={trim} strokeWidth="1.5" style={{ font: '800 56px var(--font-condensed)' }}>{n}</text>
  </g>
);
const Ball = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) rotate(-20) scale(${r / 30})`}>
    <circle r="30" fill="#ee7b30" stroke="#2b1408" strokeWidth="3" />
    <path d="M-30 0H30M0-30V30M-21-21C-9-9-9 9-21 21M21-21C9-9 9 9 21 21" fill="none" stroke="#2b1408" strokeWidth="3" />
  </g>
);
const Star = ({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-10 2.9-3.6 10-3 4.7 1.7 6.3 8.6 0 5-6.3 8.6-4.7 1.7-10-3-2.9-3.6Z" fill={fill} />
);

const ART: Record<EraId, ReactNode> = {
  // Two rivals, one ball
  magic: (
    <>
      <path d="M118-20H600V260H62Z" fill="#0b6b3a" />
      <Shirt x={62} y={104} r={-9} s={0.92} fill="#f4b62b" trim="#4b2a7b" ink="#4b2a7b" n="32" />
      <Shirt x={144} y={104} r={9} s={0.92} fill="#fff" trim="#0a5c31" ink="#0a5c31" n="33" />
      <Ball x={103} y={166} r={25} />
    </>
  ),
  // Six titles
  jordan: (
    <>
      <path d="M150-20H178L108 220H80ZM196-20H206L136 220H126Z" fill="#14090b" opacity=".55" />
      <Shirt x={108} y={110} r={6} s={1.12} fill="#d3122f" trim="#14090b" ink="#fff" n="23" stripes="#14090b" />
      {[0, 1, 2, 3, 4, 5].map((i) => <Star key={i} x={38 + i * 27} y={26 - Math.sin((i / 5) * Math.PI) * 10} s={1.05} fill="#f7c948" />)}
    </>
  ),
  // Two numbers, one player
  kobe: (
    <>
      {[0, 1, 2, 3, 4, 5, 6].map((r) => [0, 1, 2, 3, 4, 5].map((c) => <path key={`${r}${c}`} d={`M${c * 42 + (r % 2) * 21 - 20} ${r * 34 - 20}l19 17-19 17-19-17Z`} fill="none" stroke="#f4b62b" strokeWidth="2" opacity=".28" />))}
      <Shirt x={70} y={92} r={-8} s={0.95} fill="#f4b62b" trim="#4b2a7b" ink="#4b2a7b" n="8" />
      <Shirt x={132} y={114} r={8} s={1} fill="#5b2f9a" trim="#f4b62b" ink="#fff" n="24" />
    </>
  ),
  // The crown
  lebron: (
    <>
      <path d="M-10 220 90-20H116L16 220ZM34 220 134-20H142L42 220Z" fill="#f4b62b" opacity=".35" />
      <Shirt x={108} y={122} r={-5} s={1.05} fill="#fff" trim="#8a1c3c" ink="#8a1c3c" n="6" />
      <path d="M66 54 58 14 84 32 104 4 124 32 150 14 142 54Z" fill="#f4b62b" stroke="#3a1206" strokeWidth="4" strokeLinejoin="round" />
      <path d="M68 47H140" stroke="#3a1206" strokeWidth="4" />
    </>
  ),
  // From beyond the arc
  steph: (
    <>
      <path d="M8 196C20 30 150-10 186 52" fill="none" stroke="#fdb927" strokeWidth="5" strokeDasharray="3 13" strokeLinecap="round" />
      <path d="M-10 176A118 118 0 0 1 226 176" fill="none" stroke="#fff" strokeWidth="4" opacity=".3" />
      <Shirt x={96} y={122} r={-4} s={1.05} fill="#1d5fc4" trim="#fdb927" ink="#fff" n="30" />
      <Ball x={172} y={42} r={22} />
    </>
  ),
  // The season being played now: the ball about to drop
  modern: (
    <>
      <rect x="46" y="46" width="124" height="82" rx="5" fill="#fff" opacity=".94" />
      <rect x="86" y="74" width="44" height="34" fill="none" stroke="#e2571c" strokeWidth="5" />
      <path d="M74 122 84 176M142 122 132 176M90 122 104 176 122 122M108 122 90 168M108 122 126 168M80 148H136" stroke="#fff" strokeWidth="3" fill="none" />
      <ellipse cx="108" cy="121" rx="36" ry="7" fill="none" stroke="#e2571c" strokeWidth="6" />
      <Ball x={122} y={36} r={27} />
    </>
  ),
};

export const EraArt = ({ id }: { id: EraId }) => (
  <svg viewBox="0 0 200 200" aria-hidden="true">{ART[id]}</svg>
);

/** Colours of each era behind its drawing. */
export const ERA_COLORS: Record<EraId, { from: string; to: string }> = {
  magic: { from: '#5b3a8c', to: '#2e1d4d' },
  jordan: { from: '#c8102e', to: '#3a0a12' },
  kobe: { from: '#4b2a7b', to: '#1b1030' },
  lebron: { from: '#8a1c3c', to: '#2a0a14' },
  steph: { from: '#1d4fa0', to: '#0b1e45' },
  modern: { from: '#1f8a8a', to: '#0b2e33' },
};
