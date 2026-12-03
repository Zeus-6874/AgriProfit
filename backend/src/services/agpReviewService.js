/**
 * AgriProfit review service.
 * Purpose: implement the PROFILE_CONTRACT rating graph. A review is only
 * accepted for a completed order, only from a participant to another
 * participant they actually dealt with, and only once per
 * reviewer/recipient/context. Rating averages are aggregated on read, never
 * stored or accepted from a client.
 * Inputs: the authenticated reviewer plus a validated body, or a profile id.
 * Side effects: writes the reviews collection; reads orders, jobs and users.
 */
import mongoose from 'mongoose';
import { AgpReview } from '../models/AgpReview.js';
import { AgpOrder } from '../models/AgpOrder.js';
import { AgpDeliveryJob } from '../models/AgpDeliveryJob.js';
import { AgpUser } from '../models/AgpUser.js';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';
import { agpPagination, agpPaginationMeta } from '../utils/agpPagination.js';

/** Fields shown for the reviewer on a review row. */
export const AGP_REVIEW_REVIEWER_FIELDS =
  'displayName role district state avatarUrl';

/** Legs whose partner met the farmer at pickup. */
const AGP_FARMER_PARTNER_LEGS = ['direct', 'firstMile'];

/** Legs whose partner met the buyer at delivery. */
const AGP_BUYER_PARTNER_LEGS = ['direct', 'lastMile'];

function agpIdOf(value) {
  return value ? String(value._id || value) : null;
}

/**
 * Every participant `reviewer` may rate on this completed transaction, with the
 * context key that identifies what they shared. Pure, so the graph is testable
 * without a database.
 *
 * farmer ↔ buyer (context: order), farmer ↔ direct/first-mile partner and
 * buyer ↔ direct/last-mile partner (context: job).
 */
export function agpReviewTargets(order, reviewer, jobs = []) {
  if (!order || !reviewer) {
    return [];
  }
  const reviewerId = String(reviewer.id || reviewer._id || '');
  const orderId = agpIdOf(order._id || order.id);
  const farmerId = agpIdOf(order.farmerId);
  const buyerId = agpIdOf(order.buyerId);
  const targets = [];

  if (!reviewerId || !orderId) {
    return targets;
  }

  if (reviewerId === buyerId && farmerId) {
    targets.push({ recipientId: farmerId, contextKey: orderId, recipientRole: 'farmer' });
  }

  if (reviewerId === farmerId && buyerId) {
    targets.push({
      recipientId: buyerId,
      contextKey: orderId,
      recipientRole: order.buyerRole || 'wholesaler',
    });
  }

  for (const job of jobs) {
    const jobId = agpIdOf(job._id || job.id);
    const partnerId = agpIdOf(job.partnerId);
    if (!jobId) {
      continue;
    }

    // The reviewer is the assigned partner: they rate the parties they met.
    if (partnerId && partnerId === reviewerId) {
      if (farmerId && AGP_FARMER_PARTNER_LEGS.includes(job.legType)) {
        targets.push({ recipientId: farmerId, contextKey: jobId, recipientRole: 'farmer' });
      }
      if (buyerId && AGP_BUYER_PARTNER_LEGS.includes(job.legType)) {
        targets.push({
          recipientId: buyerId,
          contextKey: jobId,
          recipientRole: order.buyerRole || 'wholesaler',
        });
      }
      continue;
    }

    // The reviewer is a trading party: rate the partner who served them.
    if (reviewerId === farmerId && partnerId && AGP_FARMER_PARTNER_LEGS.includes(job.legType)) {
      targets.push({
        recipientId: partnerId,
        contextKey: jobId,
        recipientRole: 'deliveryPartner',
      });
    }
    if (reviewerId === buyerId && partnerId && AGP_BUYER_PARTNER_LEGS.includes(job.legType)) {
      targets.push({
        recipientId: partnerId,
        contextKey: jobId,
        recipientRole: 'deliveryPartner',
      });
    }
  }

  return targets;
}

/**
 * Pure eligibility guard. Throws 404 for a missing order, 400 for a self
 * review, 409 while the transaction is not completed and 403 for anyone or any
 * pairing the rating graph does not allow.
 */
