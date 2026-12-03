/**
 * AgriProfit delivery job routes.
 * Purpose: expose the delivery endpoints from API_CONTRACT. Every route is
 * delivery-partner only; assignment and one-step-at-a-time advancement are
 * enforced in the service.
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import {
  agpGetDeliveryJobs,
  agpPostAcceptJob,
  agpPostJobStatus,
} from '../controllers/agpDeliveryController.js';
import { agpAuthenticate } from '../middleware/agpAuth.js';
import { agpRequireRole } from '../middleware/agpRequireRole.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';
import { agpValidate, agpValidateQuery } from '../middleware/agpValidate.js';
import { agpWriteRateLimit } from '../middleware/agpRateLimit.js';
import {
  agpDeliveryJobQuerySchema,
  agpDeliveryJobStatusSchema,
} from '../validators/agpDeliveryValidators.js';

export const agpDeliveryRouter = Router();

agpDeliveryRouter.get(
  '/',
  agpAuthenticate,
  agpRequireRole('deliveryPartner'),
  agpValidateQuery(agpDeliveryJobQuerySchema),
  agpAsyncHandler(agpGetDeliveryJobs),
);

agpDeliveryRouter.post(
  '/:id/accept',
  agpAuthenticate,
  agpRequireRole('deliveryPartner'),
  agpWriteRateLimit,
  agpAsyncHandler(agpPostAcceptJob),
);

agpDeliveryRouter.post(
  '/:id/status',
  agpAuthenticate,
  agpRequireRole('deliveryPartner'),
  agpWriteRateLimit,
  agpValidate(agpDeliveryJobStatusSchema),
  agpAsyncHandler(agpPostJobStatus),
);
