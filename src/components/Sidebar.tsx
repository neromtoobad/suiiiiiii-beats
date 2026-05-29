'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { isStoreOwner } from '@/lib/marketplace';
import { MusicNote, Briefcase, Upload, ExternalLink } from './icons';

const navItems = [
  { href: '/', label: 'Beats', icon: MusicNote },
  { href: '/upload', label: 'List', icon: Upload },
  { href: '/mine', label: 'Mine', icon: Briefcase },
];

const network = process.env.NEXT_PUBLIC_WALRUS_NETWORK || 'testnet';
const marketplaceId = process.env.NEXT_PUBLIC_MARKETPLACE_OBJECT_ID;
const contractUrl = marketplaceId
  ? `https://suiscan.xyz/${network}/object/${marketplaceId}`
  : null;

export function Sidebar() {
  const pathname = usePathname();
  const account = useCurrentAccount();
  const initials = account
    ? `${account.address.slice(2, 4)}${account.address.slice(-2)}`.toUpperCase()
    : null;

  return (
    <aside className="surface sticky top-6 hidden h-[calc(100dvh-8rem)] w-56 shrink-0 flex-col justify-between rounded-2xl p-4 md:flex">
      <div className="flex flex-col gap-6">
        <Link href="/" className="block px-1 pt-1" aria-label="Suiiiiiii Beats — home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Suiiiiiii Beats"
            className="w-full mix-blend-screen"
          />
        </Link>

        <nav className="flex flex-col gap-0.5">
          {navItems
            .filter(
              (item) =>
                item.href !== '/upload' || isStoreOwner(account?.address),
            )
            .map(({ href, label, icon: Icon }) => {
            const base = href.split('?')[0];
            const isQueryShortcut = href.includes('?');
            const active = isQueryShortcut
              ? false
              : base === '/'
                ? pathname === '/'
                : pathname?.startsWith(base);
            return (
              <Link
                key={label}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? 'bg-surface-2 font-medium text-fg'
                    : 'text-fg-muted hover:bg-surface-2 hover:text-fg'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
                )}
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </Link>
            );
          })}

          {contractUrl && (
            <a
              href={contractUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <ExternalLink className="h-5 w-5" />
              <span>Contract</span>
              <span className="ml-auto text-[10px] uppercase tracking-wider text-fg-muted/70 group-hover:text-accent">
                Sui
              </span>
            </a>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border border-hairline px-3 py-2.5">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-[11px] font-semibold text-fg">
          {initials ?? <MusicNote className="h-4 w-4 text-fg-muted" />}
        </div>
        <div className="min-w-0 leading-tight">
          <div className="text-[10px] uppercase tracking-[0.16em] text-fg-muted">
            Producer
          </div>
          <div className="truncate font-mono text-xs font-medium text-fg">
            {account ? `${account.address.slice(0, 6)}…` : 'Not connected'}
          </div>
        </div>
      </div>
    </aside>
  );
}
