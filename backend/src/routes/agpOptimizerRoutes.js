/**
 * AgriProfit optimizer routes.
 * Purpose: expose POST /optimizer/routes and POST /optimizer/profit, the two
 * paths the frontend already calls. Any authenticated role may compare routes;
 * nothing is written, so no write throttle is applied.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import {
  agpPostRouteOptimizer,
  agpPostProfitOptimizer,
} from '../controllers/agpOptimizerController.js';
import { agpAuthenticate } from '../middleware/agpAuth.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';
import { agpValidate } from '../middleware/agpValidate.js';
import {
  agpOptimizerRouteSchema,
  agpOptimizerProfitSchema,
} from '../validators/agpOptimizerValidators.js';

export const agpOptimizerRouter = Router();

agpOptimizerRouter.post(
  '/routes',
  agpAuthenticate,
  agpValidate(agpOptimizerRouteSchema),
  agpAsyncHandler(agpPostRouteOptimizer),
);

agpOptimizerRouter.post(
  '/profit',
  agpAuthenticate,
  agpValidate(agpOptimizerProfitSchema),
  agpAsyncHandler(agpPostProfitOptimizer),
);
