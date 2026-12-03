/**
 * AgriProfit order database smoke test.
 * Purpose: prove the atomic reservation stops two concurrent buyers from
 * overselling one listing, and that confirm/reject/cancel/complete follow
 * ORDER_FLOW against the configured database. Skips when MONGODB_URI is absent
 * so a missing database can never look like a pass.
 * Inputs: backend/.env plus the seeded demo farmer and wholesaler.
 * Side effects: creates and deletes an AGPTEST listing and its orders.
 */
import 'dotenv/config';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { agpConnectDb, agpDisconnectDb } from '../src/config/agpDb.js';
import { AgpUser } from '../src/models/AgpUser.js';
import { AgpListing } from '../src/models/AgpListing.js';
import { AgpOrder } from '../src/models/AgpOrder.js';
import { AgpDeliveryJob } from '../src/models/AgpDeliveryJob.js';
import { agpUpdateListing } from '../src/services/agpListingService.js';
import {
  agpCreateOrder,
  agpListOrders,
  agpGetOrderById,
  agpConfirmOrder,
  agpRejectOrder,
  agpCancelOrder,
  agpCompleteOrder,
} from '../src/services/agpOrderService.js';

const agpHasDatabase = Boolean(process.env.MONGODB_URI);
const AGP_TEST_BATCH = 'AGPTEST-T4-ORD';

const AGP_DESTINATION = {
  label: 'Nashik APMC, Shop 14',
  district: 'Nashik',
  state: 'Maharashtra',
};

