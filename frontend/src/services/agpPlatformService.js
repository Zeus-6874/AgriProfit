/**
 * AgriProfit domain service layer.
 * Purpose: call exact endpoints in docs/API_CONTRACT.md via agpApiRequest.
 * - Live endpoints (auth, profiles, listings, mandi-prices) never fake data.
 * - Unbuilt read endpoints (orders, optimizer, delivery-jobs, hub, samples, reviews,
 *   requirements, analytics) return clearly labelled "preview" data when the backend
 *   responds 404 NOT_FOUND.
 * - Transactional writes (create/transition order, accept/update delivery job, hub
 *   receive/dispatch, reviews, samples, requirements) NEVER simulate success when
 *   logged in live and an endpoint is not yet connected (404 NOT_FOUND).
 */

import { agpApiRequest, AgpApiError } from './agpApiRequest.js';
import { agpDemoStore } from '../mocks/agpDemoStore.js';

function agpIsEndpointNotBuilt(error) {
  return error instanceof AgpApiError && error.status === 404 && error.code === 'NOT_FOUND';
}

function agpEndpointNotConnectedError(label) {
  return new AgpApiError({
    status: 404,
    code: 'NOT_FOUND',
    message: `${label} is not connected on the backend yet (Preview only — awaiting TL endpoint).`,
  });
}

async function agpReadWithPreview({ isDemoSession, allowPreview = false, liveCall, mockCall }) {
  if (isDemoSession) {
    const result = await mockCall();
    return {
      ...(result && result.meta !== undefined ? result : { data: result }),
      dataSource: 'demo-mock',
    };
  }
  try {
    const result = await liveCall();
    return {
      ...(result && result.meta !== undefined ? result : { data: result }),
      dataSource: 'live',
    };
  } catch (error) {
    if (allowPreview && agpIsEndpointNotBuilt(error)) {
      const preview = await mockCall();
      return {
        ...(preview && preview.meta !== undefined ? preview : { data: preview }),
        dataSource: 'preview',
      };
    }
    throw error;
  }
}

async function agpWriteStrict({ isDemoSession, actionLabel, liveCall, mockCall }) {
  if (isDemoSession) {
    const result = await mockCall();
    return {
      data: result,
      dataSource: 'demo-mock',
    };
  }
  try {
    const result = await liveCall();
    return {
      data: result,
      dataSource: 'live',
    };
  } catch (error) {
    if (agpIsEndpointNotBuilt(error)) {
      throw agpEndpointNotConnectedError(actionLabel);
    }
    throw error;
  }
}

export async function agpCheckHealth() {
  return agpApiRequest('/health');
}

export async function agpLogin({ email, password }) {
  return agpApiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export async function agpRegister({ email, password, role, displayName, district, state }) {
  return agpApiRequest('/auth/register', {
    method: 'POST',
    body: { email, password, role, displayName, district, state },
  });
}

export async function agpFetchMe() {
  return agpApiRequest('/auth/me');
}

export async function agpUpdateMyProfile(patch, { isDemoSession = false, userId } = {}) {
  if (isDemoSession) {
    return {
      data: agpDemoStore.updateOwnProfile(userId, patch),
      dataSource: 'demo-mock',
    };
  }
  const data = await agpApiRequest('/profiles/me', {
    method: 'PATCH',
    body: patch,
  });
  return { data, dataSource: 'live' };
}

export async function agpGetPublicProfile(id, { isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest(`/profiles/${id}`),
    mockCall: () => {
      const profile = agpDemoStore.getPublicProfile(id);
      if (!profile) {
        throw new AgpApiError({ status: 404, code: 'NOT_FOUND', message: 'Profile not found' });
      }
      return profile;
    },
  });
}

export async function agpGetProfileReviews(id, { isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest(`/profiles/${id}/reviews`, { preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getProfileReviews(id),
  });
}

export async function agpGetListings(query = {}, { isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest('/listings', { query, preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getListings(query),
  });
}

export async function agpGetListingById(id, { isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest(`/listings/${id}`),
    mockCall: () => agpDemoStore.getListingById(id),
  });
}

export async function agpCreateListing(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Create listing',
    liveCall: () => agpApiRequest('/listings', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createListing(actorUser, payload),
  });
}

export async function agpUpdateListing(id, patch, { isDemoSession = false } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Update listing',
    liveCall: () => agpApiRequest(`/listings/${id}`, { method: 'PATCH', body: patch }),
    mockCall: () => agpDemoStore.updateListing(id, patch),
  });
}

export async function agpGetMandiPrices(query = {}, { isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest('/mandi-prices', { query, preserveEnvelope: true }),
    mockCall: () => ({
      data: agpDemoStore.getMandiPrices(query),
      meta: { page: 1, limit: 20, total: 5, isSimulated: true },
    }),
  });
}

