/**
 * AgriProfit delivery job service.
 * Purpose: create the transport leg for a confirmed order, list the jobs a
 * partner may take, accept one atomically, and advance it through
 * accepted → pickedUp → delivered. Acceptance is a single conditional write, so
 * two partners tapping Accept at the same moment cannot both win. The job
 * drives the order: pickedUp marks it inTransit, the final delivery marks it
 * delivered, and only then can the buyer complete it.
 * Inputs: authenticated partner plus a job id, query or status.
 * Side effects: writes deliveryjobs and updates the order status.
 */
import mongoose from 'mongoose';
import { AgpDeliveryJob } from '../models/AgpDeliveryJob.js';
import { AgpOrder } from '../models/AgpOrder.js';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';
import { agpPagination, agpPaginationMeta } from '../utils/agpPagination.js';

/** Fields shown for the partner assigned to a job. */
const AGP_JOB_PARTNER_FIELDS = 'displayName role district state avatarUrl';

/**
 * Simulated transport estimate: a flat pickup charge plus a per-kilogram rate.
 * No distance matrix or live freight rate is connected, so every job states
 * that its fee is simulated rather than presenting it as a real quote.
 */
export const AGP_DELIVERY_BASE_PAISE = 5_000;
export const AGP_DELIVERY_PER_KG_PAISE = 200;

/** Allowed current statuses for each forward step. */
export const AGP_JOB_STATUS_TRANSITIONS = {
  pickedUp: ['accepted'],
  delivered: ['pickedUp'],
};

export function agpDeliveryFeePaise(quantityKg) {
  return AGP_DELIVERY_BASE_PAISE + AGP_DELIVERY_PER_KG_PAISE * quantityKg;
}

function agpIdOf(value) {
  return value ? String(value._id || value) : null;
}

function agpPopulateJob(query) {
  return query.populate('partnerId', AGP_JOB_PARTNER_FIELDS);
}

/**
 * Capacity guard, exported for database-free tests. A partner who declared a
 * vehicle capacity cannot take a heavier leg; an undeclared capacity is not
 * silently treated as unlimited, it is simply not enforced.
 */
export function agpAssertJobCapacity(user, quantityKg) {
  const capacityKg = user?.profile?.capacityKg;
  if (typeof capacityKg === 'number' && capacityKg < quantityKg) {
    throw new AgpAppError(
      AGP_ERROR_CODES.VALIDATION_ERROR,
      `This leg is ${quantityKg} kg, above your declared capacity of ${capacityKg} kg`,
      400,
    );
  }
}

/**
 * Transition guard, exported for database-free tests. Only the assigned
 * partner may advance a job, and only one step at a time.
 */
export function agpAssertJobStatusChange(job, user, nextStatus) {
  const allowedFrom = AGP_JOB_STATUS_TRANSITIONS[nextStatus];
  if (!allowedFrom) {
    throw new AgpAppError(
      AGP_ERROR_CODES.VALIDATION_ERROR,
      `A job cannot be marked ${nextStatus}`,
      400,
    );
  }
  if (!job) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Delivery job not found', 404);
  }
  if (agpIdOf(job.partnerId) !== String(user?.id)) {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'Only the delivery partner assigned to this job can update it',
      403,
    );
  }
  if (!allowedFrom.includes(job.status)) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      `A job that is ${job.status} cannot be marked ${nextStatus}`,
      409,
    );
  }
  return job;
}

/**
 * Create the single direct leg for a confirmed order. Called from order
 * confirmation after the order is already confirmed; the unique
 * orderId+legType index makes a repeat call harmless.
 */
export async function agpCreateDirectJob(order, quote = null) {
  const existing = await AgpDeliveryJob.findOne({ orderId: order._id, legType: 'direct' });
  if (existing) {
    return existing;
  }

  const listing = order.listingId && typeof order.listingId === 'object' ? order.listingId : null;
  const destination = order.destination || {};
  const district = listing?.district || destination.district;
  const state = listing?.state || destination.state;

  try {
    return await AgpDeliveryJob.create({
      orderId: order._id,
      legType: 'direct',
      pickup: {
        label: `Farm gate, ${district}`,
        district,
        state,
      },
      destination: {
        label: destination.label,
        district: destination.district,
        state: destination.state,
        lat: destination.lat ?? null,
        lng: destination.lng ?? null,
      },
      quantityKg: order.quantityKg,
      // The optimiser's chosen option sets the fee; the local estimate is only a
      // fallback for a caller that has not priced the order.
      feePaise: quote?.transportPaise ?? agpDeliveryFeePaise(order.quantityKg),
      partnerId: null,
      status: 'available',
    });
  } catch (error) {
    // Lost a race against our own retry: the unique index already has it.
    if (error && error.code === 11000) {
      const raced = await AgpDeliveryJob.findOne({ orderId: order._id, legType: 'direct' });
      if (raced) {
        return raced;
      }
    }
    throw error;
  }
}

