'use client';

import Link from 'next/link';
import { LICENSE_LABELS } from '@/types/beat';
import type { BeatListing } from '@/types/beat';
import { BeatCover } from './BeatCover';
import { Waveform } from './Waveform';
import { Heart, Cart } from './icons';

interface BeatTableProps {
  listings: BeatListing[];
  currentId?: string | null;
  onSelect?: (listingId: string) => void;
  onBuy?: (listingId: string) => void;
  purchasingId?: string | null;
}

export function BeatTable({
  listings,
  currentId,
  onSelect,
  onBuy,
  purchasingId,
}: BeatTableProps) {
  return (
    <div className="surface overflow-hidden rounded-2xl">
      <div className="hidden items-center gap-3 border-b border-hairline px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-fg-muted md:flex">
        <span className="w-12">#</span>
        <span className="flex-1">Title</span>
        <span className="w-24">License</span>
        <span className="w-12 text-right">BPM</span>
        <span className="hidden w-40 lg:block">Waveform</span>
        <span className="w-20 text-right">Price</span>
        <span className="w-24 text-right">Buy</span>
      </div>

      <ul className="divide-y divide-hairline">
        {listings.map((listing) => {
          const isCurrent = listing.listingId === currentId;
          const isBuying = listing.listingId === purchasingId;
          const priceSui = (Number(listing.priceMist) / 1_000_000_000).toFixed(
            2,
          );

          return (
            <li
              key={listing.listingId}
              className={`group relative flex items-center gap-3 px-3 py-2.5 transition-colors md:px-4 ${
                isCurrent ? 'bg-surface-2' : 'hover:bg-surface-2'
              }`}
            >
              {isCurrent && (
                <span className="absolute left-0 top-0 h-full w-[3px] bg-accent" />
              )}

              <BeatCover
                seed={listing.walrusBlobId}
                onPlay={() => onSelect?.(listing.listingId)}
                playing={isCurrent}
                rounded="rounded"
                playSize="sm"
                className="h-12 w-12"
              />

              <div className="flex min-w-0 flex-1 flex-col">
                <Link
                  href={`/beat/${listing.listingId}`}
                  className={`truncate text-sm font-semibold transition-colors hover:text-accent ${
                    isCurrent ? 'text-accent' : 'text-fg'
                  }`}
                >
                  {listing.title}
                </Link>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-fg-muted md:hidden">
                  <span>{LICENSE_LABELS[listing.licenseType]}</span>
                  <span>·</span>
                  <span className="font-mono tabular">{listing.bpm} BPM</span>
                  <span>·</span>
                  <span className="font-mono tabular">{priceSui} SUI</span>
                </div>
              </div>

              <div className="hidden w-24 truncate text-sm text-fg-muted md:block">
                {LICENSE_LABELS[listing.licenseType]}
              </div>

              <div className="hidden w-12 text-right font-mono text-sm tabular text-fg-muted md:block">
                {listing.bpm}
              </div>

              <div className="hidden h-7 w-40 items-center lg:flex">
                <Waveform seed={listing.walrusBlobId} bars={32} />
              </div>

              <div className="hidden w-20 text-right font-mono text-sm font-semibold tabular text-fg md:block">
                {priceSui}
              </div>

              <div className="hidden w-24 items-center justify-end gap-1 md:flex">
                <button
                  type="button"
                  aria-label="Like"
                  className="grid h-8 w-8 place-items-center rounded-md text-fg-muted opacity-0 transition-all hover:bg-surface hover:text-fg group-hover:opacity-100"
                >
                  <Heart className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onBuy?.(listing.listingId)}
                  disabled={isBuying || !onBuy || !listing.active}
                  title={`Buy for ${priceSui} SUI`}
                  className="grid h-8 w-8 place-items-center rounded-md border border-hairline text-fg transition-colors hover:border-accent hover:bg-accent hover:text-bg disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-hairline disabled:hover:bg-transparent disabled:hover:text-fg"
                >
                  <Cart className="h-4 w-4" />
                </button>
              </div>

              {/* mobile cart */}
              <button
                type="button"
                onClick={() => onBuy?.(listing.listingId)}
                disabled={isBuying || !onBuy || !listing.active}
                aria-label={`Buy for ${priceSui} SUI`}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-hairline text-fg disabled:opacity-40 md:hidden"
              >
                <Cart className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
