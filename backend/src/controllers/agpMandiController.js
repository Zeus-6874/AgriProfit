/**
 * AgriProfit mandi price controller.
 * Purpose: render stored mandi observations with the contract's list envelope.
 * Inputs: validated query filters.
 * Side effects: writes the response.
 */
import { agpListMandiPrices } from '../services/agpMandiService.js';
import { agpSendList } from '../utils/agpResponse.js';
import { agpToMandiPrice } from '../utils/agpProjections.js';

export async function agpGetMandiPrices(req, res) {
  const { items, meta } = await agpListMandiPrices(req.query);
  return agpSendList(res, items.map(agpToMandiPrice), meta);
}
