'use client';

import Link from 'next/link';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { UploadForm } from '@/components/UploadForm';
import { WalletConnect } from '@/components/WalletConnect';
import { isStoreOwner } from '@/lib/marketplace';

export default function UploadPage() {
  const account = useCurrentAccount();
  const owner = isStoreOwner(account?.address);

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 md:px-6 md:py-12">
      <header className="mb-8">
        <Link
          href="/"
          className="mb-3 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-white/60 transition-colors hover:bg-white/5 hover:text-white"
        >
          ← Back to beats
        </Link>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
          List a Beat
        </h1>
      </header>

      {!account ? (
        <div className="surface flex flex-col items-center justify-center gap-4 rounded-2xl px-6 py-16 text-center">
          <div className="font-display text-base font-semibold text-fg">
            Connect your wallet to list a beat
          </div>
          <p className="max-w-sm text-sm text-fg-muted">
            Sign the upload and mint transactions from your connected wallet.
          </p>
          <WalletConnect />
        </div>
      ) : !owner ? (
        <div className="surface flex flex-col items-center justify-center gap-4 rounded-2xl px-6 py-16 text-center">
          <div className="font-display text-base font-semibold text-fg">
            Listing is store-owner only
          </div>
          <p className="max-w-sm text-sm text-fg-muted">
            Only the store owner&apos;s wallet can upload and list beats. You can
            browse the catalogue and buy any beat with your connected wallet.
          </p>
          <Link href="/" className="btn-accent">
            Browse beats
          </Link>
        </div>
      ) : (
        <div className="motion-safe:animate-fade-up">
          <UploadForm />
        </div>
      )}
    </main>
  );
}
