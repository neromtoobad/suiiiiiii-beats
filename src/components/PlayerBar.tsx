'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { walrusBlobUrl } from '@/lib/walrus';
import { BeatCover } from './BeatCover';
import { Waveform } from './Waveform';
import { Play, Pause, Cart } from './icons';
import type { BeatListing } from '@/types/beat';

interface PlayerBarProps {
  listing: BeatListing | null;
  /** increments each time the user explicitly asks to play (hero/row click) */
  playNonce: number;
  onBuy?: (listingId: string) => void;
  purchasing?: boolean;
}

function fmt(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function PlayerBar({
  listing,
  playNonce,
  onBuy,
  purchasing,
}: PlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const blobId = listing?.walrusBlobId;

  // Load (but don't auto-play) whenever the selected track changes.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !blobId) return;
    setTime(0);
    setDuration(0);
    setPlaying(false);
    audio.load();
  }, [blobId]);

  // Play in response to an explicit user play action.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !blobId || playNonce === 0) return;
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  }, [playNonce, blobId]);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
  }

  function seek(ratio: number) {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    audio.currentTime = ratio * duration;
    setTime(audio.currentTime);
  }

  if (!listing) return null;

  const priceSui = (Number(listing.priceMist) / 1_000_000_000).toFixed(2);
  const sellerShort = `${listing.seller.slice(0, 6)}…${listing.seller.slice(-4)}`;
  const progress = duration ? time / duration : 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-surface shadow-player">
      <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-2.5 md:gap-5 md:px-6">
        {/* Track info */}
        <div className="flex min-w-0 items-center gap-3 md:w-60">
          <BeatCover
            seed={listing.walrusBlobId}
            className="h-11 w-11"
            rounded="rounded"
            playSize="sm"
          />
          <div className="min-w-0">
            <Link
              href={`/beat/${listing.listingId}`}
              className="block truncate text-sm font-semibold text-fg hover:underline"
            >
              {listing.title}
            </Link>
            <div className="truncate text-xs text-fg-muted">
              {listing.genre} · <span className="font-mono">{sellerShort}</span>
            </div>
          </div>
        </div>

        {/* Play + waveform */}
        <div className="flex flex-1 items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Pause' : 'Play'}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-fg text-bg transition-transform active:scale-95"
          >
            {playing ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 translate-x-[1px]" />
            )}
          </button>

          <div className="hidden h-9 flex-1 items-center md:flex">
            <Waveform
              seed={listing.walrusBlobId}
              progress={progress}
              onSeek={seek}
            />
          </div>

          <div className="hidden shrink-0 font-mono text-xs tabular text-fg-muted lg:block">
            {fmt(time)} / {fmt(duration)}
          </div>
        </div>

        {/* Price + buy */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            <div className="font-mono text-sm font-semibold tabular text-fg">
              {priceSui}
              <span className="ml-1 text-xs font-normal text-fg-muted">SUI</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onBuy?.(listing.listingId)}
            disabled={purchasing || !onBuy || !listing.active}
            className="btn-accent px-3 py-2 text-xs"
          >
            <Cart className="h-4 w-4" />
            <span className="hidden sm:inline">
              {!listing.active ? 'Sold' : purchasing ? 'Buying…' : 'Buy'}
            </span>
          </button>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={walrusBlobUrl(listing.walrusBlobId)}
        preload="metadata"
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="hidden"
      />
    </div>
  );
}
