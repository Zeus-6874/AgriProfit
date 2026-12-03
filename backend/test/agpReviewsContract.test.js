/**
 * AgriProfit review contract tests (no database required).
 * Purpose: verify the review validators, the PROFILE_CONTRACT rating graph
 * (who may rate whom, per order and per delivery job), the eligibility guard
 * and the on-read rating aggregation against API_CONTRACT and PROFILE_CONTRACT.
 * Inputs: none.
 * Side effects: none.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  agpReviewCreateSchema,
  agpReviewQuerySchema,
} from '../src/validators/agpReviewValidators.js';
import {
  agpReviewTargets,
  agpAssertReviewable,
  agpRatingFromRows,
} from '../src/services/agpReviewService.js';
import { agpToReview } from '../src/utils/agpProjections.js';

process.env.NODE_ENV = 'test';

const AGP_ORDER_ID = '64b7f0c2f1a2b3c4d5e6f801';
const AGP_FARMER_ID = '64b7f0c2f1a2b3c4d5e6f802';
const AGP_BUYER_ID = '64b7f0c2f1a2b3c4d5e6f803';
const AGP_PARTNER_ID = '64b7f0c2f1a2b3c4d5e6f804';
const AGP_OUTSIDER_ID = '64b7f0c2f1a2b3c4d5e6f805';
const AGP_JOB_ID = '64b7f0c2f1a2b3c4d5e6f806';

const AGP_ORDER = {
  _id: AGP_ORDER_ID,
  farmerId: AGP_FARMER_ID,
  buyerId: AGP_BUYER_ID,
  buyerRole: 'wholesaler',
  status: 'completed',
};

const AGP_DIRECT_JOB = {
  _id: AGP_JOB_ID,
  orderId: AGP_ORDER_ID,
  legType: 'direct',
  partnerId: AGP_PARTNER_ID,
  status: 'delivered',
};

const AGP_JOBS = [AGP_DIRECT_JOB];

function agpExpectStatus(fn, status) {
  assert.throws(fn, (error) => {
    assert.equal(error.status, status);
    return true;
  });
}

describe('review submission validation', () => {
  test('accepts a 1-5 star review without a comment', () => {
    const parsed = agpReviewCreateSchema.parse({
      orderId: AGP_ORDER_ID,
      recipientId: AGP_FARMER_ID,
      stars: 5,
    });
    assert.equal(parsed.stars, 5);
    assert.equal(parsed.comment, undefined);
  });

  test('rejects a rating outside 1-5 or a fractional rating', () => {
    for (const stars of [0, 6, 4.5, -1]) {
      assert.equal(
        agpReviewCreateSchema.safeParse({ orderId: AGP_ORDER_ID, recipientId: AGP_FARMER_ID, stars })
          .success,
        false,
        `stars ${stars} must be refused`,
      );
    }
  });

  test('rejects a comment longer than 500 characters', () => {
    const result = agpReviewCreateSchema.safeParse({
      orderId: AGP_ORDER_ID,
      recipientId: AGP_FARMER_ID,
      stars: 4,
      comment: 'x'.repeat(501),
    });
    assert.equal(result.success, false);
  });

  test('rejects client-supplied derived fields such as reviewerId or role', () => {
    const result = agpReviewCreateSchema.safeParse({
      orderId: AGP_ORDER_ID,
      recipientId: AGP_FARMER_ID,
      stars: 4,
      reviewerId: AGP_BUYER_ID,
    });
    assert.equal(result.success, false);
  });

  test('accepts an oversized limit for the shared pagination helper to clamp', () => {
    assert.equal(agpReviewQuerySchema.parse({ limit: '500' }).limit, 500);
  });
});

describe('rating graph (PROFILE_CONTRACT)', () => {
  test('a buyer may rate the farmer on the order and the direct partner on the job', () => {
    const targets = agpReviewTargets(AGP_ORDER, { id: AGP_BUYER_ID }, AGP_JOBS);
    assert.deepEqual(
      targets.map((target) => [target.recipientId, target.contextKey, target.recipientRole]),
      [
        [AGP_FARMER_ID, AGP_ORDER_ID, 'farmer'],
        [AGP_PARTNER_ID, AGP_JOB_ID, 'deliveryPartner'],
      ],
    );
  });

  test('a farmer may rate the buyer and the direct partner', () => {
    const targets = agpReviewTargets(AGP_ORDER, { id: AGP_FARMER_ID }, AGP_JOBS);
    assert.deepEqual(
      targets.map((target) => [target.recipientId, target.contextKey]),
      [
        [AGP_BUYER_ID, AGP_ORDER_ID],
        [AGP_PARTNER_ID, AGP_JOB_ID],
      ],
    );
  });

  test('a direct partner may rate both parties they met, under the job context', () => {
    const targets = agpReviewTargets(AGP_ORDER, { id: AGP_PARTNER_ID }, AGP_JOBS);
    assert.deepEqual(
      targets.map((target) => [target.recipientId, target.contextKey]),
      [
        [AGP_FARMER_ID, AGP_JOB_ID],
        [AGP_BUYER_ID, AGP_JOB_ID],
      ],
    );
  });

  test('an outsider has no review targets', () => {
    assert.deepEqual(agpReviewTargets(AGP_ORDER, { id: AGP_OUTSIDER_ID }, AGP_JOBS), []);
  });

  test('a first-mile partner may only rate the farmer they collected from', () => {
    const jobs = [{ ...AGP_DIRECT_JOB, legType: 'firstMile' }];
    const targets = agpReviewTargets(AGP_ORDER, { id: AGP_PARTNER_ID }, jobs);
    assert.deepEqual(
      targets.map((target) => target.recipientId),
      [AGP_FARMER_ID],
    );
  });
});

describe('review eligibility guard', () => {
  const review = (overrides = {}) => ({
    order: AGP_ORDER,
    reviewer: { id: AGP_BUYER_ID },
    recipientId: AGP_FARMER_ID,
    contextKey: AGP_ORDER_ID,
    jobs: AGP_JOBS,
    ...overrides,
  });

  test('accepts a completed order between two parties', () => {
    const target = agpAssertReviewable(review());
    assert.equal(target.recipientId, AGP_FARMER_ID);
  });

  test('refuses any review before the order is completed', () => {
    for (const status of ['pending', 'confirmed', 'inTransit', 'delivered']) {
      agpExpectStatus(
        () => agpAssertReviewable(review({ order: { ...AGP_ORDER, status } })),
        409,
      );
    }
  });

  test('refuses a review from someone who was not in the transaction', () => {
    agpExpectStatus(() => agpAssertReviewable(review({ reviewer: { id: AGP_OUTSIDER_ID } })), 403);
  });

  test('refuses rating yourself', () => {
    agpExpectStatus(
      () => agpAssertReviewable(review({ reviewer: { id: AGP_FARMER_ID } })),
      400,
    );
  });

  test('refuses a recipient outside the rating graph', () => {
    agpExpectStatus(
      () =>
        agpAssertReviewable(
          review({ recipientId: AGP_PARTNER_ID, contextKey: AGP_ORDER_ID }),
        ),
      403,
    );
  });

  test('refuses a partner review with the wrong context key', () => {
    agpExpectStatus(
      () =>
        agpAssertReviewable(
          review({ recipientId: AGP_PARTNER_ID, contextKey: AGP_ORDER_ID }),
        ),
      403,
    );
  });

  test('refuses a review of a 404 order', () => {
    agpExpectStatus(() => agpAssertReviewable(review({ order: null })), 404);
  });
});

describe('rating aggregation on read', () => {
  test('returns null average and zero counts when there are no reviews', () => {
    const summary = agpRatingFromRows([]);
    assert.equal(summary.ratingAverage, null);
    assert.equal(summary.ratingCount, 0);
    assert.deepEqual(summary.ratingDistribution, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  });

  test('averages star counts to two decimals with a distribution', () => {
    const summary = agpRatingFromRows([
      { _id: 5, count: 2 },
      { _id: 4, count: 1 },
    ]);
    assert.equal(summary.ratingAverage, 4.67);
    assert.equal(summary.ratingCount, 3);
    assert.equal(summary.ratingDistribution[5], 2);
    assert.equal(summary.ratingDistribution[4], 1);
    assert.equal(summary.ratingDistribution[1], 0);
  });

  test('ignores malformed star buckets instead of skewing the average', () => {
    const summary = agpRatingFromRows([{ _id: 9, count: 4 }, { _id: 3, count: 1 }]);
    assert.equal(summary.ratingCount, 1);
    assert.equal(summary.ratingAverage, 3);
  });
});

describe('review response shape', () => {
  test('exposes the reviewer summary, stars, comment and context', () => {
    const projected = agpToReview({
      _id: AGP_ORDER_ID,
      orderId: AGP_ORDER_ID,
      reviewerId: {
        _id: AGP_BUYER_ID,
        role: 'wholesaler',
        displayName: 'Meera Shah',
        district: 'Nashik',
        state: 'Maharashtra',
      },
      reviewerRole: 'wholesaler',
      recipientId: AGP_FARMER_ID,
      contextKey: AGP_ORDER_ID,
      stars: 4,
      comment: 'Accurate weight and clean crates.',
      createdAt: new Date('2026-12-03T10:00:00.000Z'),
    });

    assert.equal(projected.reviewerName, 'Meera Shah');
    assert.equal(projected.reviewerId, AGP_BUYER_ID);
    assert.equal(projected.reviewer.role, 'wholesaler');
    assert.equal(projected.stars, 4);
    assert.equal(projected.comment, 'Accurate weight and clean crates.');
    assert.equal(projected.contextKey, AGP_ORDER_ID);
  });
});
