export interface BeatMetadata {
  title: string;
  bpm: number;
  genre: string;
  walrusBlobId: string;
  licenseType: 0 | 1 | 2;
  priceMist: bigint;
}

export interface BeatListing {
  listingId: string;
  seller: string;
  priceMist: bigint;
  walrusBlobId: string;
  title: string;
  bpm: number;
  genre: string;
  licenseType: 0 | 1 | 2;
  active: boolean;
  createdAt: number;
}

// A BeatNFT object the connected wallet owns (i.e. a beat it purchased).
export interface OwnedBeat {
  objectId: string;
  title: string;
  bpm: number;
  genre: string;
  walrusBlobId: string;
  licenseType: 0 | 1 | 2;
  creator: string;
  createdAt: number;
}

export const LICENSE_LABELS = { 0: 'Personal', 1: 'Commercial', 2: 'Exclusive' };