export async function agpRunProfitOptimizer(payload, { isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest('/optimizer/profit', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.optimizeProfit(payload),
  });
}

export async function agpRunRouteOptimizer(payload, { isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest('/optimizer/routes', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.optimizeRoutes(payload),
  });
}

export async function agpCreateOrder(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Bulk order placement',
    liveCall: () => agpApiRequest('/orders', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createOrder(actorUser, payload),
  });
}

export async function agpGetOrders(query = {}, { isDemoSession = false, actorUser } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest('/orders', { query, preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getOrders(actorUser, query),
  });
}

export async function agpGetOrderById(id, { isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest(`/orders/${id}`),
    mockCall: () => agpDemoStore.getOrderById(id),
  });
}

export async function agpTransitionOrder(id, action, { isDemoSession = false, optionId } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: `Order ${action}`,
    liveCall: () => agpApiRequest(`/orders/${id}/${action}`, { method: 'POST', body: {} }),
    mockCall: () => agpDemoStore.transitionOrder(id, action, { optionId }),
  });
}

export async function agpGetDeliveryJobs(query = {}, { isDemoSession = false, actorUser } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: false,
    liveCall: () => agpApiRequest('/delivery-jobs', { query, preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getDeliveryJobs(actorUser, query),
  });
}

export async function agpAcceptDeliveryJob(id, { isDemoSession = false, actorUser } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Accept delivery job',
    liveCall: () => agpApiRequest(`/delivery-jobs/${id}/accept`, { method: 'POST', body: {} }),
    mockCall: () => agpDemoStore.acceptDeliveryJob(actorUser, id),
  });
}

export async function agpUpdateJobStatus(id, status, { isDemoSession = false } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Delivery job status update',
    liveCall: () => agpApiRequest(`/delivery-jobs/${id}/status`, { method: 'POST', body: { status } }),
    mockCall: () => agpDemoStore.updateJobStatus(id, status),
  });
}

export async function agpGetHubs({ isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: true,
    liveCall: () => agpApiRequest('/hubs'),
    mockCall: () => agpDemoStore.getHubs(),
  });
}

export async function agpGetHubIncoming({ isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: true,
    liveCall: () => agpApiRequest('/hub/incoming'),
    mockCall: () => agpDemoStore.getHubIncoming(),
  });
}

export async function agpGetHubInventory({ isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: true,
    liveCall: () => agpApiRequest('/hub/inventory'),
    mockCall: () => agpDemoStore.getHubInventory(),
  });
}

export async function agpHubReceive(payload, { isDemoSession = false } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Hub receipt verification',
    liveCall: () => agpApiRequest('/hub/receive', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.hubReceive(payload),
  });
}

export async function agpHubDispatch(payload, { isDemoSession = false } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Hub last-mile dispatch',
    liveCall: () => agpApiRequest('/hub/dispatch', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.hubDispatch(payload),
  });
}

export async function agpGetSamples({ isDemoSession = false, actorUser } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: true,
    liveCall: () => agpApiRequest('/samples', { preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getSamples(actorUser),
  });
}

export async function agpCreateSample(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Sample request',
    liveCall: () => agpApiRequest('/samples', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createSample(actorUser, payload),
  });
}

export async function agpUpdateSampleStatus(id, status, { isDemoSession = false } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Sample status update',
    liveCall: () => agpApiRequest(`/samples/${id}/status`, { method: 'POST', body: { status } }),
    mockCall: () => agpDemoStore.updateSampleStatus(id, status),
  });
}

export async function agpCreateReview(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Review submission',
    liveCall: () => agpApiRequest('/reviews', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createReview(actorUser, payload),
  });
}

export async function agpGetRequirements({ isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: true,
    liveCall: () => agpApiRequest('/requirements', { preserveEnvelope: true }),
    mockCall: () => agpDemoStore.getRequirements(),
  });
}

export async function agpCreateRequirement(payload, { isDemoSession = false, actorUser } = {}) {
  return agpWriteStrict({
    isDemoSession,
    actionLabel: 'Publish procurement requirement',
    liveCall: () => agpApiRequest('/requirements', { method: 'POST', body: payload }),
    mockCall: () => agpDemoStore.createRequirement(actorUser, payload),
  });
}

export async function agpGetGovernmentAnalytics({ isDemoSession = false } = {}) {
  return agpReadWithPreview({
    isDemoSession,
    allowPreview: true,
    liveCall: () => agpApiRequest('/analytics/government'),
    mockCall: () => agpDemoStore.getGovernmentAnalytics(),
  });
}
