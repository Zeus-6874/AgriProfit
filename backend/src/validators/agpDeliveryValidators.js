/**
 * AgriProfit delivery job validators.
 * Purpose: enforce the job list filters and the status update body from
 * API_CONTRACT. A partner may only move a job forward by one step, so
 * `available` and `accepted` are refused in the status body.
 * Inputs: raw request bodies and query strings.
 * Side effects: none.
 */
import { z } from 'zod';
import { AGP_JOB_STATUSES } from '../models/AgpDeliveryJob.js';
import { AGP_PAGE_LIMIT_MAX } from '../utils/agpPagination.js';

export const agpDeliveryJobQuerySchema = z.object({
  status: z.enum(AGP_JOB_STATUSES).optional(),
  mine: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(AGP_PAGE_LIMIT_MAX).optional(),
});

export const agpDeliveryJobStatusSchema = z
  .object({
    status: z.enum(['pickedUp', 'delivered']),
  })
  .strict();
