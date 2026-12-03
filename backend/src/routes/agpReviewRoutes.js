/**
 * AgriProfit review routes.
 * Purpose: mount verified review submission. Eligibility (completed order,
 * participant pairing, one review per context) is enforced in the service.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import { agpPostReview } from '../controllers/agpReviewController.js';
import { agpAuthenticate } from '../middleware/agpAuth.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';
import { agpValidate } from '../middleware/agpValidate.js';
import { agpWriteRateLimit } from '../middleware/agpRateLimit.js';
import { agpReviewCreateSchema } from '../validators/agpReviewValidators.js';

export const agpReviewRouter = Router();

agpReviewRouter.post(
  '/',
  agpAuthenticate,
  agpWriteRateLimit,
  agpValidate(agpReviewCreateSchema),
  agpAsyncHandler(agpPostReview),
);
