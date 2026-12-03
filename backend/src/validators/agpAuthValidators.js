/**
 * AgriProfit authentication validators.
 * Purpose: enforce the registration and login bodies from API_CONTRACT before
 * any database work happens. Unknown keys are rejected so clients cannot set
 * fields such as passwordHash, role counters or isActive.
 * Inputs: raw request bodies.
 * Side effects: none.
 */
import { z } from 'zod';
import { AGP_ROLES } from '../models/AgpUser.js';

export const AGP_PASSWORD_MIN_LENGTH = 8;
export const AGP_PASSWORD_MAX_LENGTH = 72;

export const agpRegisterSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Enter a valid email address')
      .max(160, 'Email must be at most 160 characters'),
    password: z
      .string()
      .min(AGP_PASSWORD_MIN_LENGTH, `Password must be at least ${AGP_PASSWORD_MIN_LENGTH} characters`)
      .max(AGP_PASSWORD_MAX_LENGTH, `Password must be at most ${AGP_PASSWORD_MAX_LENGTH} characters`),
    role: z.enum(AGP_ROLES),
    displayName: z
      .string()
      .trim()
      .min(2, 'Display name must be at least 2 characters')
      .max(60, 'Display name must be at most 60 characters'),
    district: z
      .string()
      .trim()
      .min(2, 'District must be at least 2 characters')
      .max(80, 'District must be at most 80 characters'),
    state: z
      .string()
      .trim()
      .min(2, 'State must be at least 2 characters')
      .max(80, 'State must be at most 80 characters'),
  })
  .strict();

export const agpLoginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Enter a valid email address')
      .max(160, 'Email must be at most 160 characters'),
    password: z
      .string()
      .min(1, 'Password is required')
      .max(AGP_PASSWORD_MAX_LENGTH, `Password must be at most ${AGP_PASSWORD_MAX_LENGTH} characters`),
  })
  .strict();
