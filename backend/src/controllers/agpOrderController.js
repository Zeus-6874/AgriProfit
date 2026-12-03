/**
 * AgriProfit order controllers.
 * Purpose: translate order service results into API_CONTRACT envelopes.
 * Inputs: authenticated, validated requests.
 * Side effects: writes responses.
 */
import {
  agpCreateOrder,
  agpListOrders,
  agpGetOrderById,
  agpConfirmOrder,
  agpRejectOrder,
  agpCancelOrder,
  agpCompleteOrder,
} from '../services/agpOrderService.js';
import { agpSendData, agpSendList } from '../utils/agpResponse.js';
import { agpToOrder } from '../utils/agpProjections.js';

export async function agpGetOrders(req, res) {
  const { items, meta } = await agpListOrders(req.user, req.query);
  return agpSendList(res, items.map(agpToOrder), meta);
}

export async function agpPostOrder(req, res) {
  const order = await agpCreateOrder(req.user, req.body);
  return agpSendData(res, agpToOrder(order), 201);
}

export async function agpGetOrder(req, res) {
  const order = await agpGetOrderById(req.user, req.params.id);
  return agpSendData(res, agpToOrder(order), 200);
}

export async function agpPostOrderConfirm(req, res) {
  const order = await agpConfirmOrder(req.user, req.params.id);
  return agpSendData(res, agpToOrder(order), 200);
}

export async function agpPostOrderReject(req, res) {
  const order = await agpRejectOrder(req.user, req.params.id);
  return agpSendData(res, agpToOrder(order), 200);
}

export async function agpPostOrderCancel(req, res) {
  const order = await agpCancelOrder(req.user, req.params.id);
  return agpSendData(res, agpToOrder(order), 200);
}

export async function agpPostOrderComplete(req, res) {
  const order = await agpCompleteOrder(req.user, req.params.id);
  return agpSendData(res, agpToOrder(order), 200);
}
