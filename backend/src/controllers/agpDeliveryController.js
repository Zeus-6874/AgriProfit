/**
 * AgriProfit delivery job controllers.
 * Purpose: translate delivery service results into API_CONTRACT envelopes.
 * Inputs: authenticated, validated requests.
 * Side effects: writes responses.
 */
import {
  agpListDeliveryJobs,
  agpAcceptDeliveryJob,
  agpUpdateJobStatus,
} from '../services/agpDeliveryService.js';
import { agpSendData, agpSendList } from '../utils/agpResponse.js';
import { agpToDeliveryJob } from '../utils/agpProjections.js';

export async function agpGetDeliveryJobs(req, res) {
  const { items, meta } = await agpListDeliveryJobs(req.user, req.query);
  return agpSendList(res, items.map(agpToDeliveryJob), meta);
}

export async function agpPostAcceptJob(req, res) {
  const job = await agpAcceptDeliveryJob(req.user, req.params.id);
  return agpSendData(res, agpToDeliveryJob(job), 200);
}

export async function agpPostJobStatus(req, res) {
  const job = await agpUpdateJobStatus(req.user, req.params.id, req.body.status);
  return agpSendData(res, agpToDeliveryJob(job), 200);
}
