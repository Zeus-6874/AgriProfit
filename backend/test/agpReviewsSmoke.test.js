/**
 * AgriProfit review database smoke test.
 * Purpose: prove against the configured database that a review is accepted only
 * after the order is completed, that one reviewer cannot rate the same recipient
 * twice for the same context, and that a profile's rating average is aggregated
 * on read. Skips when MONGODB_URI is absent so a missing database can never look
 * like a pass.
 * Inputs: backend/.env plus the seeded demo accounts.
 * Side effects: creates and deletes an AGPTEST listing, its order, job and reviews.
 */
import 'dotenv/config';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { agpConnectDb, agpDisconnectDb } from '../src/config/agpDb.js';
import { AgpUser } from '../src/models/AgpUser.js';
import { AgpListing } from '../src/models/AgpListing.js';
import { AgpOrder } from '../src/models/AgpOrder.js';
import { AgpDeliveryJob } from '../src/models/AgpDeliveryJob.js';
import { AgpReview } from '../src/models/AgpReview.js';
import { agpCreateOrder, agpConfirmOrder, agpCompleteOrder } from '../src/services/agpOrderService.js';
import { agpAcceptDeliveryJob, agpUpdateJobStatus } from '../src/services/agpDeliveryService.js';
import {
  agpCreateReview,
  agpListProfileReviews,
  agpRatingSummary,
} from '../src/services/agpReviewService.js';
import { agpGetPublicProfileById } from '../src/services/agpProfileService.js';

const agpHasDatabase = Boolean(process.env.MONGODB_URI);
const AGP_TEST_BATCH = 'AGPTEST-T4-REV';

const AGP_DESTINATION = {
  label: 'Nashik APMC, Shop 14',
  district: 'Nashik',
  state: 'Maharashtra',
};

