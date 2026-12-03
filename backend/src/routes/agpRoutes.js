/**
 * AgriProfit API router.
 * Purpose: aggregate the T1 route groups under the /api base path.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import { agpHealthRouter } from './agpHealthRoutes.js';
import { agpAuthRouter } from './agpAuthRoutes.js';
import { agpProfileRouter } from './agpProfileRoutes.js';
import { agpListingRouter } from './agpListingRoutes.js';
import { agpMandiRouter } from './agpMandiRoutes.js';
import { agpOrderRouter } from './agpOrderRoutes.js';
import { agpDeliveryRouter } from './agpDeliveryRoutes.js';
import { agpOptimizerRouter } from './agpOptimizerRoutes.js';
import { agpReviewRouter } from './agpReviewRoutes.js';
import { agpEnsureDb } from '../middleware/agpEnsureDb.js';

export const agpRoutes = Router();

agpRoutes.use('/health', agpHealthRouter);

// Health stays public and unguarded so it can report `down`; every data route
// requires a live connection first.
agpRoutes.use(agpEnsureDb);

agpRoutes.use('/auth', agpAuthRouter);
agpRoutes.use('/profiles', agpProfileRouter);
agpRoutes.use('/listings', agpListingRouter);
agpRoutes.use('/mandi-prices', agpMandiRouter);
agpRoutes.use('/orders', agpOrderRouter);
agpRoutes.use('/delivery-jobs', agpDeliveryRouter);
agpRoutes.use('/optimizer', agpOptimizerRouter);
agpRoutes.use('/reviews', agpReviewRouter);
