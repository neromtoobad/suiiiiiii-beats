# Suiiiiiii Beats

An on-chain beat marketplace on Sui. A producer (the store owner) uploads beats; the audio file itself lives on **Walrus**, and each beat is minted as an **NFT on Sui**. Anyone can browse and preview, but to download a beat you pay in **SUI** — that transfers the NFT to you and unlocks the audio. Every Sui RPC call goes through the **Tatum** gateway.

Built for the Tatum x Walrus hackathon. Codename: WalrusBeat.

> **Network note:** The hackathon targets Sui mainnet, but Sui mainnet RPC and withdrawals were suspended during the build window, so the live demo runs on **Sui Testnet**. The app is network-agnostic — RPC, chain id, and Walrus endpoints are all env-driven, so moving to mainnet is a config change plus one contract redeploy, no code changes.

---

## The model

- **One uploader.** Only the store-owner wallet can list beats. Everyone else browses and buys. This is enforced both in the UI and on-chain (`mint_and_list` asserts the caller is the marketplace owner).
- **Preview is free, download is paid.** The marketplace and beat pages stream a preview from Walrus. The download button only appears once your wallet owns the beat's NFT (i.e. you purchased it) or you're the creator.
- **The audio is the asset.** The real MP3/WAV is stored on Walrus and its blob id is carried on-chain inside the NFT — not a URL, not metadata pointing elsewhere.

### Flow

```
Upload (owner)
  audio file ──PUT──▶ Walrus publisher ──▶ blobId
  blobId + metadata ──mint_and_list──▶ Sui: BeatNFT + BeatListing  (event: BeatListed)

Browse / preview (anyone)
  Tatum RPC queryEvents ──▶ listings
  <audio src> ◀──GET── Walrus aggregator   (stream preview)

Purchase (buyer)
  pay SUI ──purchase_beat──▶ fee split + NFT transferred to buyer  (event: BeatSold)

Download (owner of the NFT)
  Tatum RPC getOwnedObjects ──▶ confirms ownership ──▶ unlock
  fetch blob ◀──GET── Walrus aggregator ──▶ save file
```

---

## How Walrus is used

The audio blob is the product. On upload, the file is written to a Walrus publisher (`PUT /v1/blobs`), which returns a 32-byte `blobId`. That id is decoded to bytes and stored on-chain in the `BeatNFT.walrus_blob_id` field, so the NFT *is* the claim to a specific Walrus blob. Reads (preview + download) come straight from a Walrus aggregator (`GET /v1/blobs/{blobId}`).

- Storage client: `src/lib/walrus.ts` (aggregator + publisher, both env-overridable).
- On-chain proof: `walrus_blob_id: vector<u8>` on `BeatNFT` and in the `BeatListed` event.
- Example live blob (the "late" beat, ~7.9 MB MP3): `https://aggregator.walrus-testnet.walrus.space/v1/blobs/mH-B9pkY7vr7U7itam2-2yHJJ9jgsgqttMcjkamcM5U`

## How Tatum is used

Every Sui read and write goes through the Tatum Sui RPC gateway (`https://sui-mainnet.gateway.tatum.io` / `sui-testnet...`) with the API key in the `x-api-key` header.

