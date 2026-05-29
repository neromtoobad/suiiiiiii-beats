'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
} from '@mysten/dapp-kit';
import { fetchListings, buildPurchaseTx, isStoreOwner } from '@/lib/marketplace';
import { SUI_CHAIN } from '@/lib/sui';
import { Sidebar } from '@/components/Sidebar';
import { NowPlayingHero } from '@/components/NowPlayingHero';
import { BeatTable } from '@/components/BeatTable';
import { PlayerBar } from '@/components/PlayerBar';
import { WalletConnect } from '@/components/WalletConnect';
import { MusicNote, Search, Upload } from '@/components/icons';
import type { BeatListing } from '@/types/beat';

const network = process.env.NEXT_PUBLIC_WALRUS_NETWORK || 'testnet';
const packageId = process.env.NEXT_PUBLIC_MARKETPLACE_PACKAGE_ID;
const deployed = packageId && packageId !== 'pending';

export default function MarketplacePage() {
  const account = useCurrentAccount();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const [listings, setListings] = useState<BeatListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [purchaseDigest, setPurchaseDigest] = useState<string | null>(null);
  const [purchasedListingId, setPurchasedListingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [playNonce, setPlayNonce] = useState(0);
  const [query, setQuery] = useState('');

  function selectAndPlay(listingId: string) {
    setCurrentId(listingId);
    setPlayNonce((n) => n + 1);
  }

  useEffect(() => {
    if (!deployed) {
      setError(
        'Marketplace not yet deployed. Set NEXT_PUBLIC_MARKETPLACE_PACKAGE_ID in .env.local.',
      );
      setLoading(false);
      return;
    }
    fetchListings()
      .then((data) => {
        // Show the whole catalog, available beats first; sold ones stay
        // visible (clearly marked) so the marketplace never looks empty.
        const sorted = [...data].sort(
          (a, b) => Number(b.active) - Number(a.active),
        );
        setListings(sorted);
        const firstActive = sorted.find((l) => l.active) ?? sorted[0];
        setCurrentId(firstActive?.listingId ?? null);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load listings'),
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.genre.toLowerCase().includes(q),
    );
  }, [listings, query]);

  const current =
    listings.find((l) => l.listingId === currentId) ?? filtered[0] ?? null;

  async function handleBuy(listingId: string) {
    if (purchasing) return;
    if (!account) {
      setError('Connect your wallet to purchase a beat.');
      return;
    }
    const listing = listings.find((l) => l.listingId === listingId);
    if (!listing) return;

    try {
      setError(null);
      setPurchasing(listingId);
      const tx = buildPurchaseTx(listingId, listing.priceMist);
      tx.setSender(account.address);
      const result = await signAndExecute({
        transaction: tx,
        chain: SUI_CHAIN,
      });
      setPurchaseDigest(result.digest);
      setPurchasedListingId(listingId);
      const updated = await fetchListings(true);
      const sorted = [...updated].sort(
        (a, b) => Number(b.active) - Number(a.active),
      );
      setListings(sorted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Purchase failed');
    } finally {
      setPurchasing(null);
    }
  }

  return (
    <div className="mx-auto flex max-w-[1400px] gap-6 px-4 pb-28 pt-6 md:px-6">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Suiiiiiii Beats"
              className="h-10 w-auto mix-blend-screen md:hidden"
            />
            <div className="glass hidden items-center gap-2 rounded-xl px-3 py-2 text-sm text-fg/80 transition-colors focus-within:border-accent/60 md:flex">
              <Search className="h-4 w-4 text-fg-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title or genre"
                className="w-48 bg-transparent text-sm text-fg placeholder-fg-muted/60 outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isStoreOwner(account?.address) && (
              <Link href="/upload" className="btn-accent">
                <Upload className="h-4 w-4" />
                <span className="hidden sm:inline">List a beat</span>
              </Link>
            )}
            <WalletConnect />
          </div>
        </header>

        {purchaseDigest && (
          <div className="flex flex-col gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <div className="font-display font-semibold text-fg">
                Beat purchased — the NFT is now in your wallet.
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {purchasedListingId && (
                  <Link
                    href={`/beat/${purchasedListingId}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-accent/90"
                  >
                    View / Download
                  </Link>
                )}
                <a
                  href={`https://suiscan.xyz/${network}/tx/${purchaseDigest}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-xs text-accent underline"
                >
                  View tx on Suiscan
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPurchaseDigest(null);
                setPurchasedListingId(null);
              }}
              className="shrink-0 text-xs text-white/60 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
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

        {loading ? (
          <>
            <HeroSkeleton />
            <TableSkeleton />
          </>
        ) : filtered.length === 0 ? (
          <EmptyState query={query} />
        ) : (
          <div className="flex flex-col gap-6 motion-safe:animate-fade-up">
            <NowPlayingHero
              listing={current}
              onPlay={() => current && selectAndPlay(current.listingId)}
              onBuy={handleBuy}
              purchasing={purchasing === current?.listingId}
            />
            <BeatTable
              listings={filtered}
              currentId={current?.listingId}
              onSelect={selectAndPlay}
              onBuy={handleBuy}
              purchasingId={purchasing}
            />
          </div>
        )}
      </div>

      <PlayerBar
        listing={current}
        playNonce={playNonce}
        onBuy={handleBuy}
        purchasing={purchasing === current?.listingId}
      />
    </div>
  );
}

function HeroSkeleton() {
  return <div className="surface h-56 animate-pulse rounded-2xl md:h-64" />;
}

function TableSkeleton() {
  return (
    <div className="glass flex flex-col gap-1 rounded-2xl p-3">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl px-3 py-3"
        >
          <div className="h-9 w-9 animate-pulse rounded-full bg-white/5" />
          <div className="h-4 flex-1 animate-pulse rounded bg-white/5" />
          <div className="hidden h-4 w-20 animate-pulse rounded bg-white/5 md:block" />
          <div className="hidden h-4 w-10 animate-pulse rounded bg-white/5 md:block" />
          <div className="hidden h-8 w-24 animate-pulse rounded-lg bg-white/5 md:block" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="glass flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-16 text-center motion-safe:animate-fade-up">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20">
        <MusicNote className="h-6 w-6" />
      </div>
      <div className="font-display text-base font-semibold text-white">
        {query ? `No beats match “${query}”` : 'No beats listed yet'}
      </div>
      <p className="max-w-sm text-sm text-white/50">
        {query
          ? 'Try a different title or genre.'
          : 'Be the first to drop one. Audio lives on Walrus, ownership lives on Sui.'}
      </p>
      {!query && (
        <Link href="/upload" className="btn-accent mt-2">
          List a beat
        </Link>
      )}
    </div>
  );
}