/**
 * Jobs for the calling partner: `mine=true` returns the legs assigned to them,
 * otherwise the open legs they are able to carry.
 */
export async function agpListDeliveryJobs(user, query = {}) {
  if (user.role !== 'deliveryPartner') {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'Only a delivery partner has delivery jobs',
      403,
    );
  }

  const { page, limit, skip } = agpPagination(query);
  const filter = {};

  if (query.mine) {
    filter.partnerId = user.id;
    if (query.status) {
      filter.status = query.status;
    }
  } else {
    filter.status = 'available';
    filter.partnerId = null;
    const capacityKg = user.profile?.capacityKg;
    if (typeof capacityKg === 'number') {
      filter.quantityKg = { $lte: capacityKg };
    }
  }

  const [items, total] = await Promise.all([
    agpPopulateJob(AgpDeliveryJob.find(filter))
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AgpDeliveryJob.countDocuments(filter),
  ]);

  return { items, meta: agpPaginationMeta(page, limit, total) };
}

/**
 * Atomic acceptance. The filter requires the job to still be available and
 * unassigned, so exactly one partner can win the write.
 */
export async function agpAcceptDeliveryJob(user, jobId) {
  if (!mongoose.isValidObjectId(jobId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Delivery job not found', 404);
  }

  const job = await AgpDeliveryJob.findById(jobId);
  if (!job) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Delivery job not found', 404);
  }
  if (job.status !== 'available' || job.partnerId) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      'This job has already been accepted',
      409,
    );
  }
  agpAssertJobCapacity(user, job.quantityKg);

  const accepted = await AgpDeliveryJob.findOneAndUpdate(
    { _id: job._id, status: 'available', partnerId: null },
    { $set: { partnerId: user.id, status: 'accepted' } },
    { new: true },
  );

  if (!accepted) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      'Another partner accepted this job first',
      409,
    );
  }

  return agpPopulateJob(AgpDeliveryJob.findById(accepted._id));
}

/**
 * Advance an assigned job. The conditional write means a duplicate tap cannot
 * apply twice, and the order status follows only the successful transition.
 */
export async function agpUpdateJobStatus(user, jobId, nextStatus) {
  const allowedFrom = AGP_JOB_STATUS_TRANSITIONS[nextStatus];
  if (!allowedFrom) {
    throw new AgpAppError(
      AGP_ERROR_CODES.VALIDATION_ERROR,
      `A job cannot be marked ${nextStatus}`,
      400,
    );
  }

  if (!mongoose.isValidObjectId(jobId)) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Delivery job not found', 404);
  }

  const job = await AgpDeliveryJob.findById(jobId);
  agpAssertJobStatusChange(job, user, nextStatus);

  const updated = await AgpDeliveryJob.findOneAndUpdate(
    { _id: job._id, partnerId: user.id, status: { $in: allowedFrom } },
    { $set: { status: nextStatus } },
    { new: true },
  );

  if (!updated) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFLICT,
      'The job changed before this request completed; reload it and try again',
      409,
    );
  }

  if (nextStatus === 'pickedUp') {
    await AgpOrder.updateOne(
      { _id: updated.orderId, status: 'confirmed' },
      { $set: { status: 'inTransit' } },
    );
  }

  if (nextStatus === 'delivered') {
    // Final delivery is what unlocks the buyer's completion step.
    await AgpOrder.updateOne(
      { _id: updated.orderId, status: { $in: ['confirmed', 'inTransit'] } },
      { $set: { status: 'delivered' } },
    );
  }

  return agpPopulateJob(AgpDeliveryJob.findById(updated._id));
}
