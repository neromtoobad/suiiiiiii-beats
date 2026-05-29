'use client';

import Link from 'next/link';
import { LICENSE_LABELS } from '@/types/beat';
import type { BeatListing } from '@/types/beat';
import { BeatCover } from './BeatCover';
import { Waveform } from './Waveform';
import { Heart, Cart } from './icons';

interface NowPlayingHeroProps {
  listing: BeatListing | null;
  onPlay?: () => void;
  onBuy?: (listingId: string) => void;
  purchasing?: boolean;
}

export function NowPlayingHero({
  listing,
  onPlay,
  onBuy,
  purchasing,
}: NowPlayingHeroProps) {
  if (!listing) {
    return (
      <div className="surface flex h-56 items-center justify-center rounded-2xl text-center text-sm text-fg-muted md:h-64">
        Drop the first beat to fill the hero.
      </div>
    );
  }

  const priceSui = (Number(listing.priceMist) / 1_000_000_000).toFixed(2);
  const sellerShort = `${listing.seller.slice(0, 6)}…${listing.seller.slice(-4)}`;

  return (
    <section className="surface flex flex-col gap-5 rounded-2xl p-4 shadow-card sm:flex-row sm:gap-6 sm:p-6">
      <BeatCover
        seed={listing.walrusBlobId}
        onPlay={onPlay}
        playSize="lg"
        rounded="rounded-xl"
        className="w-full sm:w-44 md:w-52"
      />

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
            Featured
          </div>
          <Link
            href={`/beat/${listing.listingId}`}
            className="font-display text-2xl font-bold leading-tight tracking-tight text-fg hover:underline md:text-4xl"
          >
            {listing.title}
          </Link>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
            <span className="rounded bg-surface-2 px-2 py-1 font-medium text-fg">
              {listing.genre}
            </span>
            <span className="rounded bg-surface-2 px-2 py-1 font-medium text-fg">
              <span className="font-mono tabular">{listing.bpm}</span> BPM
            </span>
            <span>{LICENSE_LABELS[listing.licenseType]} license</span>
            <span>·</span>
            <span className="font-mono">{sellerShort}</span>
          </div>
        </div>

        <div className="hidden h-12 items-center sm:flex">
          <Waveform seed={listing.walrusBlobId} bars={64} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-fg-muted">
              Price
            </div>
            <div className="font-mono text-xl font-semibold tabular text-fg">
              {priceSui}
              <span className="ml-1 text-sm font-normal text-fg-muted">SUI</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Like"
              className="grid h-10 w-10 place-items-center rounded-lg border border-hairline text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <Heart className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onBuy?.(listing.listingId)}
              disabled={purchasing || !onBuy || !listing.active}
              className="btn-accent"
            >
              <Cart className="h-4 w-4" />
              {!listing.active ? 'Sold' : purchasing ? 'Buying…' : 'Buy beat'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
