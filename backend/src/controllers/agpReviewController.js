/**
 * AgriProfit review controllers.
 * Purpose: expose review submission and the reviews a profile has received.
 * Inputs: authenticated requests.
 * Side effects: writes responses.
 */
import { agpCreateReview, agpListProfileReviews } from '../services/agpReviewService.js';
import { agpSendData, agpSendList } from '../utils/agpResponse.js';
import { agpToReview } from '../utils/agpProjections.js';

export async function agpPostReview(req, res) {
  const review = await agpCreateReview(req.user, req.body);
  return agpSendData(res, agpToReview(review), 201);
}

export async function agpGetProfileReviews(req, res) {
  const { items, meta } = await agpListProfileReviews(req.params.id, req.query);
  return agpSendList(res, items.map(agpToReview), meta);
}
