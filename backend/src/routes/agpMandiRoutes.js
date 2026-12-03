/**
 * AgriProfit mandi price routes.
 * Purpose: expose GET /mandi-prices to any authenticated user per API_CONTRACT.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import { agpGetMandiPrices } from '../controllers/agpMandiController.js';
import { agpAuthenticate } from '../middleware/agpAuth.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';
import { agpValidateQuery } from '../middleware/agpValidate.js';
import { agpMandiQuerySchema } from '../validators/agpMandiValidators.js';

export const agpMandiRouter = Router();

agpMandiRouter.get(
  '/',
  agpAuthenticate,
  agpValidateQuery(agpMandiQuerySchema),
  agpAsyncHandler(agpGetMandiPrices),
);
