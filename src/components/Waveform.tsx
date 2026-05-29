'use client';

import { useMemo } from 'react';
import { waveformBars } from '@/lib/visual';

interface WaveformProps {
  seed: string;
  /** 0..1 — portion rendered in accent (played) */
  progress?: number;
  bars?: number;
  className?: string;
  onSeek?: (ratio: number) => void;
}

export function Waveform({
  seed,
  progress = 0,
  bars = 48,
  className = '',
  onSeek,
}: WaveformProps) {
  const heights = useMemo(() => waveformBars(seed, bars), [seed, bars]);

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(ratio);
  }

  return (
    <div
      onClick={handleClick}
      className={`flex h-full items-center gap-[2px] ${onSeek ? 'cursor-pointer' : ''} ${className}`}
      aria-hidden
    >
      {heights.map((h, i) => {
        const played = i / heights.length < progress;
        return (
          <span
            key={i}
            className="flex-1 rounded-full transition-colors"
            style={{
              height: `${Math.round(h * 100)}%`,
              backgroundColor: played
                ? 'var(--accent)'
                : 'rgba(255,255,255,0.18)',
            }}
          />
        );
      })}
    </div>
  );
}
