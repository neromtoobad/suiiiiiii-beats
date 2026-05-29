'use client';

import { LICENSE_LABELS } from '@/types/beat';
import type { BeatListing } from '@/types/beat';

interface BeatCardProps {
  listing: BeatListing;
  onBuy?: (listingId: string) => void;
}

export function BeatCard({ listing, onBuy }: BeatCardProps) {
  const priceSui = (Number(listing.priceMist) / 1_000_000_000).toFixed(2);
  const license = LICENSE_LABELS[listing.licenseType];

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-[#222] bg-[#111] p-5">
      <h3 className="text-lg font-bold text-white">{listing.title}</h3>

      <div className="flex flex-wrap items-center gap-2">
        {listing.genre && (
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-gray-300">
            {listing.genre}
          </span>
        )}
        <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-gray-300">
          {listing.bpm} BPM
        </span>
        <span className="text-xs text-gray-400">{license} license</span>
      </div>

      <div className="mt-auto flex items-end justify-between">
        <div>
          <div className="text-xs text-gray-400">Price</div>
          <div className="text-lg font-semibold text-white">
            {priceSui}{' '}
            <span className="text-sm font-normal text-gray-400">SUI</span>
          </div>
        </div>
        {onBuy && (
          <button
            type="button"
            onClick={() => onBuy(listing.listingId)}
            className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-black transition-colors hover:bg-accent/90"
          >
            Buy
          </button>
        )}
      </div>
    </div>
  );
}