export function agpAssertReviewable({ order, reviewer, recipientId, contextKey, jobs = [] }) {
  if (!order) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Order not found', 404);
  }
  if (order.status !== 'completed') {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      'Reviews unlock only after the order is completed',
      409,
    );
  }

  const reviewerId = String(reviewer?.id || reviewer?._id || '');
  if (String(recipientId) === reviewerId) {
    throw new AgpAppError(
      AGP_ERROR_CODES.VALIDATION_ERROR,
      'You cannot review yourself',
      400,
      { recipientId: 'Choose another participant' },
    );
  }

  const targets = agpReviewTargets(order, reviewer, jobs);
  if (targets.length === 0) {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'Only a participant in this transaction can review it',
      403,
    );
  }

  const match = targets.find(
    (target) => target.recipientId === String(recipientId) && target.contextKey === contextKey,
  );
  if (!match) {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'That participant was not part of this transaction for this order',
      403,
    );
  }

  return match;
}

/**
 * Aggregate star counts into the public rating summary. Pure.
 * `rows` is `[{ _id: stars, count }]` from the aggregation.
 */
export function agpRatingFromRows(rows = []) {
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let ratingCount = 0;
  let starTotal = 0;

  for (const row of rows) {
    const stars = Number(row._id);
    const count = Number(row.count) || 0;
    if (!Number.isInteger(stars) || stars < 1 || stars > 5 || count <= 0) {
      continue;
    }
    ratingDistribution[stars] += count;
    ratingCount += count;
    starTotal += stars * count;
  }

  return {
    ratingAverage: ratingCount ? Math.round((starTotal / ratingCount) * 100) / 100 : null,
    ratingCount,
    ratingDistribution,
  };
}

/** Aggregate the ratings a user has received. */
export async function agpRatingSummary(userId) {
  const recipientId = new mongoose.Types.ObjectId(String(userId));
  const rows = await AgpReview.aggregate([
    { $match: { recipientId } },
    { $group: { _id: '$stars', count: { $sum: 1 } } },
  ]);
  return agpRatingFromRows(rows);
}

/**
 * Reputation shown on a public profile, computed on read: the rating summary
 * plus how many transactions the user actually finished.
 */
export async function agpReputationForUser(user) {
  const userId = new mongoose.Types.ObjectId(String(user._id || user.id));
  const [rating, completedCount] = await Promise.all([
    agpRatingSummary(userId),
    user.role === 'deliveryPartner'
      ? AgpDeliveryJob.countDocuments({ partnerId: userId, status: 'delivered' })
      : AgpOrder.countDocuments({
          status: 'completed',
          $or: [{ farmerId: userId }, { buyerId: userId }],
        }),
  ]);
  return { ...rating, completedCount };
}

export async function agpCreateReview(reviewer, payload) {
  if (!mongoose.isValidObjectId(payload.orderId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Order not found', 404);
  }

  const order = await AgpOrder.findById(payload.orderId);
  if (!order) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Order not found', 404);
  }

  const jobs = await AgpDeliveryJob.find({ orderId: order._id }).sort({ legType: 1 });
  const contextKey = payload.contextKey || String(order._id);

  agpAssertReviewable({
    order,
    reviewer,
    recipientId: payload.recipientId,
    contextKey,
    jobs,
  });

  const identity = {
    orderId: order._id,
    reviewerId: reviewer.id,
    recipientId: payload.recipientId,
    contextKey,
  };

  const duplicate = new AgpAppError(
    AGP_ERROR_CODES.CONFLICT,
    'You have already reviewed this participant for this transaction',
    409,
  );

  if (await AgpReview.exists(identity)) {
    throw duplicate;
  }

  try {
    const created = await AgpReview.create({
      ...identity,
      reviewerRole: reviewer.role,
      stars: payload.stars,
      comment: payload.comment || undefined,
    });
    return await created.populate('reviewerId', AGP_REVIEW_REVIEWER_FIELDS);
  } catch (error) {
    // The unique index is the real guard: a concurrent duplicate loses here.
    if (error?.code === 11000) {
      throw duplicate;
    }
    throw error;
  }
}

/** Reviews a user has received, newest first, with the rating summary in meta. */
export async function agpListProfileReviews(userId, query = {}) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Profile not found', 404);
  }

  const user = await AgpUser.findById(userId).select('isActive');
  if (!user || user.isActive === false) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Profile not found', 404);
  }

  const { page, limit, skip } = agpPagination(query);
  const filter = { recipientId: user._id };

  const [items, total, rating] = await Promise.all([
    AgpReview.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reviewerId', AGP_REVIEW_REVIEWER_FIELDS),
    AgpReview.countDocuments(filter),
    agpRatingSummary(user._id),
  ]);

  return {
    items,
    meta: { ...agpPaginationMeta(page, limit, total), ...rating },
  };
}
