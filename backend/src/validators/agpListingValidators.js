/**
 * AgriProfit listing validators.
 * Purpose: enforce the listing bodies and query filters from API_CONTRACT.
 * Unknown body keys are rejected so a client cannot set farmerId, status
 * counters or timestamps; unknown query keys are stripped so cache-busters do
 * not fail a read.
 * Inputs: raw request bodies and query strings.
 * Side effects: none.
 */
import { z } from 'zod';
import {
  AGP_LISTING_CATEGORIES,
  AGP_LISTING_GRADES,
  AGP_LISTING_STATUSES,
} from '../models/AgpListing.js';
import { AGP_PAGE_LIMIT_MAX } from '../utils/agpPagination.js';

const AGP_CROP_NAME_MAX = 60;
const AGP_PLACE_MAX = 80;
const AGP_MAX_AVAILABLE_KG = 1_000_000;
const AGP_MAX_PRICE_PER_KG_PAISE = 10_000_000;

const agpCropName = z
  .string()
  .trim()
  .min(2, 'Crop name must be at least 2 characters')
  .max(AGP_CROP_NAME_MAX, `Crop name must be at most ${AGP_CROP_NAME_MAX} characters`);

const agpPlace = (label) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(AGP_PLACE_MAX, `${label} must be at most ${AGP_PLACE_MAX} characters`);

const agpBatchCode = z
  .string()
  .trim()
  .min(3, 'Batch code must be at least 3 characters')
  .max(32, 'Batch code must be at most 32 characters')
  .regex(/^[A-Za-z0-9-]+$/, 'Use letters, digits and dashes only')
  .transform((value) => value.toUpperCase());

const agpAvailableKg = z
  .number({ invalid_type_error: 'Must be a number of kilograms' })
  .int('Must be a whole number of kilograms')
  .min(1, 'Must be at least 1 kg')
  .max(AGP_MAX_AVAILABLE_KG, 'Is larger than a single listing may offer');

const agpPricePerKgPaise = z
  .number({ invalid_type_error: 'Must be a number of paise' })
  .int('Must be a whole number of paise')
  .min(1, 'Must be at least 1 paise per kg')
  .max(AGP_MAX_PRICE_PER_KG_PAISE, 'Is larger than a single listing may ask');

const agpImageUrl = z
  .string()
  .trim()
  .url('Enter a valid URL')
  .max(500, 'Image URL must be at most 500 characters');

export const agpListingCreateSchema = z
  .object({
    cropName: agpCropName,
    category: z.enum(AGP_LISTING_CATEGORIES),
    batchCode: agpBatchCode,
    qualityGrade: z.enum(AGP_LISTING_GRADES),
    availableKg: agpAvailableKg,
    pricePerKgPaise: agpPricePerKgPaise,
    district: agpPlace('District'),
    state: agpPlace('State'),
    imageUrl: agpImageUrl.optional(),
  })
  .strict();

export const agpListingPatchSchema = z
  .object({
    cropName: agpCropName.optional(),
    category: z.enum(AGP_LISTING_CATEGORIES).optional(),
    qualityGrade: z.enum(AGP_LISTING_GRADES).optional(),
    availableKg: agpAvailableKg.optional(),
    pricePerKgPaise: agpPricePerKgPaise.optional(),
    district: agpPlace('District').optional(),
    state: agpPlace('State').optional(),
    status: z.enum(AGP_LISTING_STATUSES).optional(),
    imageUrl: agpImageUrl.optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: 'Provide at least one field to update',
  });

// Query strings strip unknown keys; `mine` narrows the list to the caller's
// own listings, which the farmer dashboard needs.
export const agpListingQuerySchema = z.object({
  cropName: agpCropName.optional(),
  category: z.enum(AGP_LISTING_CATEGORIES).optional(),
  district: agpPlace('District').optional(),
  status: z.enum(AGP_LISTING_STATUSES).optional(),
  mine: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(AGP_PAGE_LIMIT_MAX).optional(),
});
