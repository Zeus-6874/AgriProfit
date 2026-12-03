/**
 * AgriProfit profile routes.
 * Purpose: mount the self profile patch and the authenticated public profile
 * read. Both require a token per API_CONTRACT; the lookup returns the public
 * shape only.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import {
  agpPatchMyProfile,
  agpGetProfileById,
} from '../controllers/agpProfileController.js';
import { agpGetProfileReviews } from '../controllers/agpReviewController.js';
import { agpValidate, agpValidateQuery } from '../middleware/agpValidate.js';
import { agpReviewQuerySchema } from '../validators/agpReviewValidators.js';
import { agpAuthenticate } from '../middleware/agpAuth.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';
import { agpProfilePatchSchema } from '../validators/agpProfileValidators.js';

export const agpProfileRouter = Router();

agpProfileRouter.patch(
  '/me',
  agpAuthenticate,
  agpValidate(agpProfilePatchSchema),
  agpAsyncHandler(agpPatchMyProfile),
);

agpProfileRouter.get('/:id', agpAuthenticate, agpAsyncHandler(agpGetProfileById));

// Reviews a profile has received, with the rating summary in meta.
agpProfileRouter.get(
  '/:id/reviews',
  agpAuthenticate,
  agpValidateQuery(agpReviewQuerySchema),
  agpAsyncHandler(agpGetProfileReviews),
);
