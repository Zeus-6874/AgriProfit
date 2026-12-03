/**
 * AgriProfit optimizer service.
 * Purpose: price the routes an order could take and rank them by net proceeds,
 * following OPTIMIZATION_ENGINE: deterministic integer paise arithmetic, an
 * explicitly configured tariff, no invented consolidation savings, and a null
 * recommendation when nothing is feasible.
 * Inputs: a listing, a quantity, an optional destination and the candidate hubs.
 * Side effects: reads listings and hubs when called from the API.
 */
import mongoose from 'mongoose';
import { AgpListing } from '../models/AgpListing.js';
import { AgpHub } from '../models/AgpHub.js';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';

/**
 * Estimated tariff, in paise. Nothing here comes from a live freight feed or a
 * distance matrix, so every option built from it is marked `isSimulated`.
 * - direct: a pickup charge plus a per-kilogram long-haul rate.
 * - hub: two legs at the consolidated rate plus the hub's own handling tariff.
 */
export const AGP_OPTIMIZER_TARIFF = {
  directBasePaise: 5_000,
  directPerKgPaise: 200,
  hubLegBasePaise: 5_000,
  hubLegPerKgPaise: 120,
  hubHandlingPerKgPaise: 40,
  isSimulated: true,
};

/** Reason attached to every hub option while hub operations are unbuilt. */
export const AGP_HUB_ROUTE_UNAVAILABLE_REASON =
  'Hub receipt and dispatch are not available yet, so this route cannot be booked.';

export const AGP_NO_DESTINATION_REASON =
  'No delivery destination was given, so this route cannot be priced.';

export const AGP_OVER_CAPACITY_REASON = 'Requested quantity exceeds what this route can carry.';

/**
 * Direct route: one leg from the farm gate to the buyer. The fee mirrors the
 * delivery job fee so the quote a farmer sees and the fee a partner earns agree.
 */
export function agpDirectOption({ listing, quantityKg, destination, stockCommitted = false }) {
  const transportPaise =
    AGP_OPTIMIZER_TARIFF.directBasePaise + AGP_OPTIMIZER_TARIFF.directPerKgPaise * quantityKg;
  const grossPaise = quantityKg * listing.pricePerKgPaise;

  // An order that is already confirmed back has its kilograms reserved, so the
  // listing's remaining stock no longer describes what this route can carry.
  const withinStock = stockCommitted || quantityKg <= (listing.availableKg ?? 0);
  const feasible = Boolean(destination) && withinStock;

  return {
    id: 'direct',
    label: destination ? `Direct to ${destination.district}` : 'Direct delivery',
    routeType: 'direct',
    hubId: null,
    hubName: null,
    distanceKm: null,
    pricePerKgPaise: listing.pricePerKgPaise,
    quantityKg,
    grossPaise,
    transportPaise,
    handlingPaise: 0,
    otherPaise: 0,
    totalCostPaise: transportPaise,
    netPaise: grossPaise - transportPaise,
    estimatedMinutes: null,
    feasible,
    reason: !destination
      ? AGP_NO_DESTINATION_REASON
      : feasible
        ? 'One direct leg at the estimated long-haul tariff; no hub handling charged.'
        : AGP_OVER_CAPACITY_REASON,
    isSimulated: true,
  };
}

/**
 * Hub route: first mile into the hub plus last mile out, with the hub's per-kg
 * handling tariff. Priced so the comparison is visible, but never bookable
 * while hub receipt and dispatch do not exist.
 */
export function agpHubOption({ listing, quantityKg, destination, hub, stockCommitted = false }) {
  const transportPaise =
    AGP_OPTIMIZER_TARIFF.hubLegBasePaise * 2 +
    AGP_OPTIMIZER_TARIFF.hubLegPerKgPaise * quantityKg;
  const handlingPaise =
    hub.handlingFeePaise * quantityKg + AGP_OPTIMIZER_TARIFF.hubHandlingPerKgPaise * quantityKg;
  const totalCostPaise = transportPaise + handlingPaise;
  const grossPaise = quantityKg * listing.pricePerKgPaise;

  const reason = !hub.isActive
    ? 'Hub is not active.'
    : !destination
      ? AGP_NO_DESTINATION_REASON
      : quantityKg > hub.capacityKg
        ? `Hub capacity is ${hub.capacityKg} kg.`
        : !stockCommitted && quantityKg > (listing.availableKg ?? 0)
          ? AGP_OVER_CAPACITY_REASON
          : `${AGP_HUB_ROUTE_UNAVAILABLE_REASON} Estimate only: two consolidated legs at the configured tariff plus ${hub.handlingFeePaise} paise/kg hub handling.`;

  return {
    id: `hub:${String(hub._id || hub.id)}`,
    label: `Via ${hub.name}`,
    routeType: 'hub',
    hubId: String(hub._id || hub.id),
    hubName: hub.name,
    distanceKm: null,
    pricePerKgPaise: listing.pricePerKgPaise,
    quantityKg,
    grossPaise,
    transportPaise,
    handlingPaise,
    otherPaise: 0,
    totalCostPaise,
    netPaise: grossPaise - totalCostPaise,
    estimatedMinutes: null,
    // Hub routes stay unbookable until the hub endpoints exist, whatever the
    // tariff says, so an order can never be stranded on a first-mile leg.
    feasible: false,
    reason,
    isSimulated: true,
  };
}

