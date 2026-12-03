/**
 * AgriProfit order routes.
 * Purpose: expose the order endpoints from API_CONTRACT. Placement is limited
 * to buyers, reads to the two parties, and each transition to the party that
 * ORDER_FLOW allows (enforced again in the service).
 * Inputs: none.
 * Side effects: none.
 */
import { Router } from 'express';
import {
  agpGetOrders,
  agpPostOrder,
  agpGetOrder,
  agpPostOrderConfirm,
  agpPostOrderReject,
  agpPostOrderCancel,
  agpPostOrderComplete,
} from '../controllers/agpOrderController.js';
import { agpAuthenticate } from '../middleware/agpAuth.js';
import { agpRequireRole } from '../middleware/agpRequireRole.js';
import { agpAsyncHandler } from '../middleware/agpAsyncHandler.js';
import { agpValidate, agpValidateQuery } from '../middleware/agpValidate.js';
import { agpWriteRateLimit } from '../middleware/agpRateLimit.js';
import {
  agpOrderCreateSchema,
  agpOrderQuerySchema,
  agpOrderTransitionSchema,
} from '../validators/agpOrderValidators.js';

export const agpOrderRouter = Router();

agpOrderRouter.get(
  '/',
  agpAuthenticate,
  agpValidateQuery(agpOrderQuerySchema),
  agpAsyncHandler(agpGetOrders),
);

agpOrderRouter.post(
  '/',
  agpAuthenticate,
  agpRequireRole('wholesaler', 'government'),
  agpWriteRateLimit,
  agpValidate(agpOrderCreateSchema),
  agpAsyncHandler(agpPostOrder),
);

agpOrderRouter.get('/:id', agpAuthenticate, agpAsyncHandler(agpGetOrder));

// Farmers confirm or reject the orders placed on their listings.
agpOrderRouter.post(
  '/:id/confirm',
  agpAuthenticate,
  agpRequireRole('farmer'),
  agpWriteRateLimit,
  agpValidate(agpOrderTransitionSchema),
  agpAsyncHandler(agpPostOrderConfirm),
);

agpOrderRouter.post(
  '/:id/reject',
  agpAuthenticate,
  agpRequireRole('farmer'),
  agpWriteRateLimit,
  agpValidate(agpOrderTransitionSchema),
  agpAsyncHandler(agpPostOrderReject),
);

// Buyers cancel their own pending order or confirm receipt of a delivered one.
agpOrderRouter.post(
  '/:id/cancel',
  agpAuthenticate,
  agpRequireRole('wholesaler', 'government'),
  agpWriteRateLimit,
  agpValidate(agpOrderTransitionSchema),
  agpAsyncHandler(agpPostOrderCancel),
);

agpOrderRouter.post(
  '/:id/complete',
  agpAuthenticate,
  agpRequireRole('wholesaler', 'government'),
  agpWriteRateLimit,
  agpValidate(agpOrderTransitionSchema),
  agpAsyncHandler(agpPostOrderComplete),
);
