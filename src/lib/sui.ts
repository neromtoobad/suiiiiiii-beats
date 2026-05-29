import { SuiJsonRpcClient, JsonRpcHTTPTransport } from '@mysten/sui/jsonRpc';

type SuiNetwork = 'mainnet' | 'testnet' | 'devnet' | 'localnet';

const RPC_URL =
  process.env.NEXT_PUBLIC_SUI_RPC ?? 'https://sui-testnet.gateway.tatum.io';
const API_KEY = process.env.NEXT_PUBLIC_TATUM_API_KEY ?? '';

// Single source of truth for the network, derived from the Tatum RPC URL.
export const SUI_NETWORK: SuiNetwork = RPC_URL.includes('mainnet')
  ? 'mainnet'
  : 'testnet';

// Chain id passed to the wallet for signing (e.g. "sui:mainnet").
export const SUI_CHAIN = `sui:${SUI_NETWORK}` as `sui:${SuiNetwork}`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Tatum's gateway rejects three SDK headers via CORS and rate-limits the free
// tier (HTTP 429). This wrapper strips those headers and transparently retries
// 429 / 5xx responses with exponential backoff + jitter so transient limits
// don't surface as "Unexpected status code: 429" errors.
const resilientFetch: typeof fetch = async (input, init) => {
  if (init?.headers) {
    const h = new Headers(init.headers);
    h.delete('Client-Sdk-Type');
    h.delete('Client-Sdk-Version');
    h.delete('Client-Request-Method');
    init = { ...init, headers: h };
  }

  const maxAttempts = 4;
  let res = await fetch(input, init);
  for (let attempt = 1; attempt < maxAttempts; attempt++) {
    if (res.status !== 429 && res.status < 500) return res;
    const retryAfter = Number(res.headers.get('retry-after'));
    const backoff =
      retryAfter > 0
        ? retryAfter * 1000
        : 400 * 2 ** (attempt - 1) + Math.random() * 200;
    await sleep(backoff);
    res = await fetch(input, init);
  }
  return res;
};

export const suiClient = new SuiJsonRpcClient({
  network: SUI_NETWORK,
  transport: new JsonRpcHTTPTransport({
    url: RPC_URL,
    fetch: resilientFetch,
    rpc: API_KEY ? { headers: { 'x-api-key': API_KEY } } : undefined,
  }),
});

export async function getLatestCheckpoint(): Promise<string> {
  return suiClient.getLatestCheckpointSequenceNumber();
}
