/**
 * AgriProfit listing controllers.
 * Purpose: translate service results into API_CONTRACT list and item
 * envelopes using the listing projection.
 * Inputs: authenticated, validated requests.
 * Side effects: writes responses.
 */
import {
  agpCreateListing,
  agpListListings,
  agpGetListingById,
  agpUpdateListing,
} from '../services/agpListingService.js';
import { agpSendData, agpSendList } from '../utils/agpResponse.js';
import { agpToListing } from '../utils/agpProjections.js';

export async function agpGetListings(req, res) {
  const { items, meta } = await agpListListings(req.user, req.query);
  return agpSendList(res, items.map(agpToListing), meta);
}

export async function agpPostListing(req, res) {
  const listing = await agpCreateListing(req.user, req.body);
  return agpSendData(res, agpToListing(listing), 201);
}

export async function agpGetListing(req, res) {
  const listing = await agpGetListingById(req.params.id);
  return agpSendData(res, agpToListing(listing), 200);
}

export async function agpPatchListing(req, res) {
  const listing = await agpUpdateListing(req.user, req.params.id, req.body);
  return agpSendData(res, agpToListing(listing), 200);
}
