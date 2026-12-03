/**
 * AgriProfit mandi price query validator.
 * Purpose: accept the cropName and state filters from API_CONTRACT plus place
 * and paging filters, stripping unknown keys.
 * Inputs: raw query strings.
 * Side effects: none.
 */
import { z } from 'zod';
import { AGP_PAGE_LIMIT_MAX } from '../utils/agpPagination.js';

export const agpMandiQuerySchema = z.object({
  cropName: z.string().trim().min(2, 'Crop name must be at least 2 characters').max(60).optional(),
  state: z.string().trim().min(2, 'State must be at least 2 characters').max(80).optional(),
  district: z.string().trim().min(2, 'District must be at least 2 characters').max(80).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(AGP_PAGE_LIMIT_MAX).optional(),
});
