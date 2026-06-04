import { Transaction } from '@mysten/sui/transactions';
import { suiClient } from './sui';
import type { BeatMetadata, BeatListing, OwnedBeat } from '../types/beat';

const PACKAGE_ID = process.env.NEXT_PUBLIC_MARKETPLACE_PACKAGE_ID ?? '';
const MARKETPLACE_ID = process.env.NEXT_PUBLIC_MARKETPLACE_OBJECT_ID ?? '';

// Listings hidden from the UI. The on-chain NFT still exists — truly delisting
// it requires the seller to sign a delist_beat tx; this just keeps it out of
// the marketplace, detail, and "listed by you" views.
const HIDDEN_LISTING_IDS = new Set<string>([
  // Test / early listings
  '0x1e59b19f73778198fe63e38c5fd8e7bab560b8eb4f9a96819d0277cf89edf0a8', // "run"
  '0xcf4bdbfe0c14c51aa3ffbda9a16f666cc69b3a2c2148a74086ea15010518c0f3', // "Walkthrough Beat" (test)
  // Beats whose Walrus blob expired (uploaded with the old 3-epoch retention)
  '0xc2f51471f44aff3dd990b681a4daac93c3277a3aa1820ded1a770ceac19112f4', // "Tatum"
  '0x1fa5246bd82c407f396199b351c8fdee8fd27fca1fc897be4112c5596d8059fe', // "dallas"
  '0x66b7876c977824fa1ab6f83393b57a4fb0b5d921d6d1a89273cedd10c461540b', // "carnivals"
  '0x044bd364fe2bac0e3bcc45d37c7b15cee7691e264150ec4493dcb78ea6e8b306', // "wicked"
  '0x6f82d8f75530b9fefd01533c8bcfc26780a2634745cb54d260fa4f39f4aaf9ce', // "late"
]);

// The single store owner allowed to upload/list beats. Everyone else can only
// browse + buy. Set via env so it travels cleanly to mainnet.
const STORE_OWNER = (process.env.NEXT_PUBLIC_STORE_OWNER ?? '').toLowerCase();

