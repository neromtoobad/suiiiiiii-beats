'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  SuiClientProvider,
  WalletProvider,
  lightTheme,
} from '@mysten/dapp-kit';
import { suiClient } from '@/lib/sui';

// Dark theme for the dapp-kit connect modal so it matches the app instead of
// flashing a white dialog. Built off lightTheme to guarantee a complete shape.
const darkTheme = {
  ...lightTheme,
  blurs: {
    modalOverlay: 'blur(8px)',
  },
  backgroundColors: {
    primaryButton: 'rgba(255,255,255,0.06)',
    primaryButtonHover: 'rgba(255,255,255,0.1)',
    outlineButtonHover: 'rgba(255,255,255,0.06)',
    modalOverlay: 'rgba(2,1,22,0.74)',
    modalPrimary: '#0b0942',
    modalSecondary: '#040231',
    iconButton: 'transparent',
    iconButtonHover: 'rgba(255,255,255,0.08)',
    dropdownMenu: '#0b0942',
    dropdownMenuSeparator: 'rgba(255,255,255,0.08)',
    walletItemSelected: 'rgba(34,211,238,0.16)',
    walletItemHover: 'rgba(255,255,255,0.06)',
  },
  borderColors: {
    outlineButton: 'rgba(255,255,255,0.12)',
  },
  colors: {
    primaryButton: '#f8fafc',
    outlineButton: '#f8fafc',
    iconButton: '#f8fafc',
    body: '#f8fafc',
    bodyMuted: '#94a3b8',
    bodyDanger: '#ff794b',
  },
  shadows: {
    primaryButton: '0px 4px 12px rgba(0,0,0,0.4)',
    walletItemSelected: '0px 2px 6px rgba(0,0,0,0.4)',
  },
};

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <SuiClientProvider
        networks={{ testnet: suiClient }}
        defaultNetwork="testnet"
      >
        <WalletProvider
          autoConnect
          theme={darkTheme}
          preferredWallets={[
            'OKX Wallet',
            'Sui Wallet',
            'Suiet',
            'Phantom',
            'Slush',
          ]}
        >
          {children}
        </WalletProvider>
      </SuiClientProvider>
    </QueryClientProvider>
  );
}
