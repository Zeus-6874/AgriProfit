/**
 * AgriProfit order service.
 * Purpose: create orders with an atomic quantity reservation and run the
 * ORDER_FLOW status transitions. Oversell is prevented by a single conditional
 * `findOneAndUpdate` on the listing, so two concurrent buyers competing for the
 * same stock cannot both succeed; reject and cancel restore the stock exactly
 * once because the status transition itself is conditional.
 * Inputs: the authenticated user plus a validated body, query or action.
 * Side effects: writes the orders and listings collections.
 */
import mongoose from 'mongoose';
import { AgpListing } from '../models/AgpListing.js';
import { AgpOrder } from '../models/AgpOrder.js';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';
import { agpCreateDirectJob } from './agpDeliveryService.js';
import { agpSelectRouteForOrder } from './agpOptimizerService.js';
import { agpPagination, agpPaginationMeta } from '../utils/agpPagination.js';

/** Fields shown for the listing an order belongs to. */
const AGP_ORDER_LISTING_FIELDS =
  'cropName category batchCode qualityGrade pricePerKgPaise district state imageUrl status';

/** Fields shown for the farmer and the buyer on an order. */
const AGP_ORDER_PARTY_FIELDS = 'displayName role district state avatarUrl';

/**
 * ORDER_FLOW transitions. `actor` names the party allowed to act, `from` the
 * only statuses the action may start from, and `restoresQuantity` the actions
 * that give the reserved kilograms back to the listing.
 */
export const AGP_ORDER_ACTION_RULES = {
  confirm: { actor: 'farmer', from: ['pending'], to: 'confirmed', restoresQuantity: false },
  reject: { actor: 'farmer', from: ['pending'], to: 'rejected', restoresQuantity: true },
  cancel: { actor: 'buyer', from: ['pending'], to: 'cancelled', restoresQuantity: true },
  complete: { actor: 'buyer', from: ['delivered'], to: 'completed', restoresQuantity: false },
};

const AGP_ORDER_ACTOR_LABELS = {
  farmer: 'the farmer who owns this listing',
  buyer: 'the buyer who placed this order',
};

/** Server-side money: quantity and unit price are both whole numbers. */
export function agpOrderTotalPaise(quantityKg, pricePerKgPaise) {
  return quantityKg * pricePerKgPaise;
}

function agpIdOf(value) {
  return value ? String(value._id || value) : null;
}

/**
 * Pure transition guard, exported so the rules can be tested without a
 * database. Throws 404 for a missing order, 403 for the wrong party and 409 for
 * a status the action does not apply to.
 */
export function agpAssertOrderAction(order, user, action) {
  const rule = AGP_ORDER_ACTION_RULES[action];
  if (!rule) {
    throw new AgpAppError(
      AGP_ERROR_CODES.VALIDATION_ERROR,
      `Unknown order action: ${action}`,
      400,
    );
  }
  if (!order) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Order not found', 404);
  }

  const actorId = agpIdOf(rule.actor === 'farmer' ? order.farmerId : order.buyerId);
  if (actorId !== String(user?.id)) {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      `Only ${AGP_ORDER_ACTOR_LABELS[rule.actor]} can ${action} this order`,
      403,
    );
  }

  if (!rule.from.includes(order.status)) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      `An order that is ${order.status} cannot be ${rule.to}`,
      409,
    );
  }

  return order;
}

/**
 * Read access: only the two parties on the order. Delivery partners and hub
 * managers get access through their own job and inventory endpoints.
 */
export function agpAssertOrderParticipant(order, user) {
  if (!order) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Order not found', 404);
  }
  const id = String(user?.id);
  if (agpIdOf(order.farmerId) !== id && agpIdOf(order.buyerId) !== id) {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'Only the farmer and the buyer on this order can read it',
      403,
    );
  }
  return order;
}

function agpPopulateOrder(query) {
  return query
    .populate('listingId', AGP_ORDER_LISTING_FIELDS)
    .populate('farmerId', AGP_ORDER_PARTY_FIELDS)
    .populate('buyerId', AGP_ORDER_PARTY_FIELDS);
}

function agpListingUnavailable(listing) {
  return new AgpAppError(
    AGP_ERROR_CODES.CONFLICT,
    listing.status === 'active'
      ? `Only ${listing.availableKg} kg is available on this listing`
      : 'This listing is no longer accepting orders',
    409,
  );
}