/**
 * Order matters: feasible options first, best net proceeds first, then the
 * shorter estimate, then the id so equal options are stable.
 */
export function agpRankOptions(options) {
  return [...options].sort((a, b) => {
    if (a.feasible !== b.feasible) {
      return a.feasible ? -1 : 1;
    }
    if (b.netPaise !== a.netPaise) {
      return b.netPaise - a.netPaise;
    }
    const aMinutes = a.estimatedMinutes ?? Number.MAX_SAFE_INTEGER;
    const bMinutes = b.estimatedMinutes ?? Number.MAX_SAFE_INTEGER;
    if (aMinutes !== bMinutes) {
      return aMinutes - bMinutes;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/**
 * Build and rank every option for one listing and quantity.
 */
export function agpOptimizeListing({
  listing,
  quantityKg,
  destination = null,
  hubs = [],
  stockCommitted = false,
}) {
  const options = [agpDirectOption({ listing, quantityKg, destination, stockCommitted })];
  for (const hub of hubs) {
    if (!destination || hub.state.toLowerCase() !== destination.state.toLowerCase()) {
      continue;
    }
    options.push(agpHubOption({ listing, quantityKg, destination, hub, stockCommitted }));
  }

  const ranked = agpRankOptions(options);
  const recommended = ranked.find((option) => option.feasible) || null;

  return {
    listingId: String(listing._id || listing.id),
    cropName: listing.cropName,
    batchCode: listing.batchCode,
    quantityKg,
    pricePerKgPaise: listing.pricePerKgPaise,
    destination,
    options: ranked,
    recommendedOptionId: recommended ? recommended.id : null,
    isSimulated: true,
    tariff: { ...AGP_OPTIMIZER_TARIFF },
    note: 'Estimated proceeds from the configured demo tariff. No live freight rate or distance matrix is connected, and no sale is executed by a quote.',
  };
}

async function agpLoadOptimizerInput(payload) {
  if (!mongoose.isValidObjectId(payload.listingId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Listing not found', 404);
  }
  const listing = await AgpListing.findById(payload.listingId);
  if (!listing) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Listing not found', 404);
  }
  const hubs = await AgpHub.find({ isActive: true });
  return { listing, hubs };
}

/**
 * Route comparison: direct versus each active hub for a known destination.
 */
export async function agpRunRouteOptimizer(payload) {
  const { listing, hubs } = await agpLoadOptimizerInput(payload);
  return agpOptimizeListing({
    listing,
    quantityKg: payload.quantityKg,
    destination: payload.destination,
    hubs,
  });
}

/**
 * Profit comparison for a farmer: the same arithmetic, with the destination
 * defaulting to the listing's own district so a sale to the local market can be
 * compared with the alternatives. No mandi price is substituted for the asking
 * price, so this never claims a mandi sale.
 */
export async function agpRunProfitOptimizer(payload) {
  const { listing, hubs } = await agpLoadOptimizerInput(payload);
  const destination = {
    label: `${listing.district} market`,
    district: listing.district,
    state: listing.state,
  };
  const result = await agpOptimizeListing({
    listing,
    quantityKg: payload.quantityKg,
    destination,
    hubs,
  });
  return { ...result, destinationAssumed: true };
}

/**
 * Pick the route an order will actually take. Only a feasible option may be
 * booked, and only the direct route can be executed today, so a confirmation
 * that would need a hub is refused with an explanation instead of stalling.
 */
export async function agpSelectRouteForOrder(order) {
  const listing =
    order.listingId && typeof order.listingId === 'object'
      ? order.listingId
      : await AgpListing.findById(order.listingId);

  if (!listing) {
    throw new AgpAppError(AGP_ERROR_CODES.CONFLICT, 'Listing not found for this order', 409);
  }

  const hubs = await AgpHub.find({ isActive: true });
  const result = agpOptimizeListing({
    listing,
    quantityKg: order.quantityKg,
    destination: order.destination,
    hubs,
    stockCommitted: true,
  });

  const option = result.options.find((row) => row.id === result.recommendedOptionId);
  if (!option) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      'No feasible delivery route for this order, so it stays pending',
      409,
    );
  }
  if (option.routeType !== 'direct') {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      `${AGP_HUB_ROUTE_UNAVAILABLE_REASON} The order stays pending.`,
      409,
    );
  }

  return { option, result };
}
