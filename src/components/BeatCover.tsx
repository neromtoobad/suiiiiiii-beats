'use client';

import { GenerativeCover } from './GenerativeCover';
import { Play } from './icons';

interface BeatCoverProps {
  seed: string;
  className?: string;
  rounded?: string;
  onPlay?: () => void;
  playing?: boolean;
  /** size of the centered play glyph circle */
  playSize?: 'sm' | 'md' | 'lg';
}

const PLAY_SIZES = {
  sm: 'h-7 w-7',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
} as const;

export function BeatCover({
  seed,
  className = '',
  rounded = 'rounded-md',
  onPlay,
  playing = false,
  playSize = 'md',
}: BeatCoverProps) {
  return (
    <div
      className={`group/cover relative aspect-square shrink-0 overflow-hidden ${rounded} ${className}`}
    >
      <GenerativeCover seed={seed} className="absolute inset-0 h-full w-full" />

      {onPlay && (
        <button
          type="button"
          onClick={onPlay}
          aria-label={playing ? 'Now playing' : 'Play'}
          className="absolute inset-0 grid place-items-center bg-black/0 transition-colors hover:bg-black/35"
        >
          {playing ? (
            <span className="flex items-end gap-[2px]" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="w-[3px] origin-bottom rounded-full bg-white motion-safe:animate-equalize"
                  style={{
                    height: [10, 16, 12, 14][i],
                    animationDelay: `${-0.15 * i}s`,
                  }}
                />
              ))}
            </span>
          ) : (
            <span
              className={`grid ${PLAY_SIZES[playSize]} place-items-center rounded-full bg-black/70 text-white opacity-0 transition-opacity group-hover/cover:opacity-100`}
            >
              <Play className="h-1/2 w-1/2 translate-x-[1px]" />
            </span>
          )}
        </button>
      )}
    </div>
  );
}
