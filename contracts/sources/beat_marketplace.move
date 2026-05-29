module walrusbeat::beat_marketplace;

use std::string::String;
use sui::coin::{Self, Coin};
use sui::event;
use sui::sui::SUI;
use sui::table::{Self, Table};

const ENotSeller: u64 = 0;
const EListingNotActive: u64 = 1;
const EInsufficientPayment: u64 = 2;
const EInvalidLicense: u64 = 3;
const ENotOwner: u64 = 4;

public struct BeatNFT has key, store {
    id: UID,
    title: String,
    bpm: u64,
    genre: String,
    walrus_blob_id: vector<u8>,
    license_type: u8,
    creator: address,
    created_at: u64,
}

public struct BeatListing has store {
    beat_nft: BeatNFT,
    seller: address,
    price_mist: u64,
    active: bool,
}

public struct Marketplace has key {
    id: UID,
    listings: Table<ID, BeatListing>,
    owner: address,
    fee_bps: u64,
    fee_wallet: address,
    listing_count: u64,
}

public struct BeatListed has copy, drop {
    listing_id: ID,
    seller: address,
    price_mist: u64,
    walrus_blob_id: vector<u8>,
    title: String,
    bpm: u64,
    genre: String,
    license_type: u8,
    created_at: u64,
}

public struct BeatSold has copy, drop {
    listing_id: ID,
    buyer: address,
    seller: address,
    price_mist: u64,
}

public struct BeatDelisted has copy, drop {
    listing_id: ID,
    seller: address,
}

fun init(ctx: &mut TxContext) {
    let marketplace = Marketplace {
        id: object::new(ctx),
        listings: table::new(ctx),
        owner: tx_context::sender(ctx),
        fee_bps: 250,
        fee_wallet: tx_context::sender(ctx),
        listing_count: 0,
    };
    transfer::share_object(marketplace);
}

public fun mint_and_list(
    marketplace: &mut Marketplace,
    title: String,
    bpm: u64,
    genre: String,
    walrus_blob_id: vector<u8>,
    license_type: u8,
    price_mist: u64,
    ctx: &mut TxContext,
) {
    assert!(license_type <= 2, EInvalidLicense);

    let creator = tx_context::sender(ctx);
    // Only the marketplace owner (store owner) may list beats.
    assert!(creator == marketplace.owner, ENotOwner);
    let blob_id_event = copy walrus_blob_id;
    let title_event = copy title;
    let genre_event = copy genre;
    let created_at = tx_context::epoch_timestamp_ms(ctx);

    let nft = BeatNFT {
        id: object::new(ctx),
        title,
        bpm,
        genre,
        walrus_blob_id,
        license_type,
        creator,
        created_at,
    };

    let nft_id = object::id(&nft);

    let listing = BeatListing {
        beat_nft: nft,
        seller: creator,
        price_mist,
        active: true,
    };

    table::add(&mut marketplace.listings, nft_id, listing);
    marketplace.listing_count = marketplace.listing_count + 1;

    event::emit(BeatListed {
        listing_id: nft_id,
        seller: creator,
        price_mist,
        walrus_blob_id: blob_id_event,
        title: title_event,
        bpm,
        genre: genre_event,
        license_type,
        created_at,
    });
}

#[allow(lint(self_transfer))]
public fun purchase_beat(
    marketplace: &mut Marketplace,
    listing_id: ID,
    mut payment: Coin<SUI>,
    ctx: &mut TxContext,
) {
    let buyer = tx_context::sender(ctx);
    let fee_bps = marketplace.fee_bps;
    let fee_wallet = marketplace.fee_wallet;

    let listing = table::borrow_mut(&mut marketplace.listings, listing_id);
    assert!(listing.active, EListingNotActive);
    assert!(coin::value(&payment) >= listing.price_mist, EInsufficientPayment);
    listing.active = false;

    let BeatListing { beat_nft, seller, price_mist, active: _ } =
        table::remove(&mut marketplace.listings, listing_id);

    let fee = (price_mist * fee_bps) / 10000;
    let seller_amount = price_mist - fee;

    let fee_coin = coin::split(&mut payment, fee, ctx);
    let seller_coin = coin::split(&mut payment, seller_amount, ctx);

    transfer::public_transfer(fee_coin, fee_wallet);
    transfer::public_transfer(seller_coin, seller);

    if (coin::value(&payment) > 0) {
        transfer::public_transfer(payment, buyer);
    } else {
        coin::destroy_zero(payment);
    };

    transfer::public_transfer(beat_nft, buyer);

    event::emit(BeatSold {
        listing_id,
        buyer,
        seller,
        price_mist,
    });
}

public fun delist_beat(
    marketplace: &mut Marketplace,
    listing_id: ID,
    ctx: &mut TxContext,
) {
    let sender = tx_context::sender(ctx);
    let listing = table::borrow_mut(&mut marketplace.listings, listing_id);
    assert!(sender == listing.seller, ENotSeller);
    assert!(listing.active, EListingNotActive);
    listing.active = false;

    event::emit(BeatDelisted {
        listing_id,
        seller: sender,
    });
}

public fun get_listing_count(marketplace: &Marketplace): u64 {
    marketplace.listing_count
}
