'use client';

import { useState } from 'react';
import {
  ConnectModal,
  useCurrentAccount,
  useDisconnectWallet,
} from '@mysten/dapp-kit';

export function WalletConnect() {
  const account = useCurrentAccount();
  const { mutate: disconnect } = useDisconnectWallet();
  const [open, setOpen] = useState(false);

  if (account) {
    const { address } = account;
    const truncated = `${address.slice(0, 6)}…${address.slice(-4)}`;
    return (
      <button
        type="button"
        onClick={() => disconnect()}
        title={`${address} — click to disconnect`}
        className="group glass inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-white transition-all duration-200 ease-spring hover:-translate-y-px hover:border-white/20"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
        </span>
        <span className="font-mono tracking-tight">{truncated}</span>
        <span className="text-[11px] text-white/40 transition-colors group-hover:text-white/70">
          Disconnect
        </span>
      </button>
    );
  }

  return (
    <ConnectModal
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          className="glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 ease-spring hover:-translate-y-px hover:border-accent/50 hover:text-accent"
        >
          <span className="h-2 w-2 rounded-full bg-white/30" />
          Connect Wallet
        </button>
      }
    />
  );
}