- Client: `src/lib/sui.ts` builds a `SuiJsonRpcClient` over a custom `fetch` that (a) strips the three SDK headers Tatum's CORS rejects and (b) retries `429`/`5xx` with exponential backoff so the free-tier rate limit never surfaces as an error.
- Calls routed through Tatum: `queryEvents` (marketplace listings), `getOwnedObjects` (the buyer's library + the download gate), `getObject`/`getBalance`, and transaction execution via the wallet adapter.

---

## Smart contract (Sui Testnet)

Move package `walrusbeat::beat_marketplace` — source in [`contracts/sources/beat_marketplace.move`](contracts/sources/beat_marketplace.move).

| Item | Value |
| --- | --- |
| Package ID | `0x007c71f05b729b59df290fe72e23d2c01fad8575a2472e7f7aa35e098f633129` |
| Marketplace object (shared) | `0x05cf99a8796660bd86f86342e7d3c1aa5ff4fba152c69f7c437e393e14217ed4` |
| Store owner | `0x0f52e6cbc4aa46a5319822b9dca02a8a5341d729cf0ad5bc65ffade98ffa5c4a` |
| Platform fee | 2.5% (`fee_bps = 250`) |

Objects: `BeatNFT` (title, bpm, genre, `walrus_blob_id`, license type, creator, created_at), `BeatListing` (wraps the NFT in the shared `Marketplace` table), `Marketplace` (owner, fee config, listings table).

Entry points:
- `mint_and_list(...)` — owner-only; mints a `BeatNFT`, lists it, emits `BeatListed`.
- `purchase_beat(marketplace, listing_id, payment)` — checks the listing is active and payment covers the price, splits the fee, pays the seller, refunds change, transfers the NFT to the buyer, emits `BeatSold`.
- `delist_beat(...)` — seller-only.

License types: `0` Personal, `1` Commercial, `2` Exclusive.

Build it: `cd contracts && sui move build`.

---

## Tech stack

- **Next.js 14** (App Router) + **TypeScript** + **Tailwind CSS**
- **@mysten/sui** — `SuiJsonRpcClient` pointed at the Tatum gateway
- **@mysten/dapp-kit** — wallet connect / transaction signing (Slush, OKX, Suiet, Phantom)
- **Walrus** HTTP aggregator + publisher for audio
- **Move** smart contract on Sui

---

## Project structure

```
walrusbeat/
├── contracts/sources/beat_marketplace.move   Move smart contract
├── src/
│   ├── app/
│   │   ├── page.tsx            Marketplace (browse, preview, buy)
│   │   ├── upload/page.tsx     Owner-only upload + mint
│   │   ├── beat/[id]/page.tsx  Beat detail (preview + gated download)
│   │   └── mine/page.tsx       Buyer's library (owned NFTs)
│   ├── components/             Player bar, waveform, generative covers, etc.
│   ├── lib/
│   │   ├── sui.ts              Tatum RPC client (resilient fetch)
│   │   ├── walrus.ts           Walrus upload/fetch
│   │   └── marketplace.ts      Contract calls + event indexing
│   └── types/beat.ts
└── .env.example
```

---

## Local development

Requirements: Node 18+, a Sui wallet browser extension, and a Tatum API key ([dashboard.tatum.io](https://dashboard.tatum.io)).

```bash
npm install
cp .env.example .env.local      # then set NEXT_PUBLIC_TATUM_API_KEY
npm run dev                      # http://localhost:3000
```

To buy a beat you need a little testnet SUI ([faucet](https://faucet.sui.io)). To upload, connect the store-owner wallet.

### Environment variables

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_TATUM_API_KEY` | Tatum API key (secret) |
| `NEXT_PUBLIC_SUI_RPC` | Tatum Sui RPC URL (testnet/mainnet) |
| `NEXT_PUBLIC_WALRUS_NETWORK` | `testnet` or `mainnet` |
| `NEXT_PUBLIC_MARKETPLACE_PACKAGE_ID` | Deployed Move package id |
| `NEXT_PUBLIC_MARKETPLACE_OBJECT_ID` | Shared `Marketplace` object id |
| `NEXT_PUBLIC_STORE_OWNER` | Wallet allowed to upload/list |
| `NEXT_PUBLIC_WALRUS_AGGREGATOR` | (optional) override aggregator host |
| `NEXT_PUBLIC_WALRUS_PUBLISHER` | (optional) override publisher host |

## Deploy (Vercel)

Import the repo on Vercel (framework auto-detected, root directory is the repo root). Add the environment variables above **before** the first build — `NEXT_PUBLIC_*` values are inlined at build time, so changing them later requires a redeploy.

---

## Proof of a working flow

Verified end-to-end on Sui Testnet — audio to Walrus, mint, purchase from a second wallet, NFT transfer, gated download:

| Step | On-chain reference |
| --- | --- |
| Mint + list | tx [`7HDojcDxeXZpiAUvkpoMXG44JMR8p9eUiuNhJSLcowKq`](https://suiscan.xyz/testnet/tx/7HDojcDxeXZpiAUvkpoMXG44JMR8p9eUiuNhJSLcowKq) |
| Purchase (different wallet) | tx [`F2ryYHtFcF8Yy8QVXCTVdi5vchZRdxzbmaSRMinQhXqN`](https://suiscan.xyz/testnet/tx/F2ryYHtFcF8Yy8QVXCTVdi5vchZRdxzbmaSRMinQhXqN) |

---

## Notes and future work

- **Download enforcement.** Walrus blobs are public by design (the blob id is the proof of storage), so the download gate is enforced in the app and by NFT ownership rather than cryptographically. Encrypting blobs with [Mysten Seal](https://github.com/MystenLabs/seal) and releasing the key to NFT holders would make it airtight.
- **Mainnet.** Ready as a config switch (RPC host, Walrus network, redeploy the contract) once mainnet RPC is back.
- **Intentionally out of scope:** secondary resales, stems/multi-file uploads, watermarked previews, royalty splits.