describe(
  'verified ratings on completed transactions (requires MONGODB_URI)',
  { skip: agpHasDatabase ? false : 'MONGODB_URI is not configured' },
  () => {
    let farmer;
    let buyer;
    let partner;
    let outsider;
    let listing;
    let order;
    let job;
    let pendingOrder;
    let baselineFarmerRating;

    async function agpDeliverOrder(targetOrder) {
      await agpConfirmOrder(farmer, String(targetOrder._id));
      const created = await AgpDeliveryJob.findOne({ orderId: targetOrder._id });
      await agpAcceptDeliveryJob(partner, String(created._id));
      await agpUpdateJobStatus(partner, String(created._id), 'pickedUp');
      await agpUpdateJobStatus(partner, String(created._id), 'delivered');
      await agpCompleteOrder(buyer, String(targetOrder._id));
      return created;
    }

    before(async () => {
      await agpConnectDb();
      farmer = await AgpUser.findOne({ email: 'ravi.patil@example.com' });
      buyer = await AgpUser.findOne({ email: 'meera.shah@example.com' });
      partner = await AgpUser.findOne({ email: 'suresh.yadav@example.com' });
      outsider = await AgpUser.findOne({ email: 'anita.deshmukh@example.com' });
      assert.ok(farmer && buyer && partner && outsider, 'seeded demo accounts are required');

      await AgpListing.deleteMany({ batchCode: AGP_TEST_BATCH });
      listing = await AgpListing.create({
        farmerId: farmer._id,
        cropName: 'Onion',
        category: 'vegetables',
        batchCode: AGP_TEST_BATCH,
        qualityGrade: 'A',
        availableKg: 1000,
        pricePerKgPaise: 2200,
        district: 'Nashik',
        state: 'Maharashtra',
        status: 'active',
      });

      order = await agpCreateOrder(buyer, {
        listingId: String(listing._id),
        quantityKg: 100,
        destination: AGP_DESTINATION,
      });
      job = await agpDeliverOrder(order);

      pendingOrder = await agpCreateOrder(buyer, {
        listingId: String(listing._id),
        quantityKg: 50,
        destination: AGP_DESTINATION,
      });

      baselineFarmerRating = await agpRatingSummary(farmer._id);
    });

    after(async () => {
      const orderIds = await AgpOrder.find({ listingId: listing._id }).select('_id');
      const ids = orderIds.map((row) => row._id);
      await AgpReview.deleteMany({ orderId: { $in: ids } });
      await AgpDeliveryJob.deleteMany({ orderId: { $in: ids } });
      await AgpOrder.deleteMany({ listingId: listing._id });
      await AgpListing.deleteMany({ batchCode: AGP_TEST_BATCH });
      await agpDisconnectDb();
    });

    test('refuses a review while the order is still pending', async () => {
      await assert.rejects(
        () =>
          agpCreateReview(buyer, {
            orderId: String(pendingOrder._id),
            recipientId: String(farmer._id),
            stars: 5,
          }),
        (error) => error.status === 409 && /completed/.test(error.message),
      );
    });

    test('accepts a buyer review of the farmer once the order is completed', async () => {
      const review = await agpCreateReview(buyer, {
        orderId: String(order._id),
        recipientId: String(farmer._id),
        stars: 4,
        comment: 'Accurate batch weight and clean grading.',
      });

      assert.equal(review.stars, 4);
      assert.equal(review.contextKey, String(order._id));
      assert.equal(review.reviewerRole, 'wholesaler');
      assert.equal(review.reviewerId.displayName, 'Meera Shah');
    });

    test('refuses a second review from the same reviewer for the same context', async () => {
      await assert.rejects(
        () =>
          agpCreateReview(buyer, {
            orderId: String(order._id),
            recipientId: String(farmer._id),
            stars: 1,
          }),
        (error) => error.status === 409 && /already reviewed/.test(error.message),
      );
    });

    test('accepts the farmer rating the buyer and both sides rating the partner', async () => {
      await agpCreateReview(farmer, {
        orderId: String(order._id),
        recipientId: String(buyer._id),
        stars: 5,
      });
      await agpCreateReview(buyer, {
        orderId: String(order._id),
        recipientId: String(partner._id),
        contextKey: String(job._id),
        stars: 4,
      });
      await agpCreateReview(partner, {
        orderId: String(order._id),
        recipientId: String(buyer._id),
        contextKey: String(job._id),
        stars: 5,
      });

      const partnerReviews = await AgpReview.find({ recipientId: partner._id });
      assert.equal(partnerReviews.length, 1, 'the partner receives exactly one review here');
    });

    test('refuses a review from an account outside the transaction', async () => {
      await assert.rejects(
        () =>
          agpCreateReview(outsider, {
            orderId: String(order._id),
            recipientId: String(farmer._id),
            stars: 5,
          }),
        (error) => error.status === 403,
      );
    });

    test('aggregates the recipient average on read', async () => {
      const summary = await agpRatingSummary(farmer._id);
      const expectedCount = baselineFarmerRating.ratingCount + 1;
      const expectedTotal =
        (baselineFarmerRating.ratingAverage || 0) * baselineFarmerRating.ratingCount + 4;

      assert.equal(summary.ratingCount, expectedCount);
      assert.equal(
        summary.ratingAverage,
        Math.round((expectedTotal / expectedCount) * 100) / 100,
      );

      const profile = await agpGetPublicProfileById(String(farmer._id));
      assert.equal(profile.ratingCount, expectedCount);
      assert.equal(profile.ratingAverage, summary.ratingAverage);
      assert.ok(profile.completedCount >= 1, 'a completed order counts as a verified deal');
    });

    test('lists the reviews a profile received with the summary in meta', async () => {
      const { items, meta } = await agpListProfileReviews(String(farmer._id), { limit: 5 });
      assert.ok(items.length >= 1);
      assert.equal(items[0].recipientId.toString(), String(farmer._id));
      assert.equal(typeof meta.ratingAverage, 'number');
      assert.equal(meta.ratingCount, meta.total);
    });

    test('returns 404 for unknown or malformed profile ids', async () => {
      await assert.rejects(() => agpListProfileReviews('not-an-id', {}), (error) => error.status === 404);
      await assert.rejects(
        () => agpListProfileReviews('64b7f0c2f1a2b3c4d5e6f7ff', {}),
        (error) => error.status === 404,
      );
    });
  },
);
