type WalrusNetwork = 'mainnet' | 'testnet';

const network: WalrusNetwork =
  (process.env.NEXT_PUBLIC_WALRUS_NETWORK as WalrusNetwork) || 'testnet';

// Walrus aggregator (reads) + publisher (writes) base URLs. Public Walrus
// endpoints move around — especially on mainnet, where storing costs WAL — so
// both are env-overridable. Defaults are the current public hosts per network.
const AGGREGATOR_BASE =
  process.env.NEXT_PUBLIC_WALRUS_AGGREGATOR ??
  (network === 'mainnet'
    ? 'https://aggregator.walrus-mainnet.walrus.space'
    : 'https://aggregator.walrus-testnet.walrus.space');

const PUBLISHER_BASE =
  process.env.NEXT_PUBLIC_WALRUS_PUBLISHER ??
  (network === 'mainnet'
    ? 'https://publisher.walrus-mainnet.walrus.space'
    : 'https://publisher.walrus-testnet.walrus.space');

export async function uploadAudioBlob(
  audioBytes: Uint8Array,
  epochs: number = 53,
): Promise<string> {
  const res = await fetch(`${PUBLISHER_BASE}/v1/blobs?epochs=${epochs}`, {
    method: 'PUT',
    body: audioBytes as BlobPart,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`Walrus publisher ${res.status}: ${text}`);
  }
  const data = await res.json();
  const blobId =
    data?.newlyCreated?.blobObject?.blobId ??
    data?.alreadyCertified?.blobId;
  if (!blobId) {
    throw new Error(
      `Walrus publisher response missing blobId: ${JSON.stringify(data).slice(0, 200)}`,
    );
  }
  return blobId;
}

export async function fetchAudioBlob(blobId: string): Promise<Blob> {
  const res = await fetch(walrusBlobUrl(blobId));
  if (!res.ok) {
    throw new Error(`Walrus aggregator ${res.status}`);
  }
  return res.blob();
}

export function walrusBlobUrl(blobId: string): string {
  return `${AGGREGATOR_BASE}/v1/blobs/${blobId}`;
}
