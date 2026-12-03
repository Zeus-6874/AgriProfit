/**
 * AgriProfit profile validators.
 * Purpose: validate the PATCH /profiles/me body. Role-specific profile fields
 * are checked against an allow-list in the profile service, because the
 * permitted keys depend on the stored role.
 * Inputs: raw request body.
 * Side effects: none.
 */
import { z } from 'zod';

export const agpProfilePatchSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Display name must be at least 2 characters')
      .max(60, 'Display name must be at most 60 characters')
      .optional(),
    phone: z
      .string()
      .trim()
      .min(6, 'Phone must be at least 6 characters')
      .max(20, 'Phone must be at most 20 characters')
      .optional(),
    avatarUrl: z
      .string()
      .trim()
      .url('Enter a valid URL')
      .max(500, 'Avatar URL must be at most 500 characters')
      .optional(),
    bio: z
      .string()
      .trim()
      .max(500, 'Bio must be at most 500 characters')
      .optional(),
    district: z
      .string()
      .trim()
      .min(2, 'District must be at least 2 characters')
      .max(80, 'District must be at most 80 characters')
      .optional(),
    state: z
      .string()
      .trim()
      .min(2, 'State must be at least 2 characters')
      .max(80, 'State must be at most 80 characters')
      .optional(),
    profile: z.record(z.unknown()).optional(),
  })
  .strict();
