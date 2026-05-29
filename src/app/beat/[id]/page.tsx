'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
} from '@mysten/dapp-kit';
import {
  fetchListings,
  fetchOwnedBeats,
  buildPurchaseTx,
} from '@/lib/marketplace';
import { SUI_CHAIN } from '@/lib/sui';
import { AudioPlayer } from '@/components/AudioPlayer';
import { BeatCover } from '@/components/BeatCover';
import { DownloadButton } from '@/components/DownloadButton';
import { WalletConnect } from '@/components/WalletConnect';
import { Cart } from '@/components/icons';
import { LICENSE_LABELS } from '@/types/beat';
import type { BeatListing } from '@/types/beat';

const network = process.env.NEXT_PUBLIC_WALRUS_NETWORK || 'testnet';

export default function BeatDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const account = useCurrentAccount();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const [listing, setListing] = useState<BeatListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [purchaseDigest, setPurchaseDigest] = useState<string | null>(null);
  const [ownsNft, setOwnsNft] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchListings()
      .then((data) => {
        const found = data.find((l) => l.listingId === id);
        if (found) {
          setListing(found);
        } else {
          setError('Beat not found.');
        }
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load beat'),
      )
      .finally(() => setLoading(false));
  }, [id]);

  // Pay-to-download gate: does the connected wallet actually own this beat's
  // NFT? (i.e. did they purchase it). Re-checked after a purchase completes.
  const blobId = listing?.walrusBlobId;
  const address = account?.address;
  useEffect(() => {
    if (!address || !blobId) {
      setOwnsNft(false);
      return;
    }
    let cancelled = false;
    fetchOwnedBeats(address)
      .then((owned) => {
        if (!cancelled) {
          setOwnsNft(owned.some((b) => b.walrusBlobId === blobId));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [address, blobId, purchaseDigest]);

  // The creator/store owner can always download their own catalog.
  const isCreator =
    !!address &&
    !!listing &&
    address.toLowerCase() === listing.seller.toLowerCase();
  const canDownload = !!purchaseDigest || ownsNft || isCreator;

  async function handleBuy() {
    if (!listing || purchasing) return;
    if (!account) {
      setError('Connect your wallet to purchase.');
      return;
    }
    try {
      setError(null);
      setPurchasing(true);
      const tx = buildPurchaseTx(listing.listingId, listing.priceMist);
      tx.setSender(account.address);
      const result = await signAndExecute({
        transaction: tx,
        chain: SUI_CHAIN,
      });
      setPurchaseDigest(result.digest);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Purchase failed');
    } finally {
      setPurchasing(false);
    }
  }

  const sellerShort = listing
    ? `${listing.seller.slice(0, 6)}…${listing.seller.slice(-4)}`
    : '';
  const priceSui = listing
    ? (Number(listing.priceMist) / 1_000_000_000).toFixed(2)
    : '';

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-12">
      <header className="mb-8 flex items-start justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-white/60 transition-colors hover:bg-white/5 hover:text-white"
        >
          ← Back to beats
        </Link>
        <WalletConnect />
      </header>

      {loading && (
        <div className="glass-strong flex flex-col gap-6 rounded-2xl p-6 md:p-8">
          <div className="h-8 w-1/2 animate-pulse rounded bg-white/5" />
          <div className="flex gap-2">
            <div className="h-6 w-16 animate-pulse rounded-full bg-white/5" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-white/5" />
          </div>
          <div className="h-12 animate-pulse rounded-md bg-white/5" />
          <div className="h-10 w-32 animate-pulse rounded-md bg-white/5" />
        </div>
      )}

      {!loading && !listing && (
        <div className="glass-strong rounded-2xl px-6 py-16 text-center">
          <div className="font-display text-base font-semibold text-white">
            Beat not found
          </div>
          <p className="mt-2 text-sm text-white/50">
            {error || 'This listing does not exist or is no longer available.'}
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-sm text-accent underline hover:text-white"
          >
            Browse all beats
          </Link>
        </div>
      )}

      {listing && (
        <div className="surface flex flex-col gap-6 rounded-2xl p-6 shadow-card md:p-8 motion-safe:animate-fade-up">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <BeatCover
              seed={listing.walrusBlobId}
              rounded="rounded-xl"
              className="w-full sm:w-40 md:w-48"
            />
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-fg md:text-3xl">
                {listing.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-surface-2 px-2.5 py-1 text-xs text-fg">
                  {listing.genre}
                </span>
                <span className="rounded bg-surface-2 px-2.5 py-1 text-xs text-fg">
                  <span className="font-mono tabular">{listing.bpm}</span> BPM
                </span>
                <span className="text-xs text-fg-muted">
                  {LICENSE_LABELS[listing.licenseType]} license
                </span>
              </div>
              <div className="mt-1 text-xs text-fg-muted">
                by <span className="font-mono">{sellerShort}</span>
              </div>
            </div>
          </div>

          <AudioPlayer
            key={listing.walrusBlobId}
            blobId={listing.walrusBlobId}
            title="Preview"
          />

          {canDownload ? (
            <div className="flex flex-col gap-3 rounded-xl border border-accent/30 bg-accent/[0.08] p-4">
              <div>
                <div className="font-display font-semibold text-fg">
                  {isCreator && !ownsNft && !purchaseDigest
                    ? 'Your beat.'
                    : 'You own this beat.'}
                </div>
                <p className="mt-1 text-sm text-fg-muted">
                  {isCreator && !ownsNft && !purchaseDigest
                    ? 'You listed this beat. The audio lives permanently on Walrus.'
                    : 'The NFT is in your wallet. The audio file is permanently on Walrus.'}
                </p>
              </div>
              <DownloadButton
                blobId={listing.walrusBlobId}
                title={listing.title}
              />
              <a
                href={`https://suiscan.xyz/${network}/object/${listing.listingId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all font-mono text-xs text-accent underline"
              >
                View NFT on Suiscan
              </a>
              {purchaseDigest && (
                <a
                  href={`https://suiscan.xyz/${network}/tx/${purchaseDigest}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all font-mono text-xs text-accent underline"
                >
                  Tx: {purchaseDigest}
                </a>
              )}
            </div>
          ) : listing.active ? (
            <div className="flex items-end justify-between gap-4 rounded-xl border border-hairline bg-surface-2 p-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-fg-muted">
                  Price
                </div>
                <div className="font-mono text-2xl font-semibold tabular text-fg">
                  {priceSui}{' '}
                  <span className="text-base font-normal text-fg-muted">
                    SUI
                  </span>
                </div>
                <p className="mt-1 text-xs text-fg-muted">
                  Pay in SUI to get the NFT + downloadable audio.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBuy}
                disabled={purchasing}
                className="btn-accent px-5"
              >
                <Cart className="h-4 w-4" />
                {purchasing ? 'Purchasing…' : 'Buy beat'}
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-hairline bg-surface-2 p-4">
              <div className="font-display font-semibold text-fg">Sold</div>
              <p className="mt-1 text-sm text-fg-muted">
                This beat has been purchased by someone else. Only the owner can
                download it.
              </p>
            </div>
          )}

          {error && !purchaseDigest && (
            <div className="flex items-start justify-between gap-3 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              <div className="min-w-0 break-words">{error}</div>
              <button
                type="button"
                onClick={() => setError(null)}
                className="shrink-0 text-xs text-red-200 underline hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
