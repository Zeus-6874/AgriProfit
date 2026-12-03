/**
 * AgriProfit profile controllers.
 * Purpose: expose the private self shape for edits and the public shape for
 * profile lookups.
 * Inputs: authenticated requests.
 * Side effects: writes responses.
 */
import {
  agpUpdateOwnProfile,
  agpGetPublicProfileById,
} from '../services/agpProfileService.js';
import { agpSendData } from '../utils/agpResponse.js';
import { agpToPrivateUser, agpToPublicProfile } from '../utils/agpProjections.js';

export async function agpPatchMyProfile(req, res) {
  const user = await agpUpdateOwnProfile(req.user, req.body);
  return agpSendData(res, agpToPrivateUser(user), 200);
}

export async function agpGetProfileById(req, res) {
  const user = await agpGetPublicProfileById(req.params.id);
  return agpSendData(res, agpToPublicProfile(user), 200);
}
