/**
 * AgriProfit order validators.
 * Purpose: enforce the order body and filters from API_CONTRACT. The client
 * never sends a price, total, buyer or status: those are derived server-side,
 * so unknown body keys are rejected.
 * Inputs: raw request bodies and query strings.
 * Side effects: none.
 */
import { z } from 'zod';
import { AGP_ORDER_STATUSES } from '../models/AgpOrder.js';
import { AGP_PAGE_LIMIT_MAX } from '../utils/agpPagination.js';

const AGP_MAX_ORDER_KG = 1_000_000;

const agpObjectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Enter a valid id');

const agpPlace = (label) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(80, `${label} must be at most 80 characters`);

const agpDestination = z
  .object({
    label: z
      .string()
      .trim()
      .min(3, 'Address label must be at least 3 characters')
      .max(160, 'Address label must be at most 160 characters'),
    district: agpPlace('District'),
    state: agpPlace('State'),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  })
  .strict();

const agpOrderedKg = z
  .number({ invalid_type_error: 'Must be a number of kilograms' })
  .int('Must be a whole number of kilograms')
  .min(1, 'Must be at least 1 kg')
  .max(AGP_MAX_ORDER_KG, 'Is larger than a single order may request');

export const agpOrderCreateSchema = z
  .object({
    listingId: agpObjectId,
    quantityKg: agpOrderedKg,
    destination: agpDestination,
    sampleId: agpObjectId.optional(),
  })
  .strict();

// The buyer may retry a failed confirmation with the same id; nothing else is
// accepted because price and total are never client input.
export const agpOrderQuerySchema = z.object({
  status: z.enum(AGP_ORDER_STATUSES).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(AGP_PAGE_LIMIT_MAX).optional(),
});

// Transition endpoints take an empty body: the new status is decided by the
// action, not by the caller.
export const agpOrderTransitionSchema = z.object({}).strict();