describe(
  'order lifecycle and reservation (requires MONGODB_URI)',
  { skip: agpHasDatabase ? false : 'MONGODB_URI is not configured' },
  () => {
    let farmer;
    let buyer;
    let outsider;
    let listing;
    let order;

    before(async () => {
      await agpConnectDb();
      farmer = await AgpUser.findOne({ email: 'ravi.patil@example.com' });
      buyer = await AgpUser.findOne({ email: 'meera.shah@example.com' });
      outsider = await AgpUser.findOne({ email: 'suresh.yadav@example.com' });
      assert.ok(farmer && buyer && outsider, 'seeded demo accounts are required');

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
    });

    after(async () => {
      const orderIds = await AgpOrder.find({ listingId: listing._id }).select('_id');
      await AgpDeliveryJob.deleteMany({ orderId: { $in: orderIds.map((row) => row._id) } });
      await AgpOrder.deleteMany({ listingId: listing._id });
      await AgpListing.deleteMany({ batchCode: AGP_TEST_BATCH });
      await agpDisconnectDb();
    });

    test('three concurrent 600 kg orders cannot oversell a 1000 kg listing', async () => {
      const attempts = await Promise.allSettled([
        agpCreateOrder(buyer, { listingId: String(listing._id), quantityKg: 600, destination: AGP_DESTINATION }),
        agpCreateOrder(buyer, { listingId: String(listing._id), quantityKg: 600, destination: AGP_DESTINATION }),
        agpCreateOrder(buyer, { listingId: String(listing._id), quantityKg: 600, destination: AGP_DESTINATION }),
      ]);

      const fulfilled = attempts.filter((attempt) => attempt.status === 'fulfilled');
      const rejected = attempts.filter((attempt) => attempt.status === 'rejected');

      assert.equal(fulfilled.length, 1, 'exactly one reservation may win');
      assert.equal(rejected.length, 2, 'the other two must be refused');
      for (const attempt of rejected) {
        assert.equal(attempt.reason.status, 409);
      }

      order = fulfilled[0].value;
      assert.equal(order.quantityKg, 600);
      assert.equal(order.totalPaise, 1_320_000);
      assert.equal(order.status, 'pending');
      assert.equal(order.settlementStatus, 'pending');
      assert.equal(order.buyerRole, 'wholesaler');

      const reloaded = await AgpListing.findById(listing._id);
      assert.equal(reloaded.availableKg, 400, 'exactly one 600 kg reservation was applied');
      assert.equal(await AgpOrder.countDocuments({ listingId: listing._id }), 1);
    });

    test('refuses a farmer patch that would overwrite reserved stock', async () => {
      await assert.rejects(
        () => agpUpdateListing(farmer, String(listing._id), { availableKg: 1000 }),
        (error) => error.status === 409 && /reserved stock/.test(error.message),
      );
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 400);

      // Price changes stay allowed while stock is reserved.
      const repriced = await agpUpdateListing(farmer, String(listing._id), {
        pricePerKgPaise: 2900,
      });
      assert.equal(repriced.pricePerKgPaise, 2900);
      await AgpListing.updateOne({ _id: listing._id }, { $set: { pricePerKgPaise: 2200 } });
    });

    test('refuses an order larger than the remaining stock', async () => {
      await assert.rejects(
        () =>
          agpCreateOrder(buyer, {
            listingId: String(listing._id),
            quantityKg: 500,
            destination: AGP_DESTINATION,
          }),
        (error) => error.status === 409 && /400 kg/.test(error.message),
      );
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 400);
    });

    test('refuses an order from the farmer who owns the listing', async () => {
      await assert.rejects(
        () =>
          agpCreateOrder(farmer, {
            listingId: String(listing._id),
            quantityKg: 10,
            destination: AGP_DESTINATION,
          }),
        (error) => error.status === 403,
      );
    });

    test('lists the order for both parties but not for an outsider', async () => {
      const farmerOrders = await agpListOrders(farmer, { status: 'pending' });
      assert.ok(farmerOrders.items.some((item) => String(item._id) === String(order._id)));

      const buyerOrders = await agpListOrders(buyer, {});
      assert.ok(buyerOrders.items.some((item) => String(item._id) === String(order._id)));

      await assert.rejects(() => agpListOrders(outsider, {}), (error) => error.status === 403);
    });

    test('refuses a read from an unrelated account with 403', async () => {
      await assert.rejects(
        () => agpGetOrderById(outsider, String(order._id)),
        (error) => error.status === 403,
      );
    });

    test('buyer cannot confirm and farmer cannot complete', async () => {
      await assert.rejects(
        () => agpConfirmOrder(buyer, String(order._id)),
        (error) => error.status === 403,
      );
      await assert.rejects(
        () => agpCompleteOrder(farmer, String(order._id)),
        (error) => error.status === 403,
      );
    });

    test('farmer reject returns the reserved kilograms exactly once', async () => {
      const rejected = await agpRejectOrder(farmer, String(order._id));
      assert.equal(rejected.status, 'rejected');
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 1000);

      // A second reject must not restore the stock again.
      await assert.rejects(
        () => agpRejectOrder(farmer, String(order._id)),
        (error) => error.status === 409,
      );
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 1000);
    });

    test('buyer cancel returns the reserved kilograms exactly once', async () => {
      const placed = await agpCreateOrder(buyer, {
        listingId: String(listing._id),
        quantityKg: 400,
        destination: AGP_DESTINATION,
      });
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 600);

      const cancelled = await agpCancelOrder(buyer, String(placed._id));
      assert.equal(cancelled.status, 'cancelled');
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 1000);

      await assert.rejects(
        () => agpCancelOrder(buyer, String(placed._id)),
        (error) => error.status === 409,
      );
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 1000);
    });

    test('confirms a pending order without restoring stock', async () => {
      const placed = await agpCreateOrder(buyer, {
        listingId: String(listing._id),
        quantityKg: 300,
        destination: AGP_DESTINATION,
      });
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 700);

      const confirmed = await agpConfirmOrder(farmer, String(placed._id));
      assert.equal(confirmed.status, 'confirmed');
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 700);

      await assert.rejects(
        () => agpConfirmOrder(farmer, String(placed._id)),
        (error) => error.status === 409,
      );

      // Completion is only allowed once the last delivery job marked the order
      // delivered; the delivery-job task owns that transition.
      await assert.rejects(
        () => agpCompleteOrder(buyer, String(placed._id)),
        (error) => error.status === 409,
      );

      await AgpOrder.updateOne({ _id: placed._id }, { $set: { status: 'delivered' } });
      const completed = await agpCompleteOrder(buyer, String(placed._id));
      assert.equal(completed.status, 'completed');
      assert.equal(completed.settlementStatus, 'simulated', 'settlement is simulated, never real');
      assert.equal((await AgpListing.findById(listing._id)).availableKg, 700);
    });

    test('closing the listing stops new orders', async () => {
      await AgpListing.updateOne({ _id: listing._id }, { $set: { status: 'closed' } });
      await assert.rejects(
        () =>
          agpCreateOrder(buyer, {
            listingId: String(listing._id),
            quantityKg: 10,
            destination: AGP_DESTINATION,
          }),
        (error) => error.status === 409 && /no longer accepting/.test(error.message),
      );
    });

    test('returns 404 for an unknown order id', async () => {
      await assert.rejects(
        () => agpGetOrderById(buyer, '64b7f0c2f1a2b3c4d5e6f799'),
        (error) => error.status === 404,
      );
    });
  },
);
