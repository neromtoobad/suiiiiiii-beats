// Deterministic visual helpers so every beat gets a stable cover color and
// waveform shape derived from its id/title — no random flicker between renders.

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Flat, saturated cover colors (BeatStars covers are colorful, single-tone).
const COVER_COLORS = [
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#0d9488',
  '#0891b2',
  '#2563eb',
  '#7c3aed',
  '#c026d3',
  '#db2777',
  '#e11d48',
  '#4f46e5',
];

export function coverColor(seed: string): string {
  return COVER_COLORS[hashSeed(seed) % COVER_COLORS.length];
}

// Deterministic bar heights in [0.18, 1] for a fake-but-stable waveform.
export function waveformBars(seed: string, count = 48): number[] {
  let h = hashSeed(seed) || 1;
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = (h ^ (h >>> 13)) >>> 0;
    const v = (h % 1000) / 1000;
    bars.push(0.18 + v * 0.82);
  }
  return bars;
}
