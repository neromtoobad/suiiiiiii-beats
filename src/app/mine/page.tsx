'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { fetchOwnedBeats, fetchListings } from '@/lib/marketplace';
import { Sidebar } from '@/components/Sidebar';
import { WalletConnect } from '@/components/WalletConnect';
import { AudioPlayer } from '@/components/AudioPlayer';
import { DownloadButton } from '@/components/DownloadButton';
import { Briefcase } from '@/components/icons';
import { LICENSE_LABELS } from '@/types/beat';
import type { OwnedBeat, BeatListing } from '@/types/beat';

const network = process.env.NEXT_PUBLIC_WALRUS_NETWORK || 'testnet';

function short(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function toSui(mist: bigint) {
  return (Number(mist) / 1_000_000_000).toFixed(2);
}

export default function MyBeatsPage() {
  const account = useCurrentAccount();
  const address = account?.address;

  const [owned, setOwned] = useState<OwnedBeat[]>([]);
  const [myListings, setMyListings] = useState<BeatListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!address) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([fetchOwnedBeats(address), fetchListings()])
      .then(([ownedBeats, listings]) => {
        if (cancelled) return;
        setOwned(ownedBeats);
        setMyListings(
          listings.filter(
            (l) => l.seller.toLowerCase() === address.toLowerCase(),
          ),
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load your beats',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [address]);

  return (
    <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-6 md:px-6 md:py-6">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-2">
            <h1 className="font-display text-4xl font-bold tracking-tight text-white md:text-5xl">
              My Beats
            </h1>
            <Briefcase className="h-6 w-6 text-accent" />
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition-colors hover:border-white/20 hover:text-white sm:inline-flex"
            >
              Browse beats
            </Link>
            <WalletConnect />
          </div>
        </header>

        {!address && (
          <div className="glass-strong flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-16 text-center motion-safe:animate-fade-up">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20">
              <Briefcase className="h-6 w-6" />
            </div>
            <div className="font-display text-base font-semibold text-white">
              Connect your wallet
            </div>
            <p className="max-w-sm text-sm text-white/50">
              Your purchased beats and your listings live on-chain. Connect to
              see them.
            </p>
            <div className="mt-2">
              <WalletConnect />
            </div>
          </div>
        )}

        {address && error && (
          <div className="flex items-start justify-between gap-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <div className="min-w-0 break-words">{error}</div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="shrink-0 text-xs text-red-200 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {address && loading && <LibrarySkeleton />}

        {address && !loading && (
          <>
            <section className="flex flex-col gap-4 motion-safe:animate-fade-up">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-lg font-semibold text-white">
                  Purchased{' '}
                  <span className="font-mono text-sm font-normal tabular text-white/40">
                    {owned.length}
                  </span>
                </h2>
              </div>

              {owned.length === 0 ? (
                <div className="glass rounded-2xl px-6 py-12 text-center">
                  <p className="text-sm text-white/50">
                    You haven&apos;t bought any beats yet. When you do, the NFT
                    lands in your wallet and the audio shows up right here.
                  </p>
                  <Link href="/" className="btn-accent mt-3">
                    Browse beats
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {owned.map((beat) => (
                    <div
                      key={beat.objectId}
                      className="glass flex flex-col gap-4 rounded-2xl p-5 transition-all duration-200 ease-spring hover:-translate-y-0.5 hover:border-white/15"
                    >
                      <div>
                        <div className="font-display text-lg font-semibold text-white">
                          {beat.title}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-gray-300">
                            {beat.genre}
                          </span>
                          <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-gray-300">
                            <span className="font-mono tabular">{beat.bpm}</span>{' '}
                            BPM
                          </span>
                          <span className="text-xs text-gray-400">
                            {LICENSE_LABELS[beat.licenseType]} license
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-white/40">
                          by <span className="font-mono">{short(beat.creator)}</span>
                        </div>
                      </div>

                      <AudioPlayer
                        key={beat.walrusBlobId}
                        blobId={beat.walrusBlobId}
                      />

                      <div className="flex flex-wrap items-center gap-3">
                        <DownloadButton
                          blobId={beat.walrusBlobId}
                          title={beat.title}
                        />
                        <a
                          href={`https://suiscan.xyz/${network}/object/${beat.objectId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs text-accent underline"
                        >
                          View NFT
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-4 motion-safe:animate-fade-up">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-lg font-semibold text-white">
                  Listed by you{' '}
                  <span className="font-mono text-sm font-normal tabular text-white/40">
                    {myListings.length}
                  </span>
                </h2>
              </div>

              {myListings.length === 0 ? (
                <div className="glass rounded-2xl px-6 py-12 text-center">
                  <p className="text-sm text-white/50">
                    No active listings under your wallet.
                  </p>
                  <Link href="/upload" className="btn-accent mt-3">
                    List a beat
                  </Link>
                </div>
              ) : (
                <div className="glass flex flex-col gap-1 rounded-2xl p-3">
                  {myListings.map((l) => (
                    <Link
                      key={l.listingId}
                      href={`/beat/${l.listingId}`}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-white/5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-white">
                          {l.title}
                        </div>
                        <div className="mt-0.5 text-xs text-white/40">
                          {l.genre} ·{' '}
                          <span className="font-mono tabular">{l.bpm}</span> BPM
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            l.active
                              ? 'bg-accent/15 text-accent ring-1 ring-accent/20'
                              : 'bg-white/5 text-white/50'
                          }`}
                        >
                          {l.active ? 'Active' : 'Sold'}
                        </span>
                        <span className="font-mono text-sm tabular text-white/80">
                          {toSui(l.priceMist)} SUI
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function LibrarySkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-6 w-32 animate-pulse rounded bg-white/5" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-white/[0.02] p-5"
          >
            <div className="h-5 w-1/2 animate-pulse rounded bg-white/5" />
            <div className="flex gap-2">
              <div className="h-6 w-16 animate-pulse rounded-full bg-white/5" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-white/5" />
            </div>
            <div className="h-12 animate-pulse rounded-md bg-white/5" />
            <div className="h-9 w-36 animate-pulse rounded-md bg-white/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
