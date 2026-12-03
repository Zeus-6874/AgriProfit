/**
 * AgriProfit mandi price service.
 * Purpose: read stored mandi observations. No live eNAM feed is connected, so
 * every row returns its stored source and isSimulated flag and the response
 * meta states whether the whole page is simulated.
 * Inputs: validated query filters.
 * Side effects: reads the mandiprices collection.
 */
import { AgpMandiPrice } from '../models/AgpMandiPrice.js';
import { agpPagination, agpPaginationMeta } from '../utils/agpPagination.js';

function agpEscapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function agpListMandiPrices(query = {}) {
  const { page, limit, skip } = agpPagination(query);
  const filter = {};

  if (query.cropName) {
    filter.cropName = new RegExp(`^${agpEscapeRegex(query.cropName)}$`, 'i');
  }
  if (query.state) {
    filter.state = new RegExp(`^${agpEscapeRegex(query.state)}$`, 'i');
  }
  if (query.district) {
    filter.district = new RegExp(`^${agpEscapeRegex(query.district)}$`, 'i');
  }

  const [items, total] = await Promise.all([
    AgpMandiPrice.find(filter)
      .sort({ cropName: 1, pricePerKgPaise: -1 })
      .skip(skip)
      .limit(limit),
    AgpMandiPrice.countDocuments(filter),
  ]);

  const meta = agpPaginationMeta(page, limit, total);
  // Empty is reported as empty: an absent source is never presented as live.
  meta.isSimulated = items.length > 0 && items.every((item) => item.isSimulated);

  return { items, meta };
}
