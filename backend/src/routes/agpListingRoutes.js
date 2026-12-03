/**
 * AgriProfit listing routes.
 * Purpose: expose the listing endpoints from API_CONTRACT. Reads need any
 * authenticated user; writes need a farmer and are rate limited.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import {
  agpGetListings,
  agpPostListing,
  agpGetListing,
  agpPatchListing,
} from '../controllers/agpListingController.js';
import { agpAuthenticate } from '../middleware/agpAuth.js';
import { agpRequireRole } from '../middleware/agpRequireRole.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';
import { agpValidate, agpValidateQuery } from '../middleware/agpValidate.js';
import { agpWriteRateLimit } from '../middleware/agpRateLimit.js';
import {
  agpListingCreateSchema,
  agpListingPatchSchema,
  agpListingQuerySchema,
} from '../validators/agpListingValidators.js';

export const agpListingRouter = Router();

agpListingRouter.get(
  '/',
  agpAuthenticate,
  agpValidateQuery(agpListingQuerySchema),
  agpAsyncHandler(agpGetListings),
);

agpListingRouter.post(
  '/',
  agpAuthenticate,
  agpRequireRole('farmer'),
  agpWriteRateLimit,
  agpValidate(agpListingCreateSchema),
  agpAsyncHandler(agpPostListing),
);

agpListingRouter.get('/:id', agpAuthenticate, agpAsyncHandler(agpGetListing));

agpListingRouter.patch(
  '/:id',
  agpAuthenticate,
  agpRequireRole('farmer'),
  agpWriteRateLimit,
  agpValidate(agpListingPatchSchema),
  agpAsyncHandler(agpPatchListing),
);
