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

export const agpRoutes = Router();

agpRoutes.use('/health', agpHealthRouter);
agpRoutes.use('/auth', agpAuthRouter);
agpRoutes.use('/profiles', agpProfileRouter);
