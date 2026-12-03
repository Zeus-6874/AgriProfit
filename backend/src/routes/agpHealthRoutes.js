/**
 * AgriProfit health routes.
 * Purpose: expose the public GET /api/health endpoint.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import { agpGetHealth } from '../controllers/agpHealthController.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';

export const agpHealthRouter = Router();

agpHealthRouter.get('/', agpAsyncHandler(agpGetHealth));
