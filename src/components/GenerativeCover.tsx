'use client';

import { useMemo } from 'react';
import { hashSeed } from '@/lib/visual';

// Curated palettes: dark base + cool accents. Deliberately no reds/oranges.
const PALETTES: string[][] = [
  ['#06103a', '#22d3ee', '#7c5cff', '#38bdf8', '#67e8f9'], // indigo · cyan · violet
  ['#041a2e', '#2dd4bf', '#22d3ee', '#818cf8', '#5eead4'], // teal · cyan · indigo
  ['#0a0730', '#a78bfa', '#22d3ee', '#c4b5fd', '#60a5fa'], // violet · cyan · blue
  ['#04122a', '#34d399', '#38bdf8', '#a78bfa', '#6ee7b7'], // emerald · blue · violet
  ['#0b0838', '#f0abfc', '#22d3ee', '#818cf8', '#e9d5ff'], // magenta-pink · cyan · indigo
];

// mulberry32 — small, fast, deterministic PRNG seeded from the blob id.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface GenerativeCoverProps {
  seed: string;
  className?: string;
}

export function GenerativeCover({ seed, className = '' }: GenerativeCoverProps) {
  const art = useMemo(() => {
    const rand = mulberry32(hashSeed(seed) || 1);
    const pal = PALETTES[Math.floor(rand() * PALETTES.length)];
    const bg = pal[0];
    const colors = pal.slice(1);
    const pick = () => colors[Math.floor(rand() * colors.length)];

    // 3 overlapping flat orbs — additive (screen) blend creates light blooms
    // where they cross, no gradients involved.
    const orbs = Array.from({ length: 3 }, () => ({
      cx: 14 + rand() * 72,
      cy: 14 + rand() * 72,
      r: 20 + rand() * 26,
      fill: pick(),
    }));

    // concentric rings around a seeded focal point for structure
    const fx = 30 + rand() * 40;
    const fy = 30 + rand() * 40;
    const rings = Array.from({ length: 6 }, (_, i) => ({
      r: 6 + i * (5 + rand() * 4),
      stroke: pick(),
      sw: 0.5 + rand() * 1.1,
      op: 0.3 + rand() * 0.4,
    }));

    // scattered constellation dots
    const dots = Array.from({ length: 22 }, () => ({
      cx: rand() * 100,
      cy: rand() * 100,
      r: 0.4 + rand() * 1.5,
      fill: pick(),
      op: 0.45 + rand() * 0.5,
    }));

    return { bg, orbs, fx, fy, rings, dots };
  }, [seed]);

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden
    >
      <rect width="100" height="100" fill={art.bg} />
      <g style={{ mixBlendMode: 'screen' }}>
        {art.orbs.map((o, i) => (
          <circle key={`o${i}`} cx={o.cx} cy={o.cy} r={o.r} fill={o.fill} opacity={0.5} />
        ))}
      </g>
      <g fill="none" style={{ mixBlendMode: 'screen' }}>
        {art.rings.map((r, i) => (
          <circle
            key={`r${i}`}
            cx={art.fx}
            cy={art.fy}
            r={r.r}
            stroke={r.stroke}
            strokeWidth={r.sw}
            opacity={r.op}
          />
        ))}
      </g>
      <g style={{ mixBlendMode: 'screen' }}>
        {art.dots.map((d, i) => (
          <circle key={`d${i}`} cx={d.cx} cy={d.cy} r={d.r} fill={d.fill} opacity={d.op} />
        ))}
      </g>
    </svg>
  );
}
