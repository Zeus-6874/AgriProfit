/**
 * AgriProfit auth routes.
 * Purpose: mount register, login and the authenticated self endpoint.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import {
  agpPostRegister,
  agpPostLogin,
  agpGetMe,
} from '../controllers/agpAuthController.js';
import { agpValidate } from '../middleware/agpValidate.js';
import { agpAuthenticate } from '../middleware/agpAuth.js';
import { agpAuthRateLimit } from '../middleware/agpRateLimit.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';
import {
  agpRegisterSchema,
  agpLoginSchema,
} from '../validators/agpAuthValidators.js';

export const agpAuthRouter = Router();

agpAuthRouter.post(
  '/register',
  agpAuthRateLimit,
  agpValidate(agpRegisterSchema),
  agpAsyncHandler(agpPostRegister),
);

agpAuthRouter.post(
  '/login',
  agpAuthRateLimit,
  agpValidate(agpLoginSchema),
  agpAsyncHandler(agpPostLogin),
);

agpAuthRouter.get('/me', agpAuthenticate, agpAsyncHandler(agpGetMe));
