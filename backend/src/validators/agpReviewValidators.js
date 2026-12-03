/**
 * AgriProfit review validators.
 * Purpose: enforce the review body from API_CONTRACT. The client never sends
 * the reviewer, the role or a rating average: those are derived server-side.
 * Inputs: raw request bodies and query strings.
 * Side effects: none.
 */
import { z } from 'zod';
import { AGP_PAGE_LIMIT_MAX } from '../utils/agpPagination.js';

const agpObjectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Enter a valid id');

export const agpReviewCreateSchema = z
  .object({
    orderId: agpObjectId,
    recipientId: agpObjectId,
    // Optional: defaults to the order id for farmer/buyer reviews.
    contextKey: z.string().trim().min(1).max(64).optional(),
    stars: z
      .number({ invalid_type_error: 'Must be a number of stars' })
      .int('Must be a whole number of stars')
      .min(1, 'Must be at least 1 star')
      .max(5, 'Must be at most 5 stars'),
    comment: z
      .string()
      .trim()
      .max(500, 'Must be at most 500 characters')
      .optional(),
  })
  .strict();

export const agpReviewQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).optional(),
});
