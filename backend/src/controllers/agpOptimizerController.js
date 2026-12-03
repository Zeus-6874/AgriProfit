/**
 * AgriProfit optimizer controllers.
 * Purpose: return the ranked option set for the route and profit comparisons.
 * The service result is already the documented shape, so it is sent unchanged.
 * Inputs: authenticated, validated requests.
 * Side effects: writes responses.
 */
import {
  agpRunRouteOptimizer,
  agpRunProfitOptimizer,
} from '../services/agpOptimizerService.js';
import { agpSendData } from '../utils/agpResponse.js';

export async function agpPostRouteOptimizer(req, res) {
  const result = await agpRunRouteOptimizer(req.body);
  return agpSendData(res, result, 200);
}

export async function agpPostProfitOptimizer(req, res) {
  const result = await agpRunProfitOptimizer(req.body);
  return agpSendData(res, result, 200);
}
