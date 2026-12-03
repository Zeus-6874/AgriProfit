/**
 * AgriProfit optimizer validators.
 * Purpose: enforce the two optimizer bodies from API_CONTRACT. Neither accepts
 * a price or a total: the server prices every option.
 * Inputs: raw request bodies.
 * Side effects: none.
 */
import { z } from 'zod';

const AGP_MAX_OPTIMIZER_KG = 1_000_000;

const agpObjectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Enter a valid id');

const agpPlace = (label) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(80, `${label} must be at most 80 characters`);

const agpQuantityKg = z
  .number({ invalid_type_error: 'Must be a number of kilograms' })
  .int('Must be a whole number of kilograms')
  .min(1, 'Must be at least 1 kg')
  .max(AGP_MAX_OPTIMIZER_KG, 'Is larger than a single comparison may request');

const agpDestination = z
  .object({
    label: z.string().trim().min(3).max(160).optional(),
    district: agpPlace('District'),
    state: agpPlace('State'),
  })
  .strict();

export const agpOptimizerRouteSchema = z
  .object({
    listingId: agpObjectId,
    quantityKg: agpQuantityKg,
    destination: agpDestination,
  })
  .strict();

export const agpOptimizerProfitSchema = z
  .object({
    listingId: agpObjectId,
    quantityKg: agpQuantityKg,
  })
  .strict();