export function isStoreOwner(address?: string | null): boolean {
  if (!STORE_OWNER) return false; // not configured → no one is treated as owner
  return !!address && address.toLowerCase() === STORE_OWNER;
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4;
  const padded = pad ? b64 + '='.repeat(4 - pad) : b64;
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToBase64Url(bytes: number[] | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
  let binary = '';
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function buildMintAndListTx(meta: BeatMetadata): Transaction {
  const tx = new Transaction();
  const blobIdBytes = Array.from(base64UrlToBytes(meta.walrusBlobId));

  tx.moveCall({
    target: `${PACKAGE_ID}::beat_marketplace::mint_and_list`,
    arguments: [
      tx.object(MARKETPLACE_ID),
      tx.pure.string(meta.title),
      tx.pure.u64(BigInt(meta.bpm)),
      tx.pure.string(meta.genre),
      tx.pure.vector('u8', blobIdBytes),
      tx.pure.u8(meta.licenseType),
      tx.pure.u64(meta.priceMist),
    ],
  });

  return tx;
}

export function buildPurchaseTx(listingId: string, priceMist: bigint): Transaction {
  const tx = new Transaction();
  const [payment] = tx.splitCoins(tx.gas, [priceMist]);

  tx.moveCall({
    target: `${PACKAGE_ID}::beat_marketplace::purchase_beat`,
    arguments: [
      tx.object(MARKETPLACE_ID),
      tx.pure.address(listingId),
      payment,
    ],
  });

  return tx;
}

// Short-lived cache + in-flight dedupe so navigating between pages (and React
// StrictMode double-mounts in dev) reuses one query instead of hammering Tatum.
let _listingsCache: { data: BeatListing[]; at: number } | null = null;
let _listingsInflight: Promise<BeatListing[]> | null = null;
const LISTINGS_TTL_MS = 15000;

export async function fetchListings(force = false): Promise<BeatListing[]> {
  if (!force) {
    if (_listingsCache && Date.now() - _listingsCache.at < LISTINGS_TTL_MS) {
      return _listingsCache.data;
    }
    if (_listingsInflight) return _listingsInflight;
  }
  const run = queryListings();
  _listingsInflight = run;
  try {
    const data = await run;
    _listingsCache = { data, at: Date.now() };
    return data;
  } finally {
    if (_listingsInflight === run) _listingsInflight = null;
  }
}

async function queryListings(): Promise<BeatListing[]> {
  // One MoveModule query returns all events from our module (BeatListed,
  // BeatSold, BeatDelisted) — single round trip avoids Tatum's per-second
  // rate limit and is faster than 3 parallel calls.
  const result = await suiClient.queryEvents({
    query: { MoveModule: { package: PACKAGE_ID, module: 'beat_marketplace' } },
    order: 'descending',
    limit: 250,
  });

  const listedEvents: typeof result.data = [];
  const inactiveIds = new Set<string>();

  for (const event of result.data) {
    if (event.type.endsWith('::BeatListed')) {
      listedEvents.push(event);
    } else if (
      event.type.endsWith('::BeatSold') ||
      event.type.endsWith('::BeatDelisted')
    ) {
      const p = event.parsedJson as { listing_id: string };
      inactiveIds.add(p.listing_id);
    }
  }

  const visible = listedEvents.filter((event) => {
    const p = event.parsedJson as { listing_id: string };
    return !HIDDEN_LISTING_IDS.has(p.listing_id);
  });

  return visible.slice(0, 50).map((event) => {
    const parsed = event.parsedJson as {
      listing_id: string;
      seller: string;
      price_mist: string;
      walrus_blob_id: number[];
      title: string;
      bpm: string;
      genre: string;
      license_type: number;
      created_at: string;
    };

    return {
      listingId: parsed.listing_id,
      seller: parsed.seller,
      priceMist: BigInt(parsed.price_mist),
      walrusBlobId: bytesToBase64Url(parsed.walrus_blob_id),
      title: parsed.title,
      bpm: Number(parsed.bpm),
      genre: parsed.genre,
      licenseType: parsed.license_type as 0 | 1 | 2,
      active: !inactiveIds.has(parsed.listing_id),
      createdAt: Number(parsed.created_at),
    };
  });
}

// Beats the wallet owns on-chain — i.e. BeatNFT objects it purchased. After a
// purchase the NFT is transferred to the buyer, so it leaves the marketplace
// listings and shows up here instead. This is the canonical "where did my beat
// go" answer.
export async function fetchOwnedBeats(owner: string): Promise<OwnedBeat[]> {
  const beats: OwnedBeat[] = [];
  let cursor: string | null | undefined = null;

  do {
    const result = await suiClient.getOwnedObjects({
      owner,
      filter: { StructType: `${PACKAGE_ID}::beat_marketplace::BeatNFT` },
      options: { showContent: true },
      cursor,
    });

    for (const item of result.data) {
      const content = item.data?.content;
      if (!content || content.dataType !== 'moveObject') continue;

      const f = content.fields as unknown as {
        title: string;
        bpm: string;
        genre: string;
        walrus_blob_id: number[];
        license_type: number;
        creator: string;
        created_at: string;
      };

      beats.push({
        objectId: item.data!.objectId,
        title: f.title,
        bpm: Number(f.bpm),
        genre: f.genre,
        walrusBlobId: bytesToBase64Url(f.walrus_blob_id),
        licenseType: f.license_type as 0 | 1 | 2,
        creator: f.creator,
        createdAt: Number(f.created_at),
      });
    }

    cursor = result.hasNextPage ? result.nextCursor : null;
  } while (cursor);

  return beats.sort((a, b) => b.createdAt - a.createdAt);
}
