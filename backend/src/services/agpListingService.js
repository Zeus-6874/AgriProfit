/**
 * AgriProfit listing service.
 * Purpose: create, read, filter and update listings. Ownership is enforced here
 * rather than in the route so every caller gets the same rule: only the farmer
 * who owns a listing may change or close it.
 * Inputs: the authenticated user plus a validated body, patch or query.
 * Side effects: reads and writes the listings collection.
 */
import mongoose from 'mongoose';
import { AgpListing } from '../models/AgpListing.js';
import { AgpOrder } from '../models/AgpOrder.js';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';
import { agpPagination, agpPaginationMeta } from '../utils/agpPagination.js';

/** Fields selected when the farmer summary is attached to a listing. */
const AGP_LISTING_FARMER_FIELDS = 'displayName role district state avatarUrl';

/** Fields a patch may change; batchCode stays the immutable batch identity. */
const AGP_LISTING_PATCHABLE_FIELDS = [
  'cropName',
  'category',
  'qualityGrade',
  'availableKg',
  'pricePerKgPaise',
  'district',
  'state',
  'status',
  'imageUrl',
];

function agpEscapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Owner guard, exported so it can be unit tested without a database.
 * Throws 403 when the caller is not the farmer who created the listing.
 */
export function agpAssertListingOwner(listing, user) {
  if (!listing) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Listing not found', 404);
  }
  if (String(listing.farmerId?._id || listing.farmerId) !== String(user?.id)) {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'Only the farmer who created this listing can change it',
      403,
    );
  }
  return listing;
}

export async function agpCreateListing(farmer, payload) {
  const batchCode = payload.batchCode.toUpperCase();

  const existing = await AgpListing.findOne({ farmerId: farmer.id, batchCode });
  if (existing) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      'You already have a listing with this batch code',
      409,
    );
  }

  const created = await AgpListing.create({
    ...payload,
    batchCode,
    farmerId: farmer.id,
    status: 'active',
  });

  // Populate so the create response has the same shape as a listing read.
  return created.populate('farmerId', AGP_LISTING_FARMER_FIELDS);
}

/**
 * List listings. The public default is active listings only; a farmer asking
 * for `mine=true` sees their own in every status.
 */
export async function agpListListings(user, query = {}) {
  const { page, limit, skip } = agpPagination(query);
  const filter = {};

  if (query.mine) {
    if (user.role !== 'farmer') {
      throw new AgpAppError(
        AGP_ERROR_CODES.FORBIDDEN,
        'Only a farmer has own listings',
        403,
      );
    }
    filter.farmerId = user.id;
    if (query.status) {
      filter.status = query.status;
    }
  } else {
    filter.status = query.status || 'active';
  }

  if (query.cropName) {
    filter.cropName = new RegExp(`^${agpEscapeRegex(query.cropName)}$`, 'i');
  }
  if (query.category) {
    filter.category = query.category;
  }
  if (query.district) {
    filter.district = new RegExp(`^${agpEscapeRegex(query.district)}$`, 'i');
  }

  const [items, total] = await Promise.all([
    AgpListing.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('farmerId', AGP_LISTING_FARMER_FIELDS),
    AgpListing.countDocuments(filter),
  ]);

  return { items, meta: agpPaginationMeta(page, limit, total) };
}

export async function agpGetListingById(listingId) {
  if (!mongoose.isValidObjectId(listingId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Listing not found', 404);
  }

  const listing = await AgpListing.findById(listingId).populate(
    'farmerId',
    AGP_LISTING_FARMER_FIELDS,
  );
  if (!listing) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Listing not found', 404);
  }
  return listing;
}

/**
 * Statuses whose kilograms are reserved by an order and must not be overwritten
 * by a listing patch. Cancelled and rejected orders have already returned their
 * quantity to availableKg.
 */
export const AGP_LISTING_RESERVING_ORDER_STATUSES = [
  'pending',
  'confirmed',
  'inTransit',
  'delivered',
];

export async function agpUpdateListing(user, listingId, patch) {
  if (!mongoose.isValidObjectId(listingId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Listing not found', 404);
  }

  const listing = await AgpListing.findById(listingId);
  agpAssertListingOwner(listing, user);

  // availableKg is the POST-reservation figure. Lowering it is always honest:
  // the farmer is withdrawing stock from sale. Raising it while orders hold
  // stock would offer kilograms an order has already bought, so an increase is
  // refused until those orders reach a terminal state.
  if (patch.availableKg !== undefined && patch.availableKg > listing.availableKg) {
    const reserved = await AgpOrder.countDocuments({
      listingId: listing._id,
      status: { $in: AGP_LISTING_RESERVING_ORDER_STATUSES },
    });
    if (reserved > 0) {
      throw new AgpAppError(
        AGP_ERROR_CODES.CONFLICT,
        'This listing has reserved stock for open orders, so its available quantity can only be decreased',
        409,
      );
    }
  }

  for (const field of AGP_LISTING_PATCHABLE_FIELDS) {
    if (patch[field] !== undefined) {
      listing.set(field, patch[field]);
    }
  }

  await listing.save();
  return listing.populate('farmerId', AGP_LISTING_FARMER_FIELDS);
}