export async function agpCreateOrder(buyer, payload) {
  if (!mongoose.isValidObjectId(payload.listingId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Listing not found', 404);
  }

  const listing = await AgpListing.findById(payload.listingId);
  if (!listing) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Listing not found', 404);
  }

  if (agpIdOf(listing.farmerId) === String(buyer.id)) {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'You cannot order your own listing',
      403,
    );
  }

  if (listing.status !== 'active' || listing.availableKg < payload.quantityKg) {
    throw agpListingUnavailable(listing);
  }

  // The reservation. The filter and the decrement are one atomic operation, so
  // two buyers asking for more than the remaining stock can never both match.
  const reserved = await AgpListing.findOneAndUpdate(
    {
      _id: listing._id,
      status: 'active',
      availableKg: { $gte: payload.quantityKg },
    },
    { $inc: { availableKg: -payload.quantityKg } },
    { new: true },
  );

  if (!reserved) {
    // Lost the race: re-read only to report the stock that is actually left.
    const current = await AgpListing.findById(listing._id).select(
      'availableKg status',
    );
    throw agpListingUnavailable(current || listing);
  }

  try {
    const order = await AgpOrder.create({
      listingId: reserved._id,
      farmerId: reserved.farmerId,
      buyerId: buyer.id,
      buyerRole: buyer.role,
      quantityKg: payload.quantityKg,
      pricePerKgPaise: reserved.pricePerKgPaise,
      totalPaise: agpOrderTotalPaise(payload.quantityKg, reserved.pricePerKgPaise),
      destination: payload.destination,
      status: 'pending',
      routeType: null,
      hubId: null,
      routeQuote: null,
      settlementStatus: 'pending',
      sampleId: payload.sampleId || null,
    });

    return await agpPopulateOrder(AgpOrder.findById(order._id));
  } catch (error) {
    // Put the reservation back rather than leave kilograms held by no order.
    await AgpListing.updateOne(
      { _id: reserved._id },
      { $inc: { availableKg: payload.quantityKg } },
    ).catch(() => {});
    throw error;
  }
}

/**
 * List the caller's own orders: a farmer sees orders placed on their listings,
 * a buyer sees the orders they placed.
 */
export async function agpListOrders(user, query = {}) {
  const { page, limit, skip } = agpPagination(query);
  const filter = {};

  if (user.role === 'farmer') {
    filter.farmerId = user.id;
  } else if (user.role === 'wholesaler' || user.role === 'government') {
    filter.buyerId = user.id;
  } else {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'Your role has no orders of its own',
      403,
    );
  }

  if (query.status) {
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    agpPopulateOrder(AgpOrder.find(filter))
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AgpOrder.countDocuments(filter),
  ]);

  return { items, meta: agpPaginationMeta(page, limit, total) };
}

export async function agpGetOrderById(user, orderId) {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Order not found', 404);
  }

  const order = await agpPopulateOrder(AgpOrder.findById(orderId));
  return agpAssertOrderParticipant(order, user);
}

/**
 * Run one ORDER_FLOW action. The guard is checked on the loaded document for a
 * clear error, then the write re-checks the status so a concurrent transition
 * cannot apply twice (which would restore stock twice).
 */
export async function agpTransitionOrder(user, orderId, action) {
  const rule = AGP_ORDER_ACTION_RULES[action];
  if (!rule) {
    throw new AgpAppError(
      AGP_ERROR_CODES.VALIDATION_ERROR,
      `Unknown order action: ${action}`,
      400,
    );
  }

  if (!mongoose.isValidObjectId(orderId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Order not found', 404);
  }

  const order = await AgpOrder.findById(orderId);
  agpAssertOrderAction(order, user, action);

  const update = { status: rule.to };
  if (action === 'complete') {
    update.settlementStatus = 'simulated';
  }

  const updated = await AgpOrder.findOneAndUpdate(
    { _id: order._id, status: { $in: rule.from } },
    { $set: update },
    { new: true },
  );

  if (!updated) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      'The order changed before this request completed; reload it and try again',
      409,
    );
  }

  // Exactly once: only the single winning transition reaches this line.
  if (rule.restoresQuantity) {
    await AgpListing.updateOne(
      { _id: updated.listingId },
      { $inc: { availableKg: updated.quantityKg } },
    );
  }

  return agpPopulateOrder(AgpOrder.findById(updated._id));
}

export async function agpConfirmOrder(user, orderId) {
  const order = await agpTransitionOrder(user, orderId, 'confirm');

  // Confirmation is where the route is chosen: the optimizer prices the order,
  // and only a feasible option may be booked. The leg's fee is the option's
  // cost, so the quote the farmer sees and the fee a partner earns agree.
  try {
    const { option } = await agpSelectRouteForOrder(order);
    await agpCreateDirectJob(order, option);
    await AgpOrder.updateOne(
      { _id: order._id, status: 'confirmed' },
      {
        $set: {
          routeType: option.routeType,
          routeQuote: {
            routeType: option.routeType,
            hubId: option.hubId || null,
            distanceKm: option.distanceKm ?? null,
            transportPaise: option.transportPaise,
            handlingPaise: option.handlingPaise,
            otherPaise: option.otherPaise,
            totalCostPaise: option.totalCostPaise,
            estimatedMinutes: option.estimatedMinutes ?? null,
            isSimulated: true,
          },
        },
      },
    );
  } catch (error) {
    // No leg means nothing can deliver this order: put it back in pending so
    // the farmer can retry instead of leaving a confirmed order that is stuck.
    await AgpOrder.updateOne(
      { _id: order._id, status: 'confirmed' },
      { $set: { status: 'pending', routeType: null, routeQuote: null } },
    ).catch(() => {});
    throw error;
  }

  return agpPopulateOrder(AgpOrder.findById(order._id));
}

export function agpRejectOrder(user, orderId) {
  return agpTransitionOrder(user, orderId, 'reject');
}

export function agpCancelOrder(user, orderId) {
  return agpTransitionOrder(user, orderId, 'cancel');
}

export function agpCompleteOrder(user, orderId) {
  return agpTransitionOrder(user, orderId, 'complete');
}
