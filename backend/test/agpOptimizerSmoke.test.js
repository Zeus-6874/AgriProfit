/**
 * AgriProfit optimizer database smoke test.
 * Purpose: prove the optimizer prices against real listings and hubs, that a
 * hub route is visible but never recommended, and that order confirmation books
 * the recommended option's fee onto the delivery leg and the order quote.
 * Skips when MONGODB_URI is absent.
 * Inputs: backend/.env plus the seeded farmer and wholesaler.
 * Side effects: creates and deletes an AGPTEST listing, order, job and hub.
 */
import 'dotenv/config';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { agpConnectDb, agpDisconnectDb } from '../src/config/agpDb.js';
import { AgpUser } from '../src/models/AgpUser.js';
import { AgpListing } from '../src/models/AgpListing.js';
import { AgpOrder } from '../src/models/AgpOrder.js';
import { AgpHub } from '../src/models/AgpHub.js';
import { AgpDeliveryJob } from '../src/models/AgpDeliveryJob.js';
import {
  agpRunRouteOptimizer,
  agpRunProfitOptimizer,
  AGP_OPTIMIZER_TARIFF,
} from '../src/services/agpOptimizerService.js';
import { agpCreateOrder, agpConfirmOrder } from '../src/services/agpOrderService.js';

const agpHasDatabase = Boolean(process.env.MONGODB_URI);
const AGP_TEST_BATCH = 'AGPTEST-T4-OPT';
const AGP_TEST_HUB = 'AGPTEST Optimizer Hub';

const AGP_DESTINATION = {
  label: 'Pune market',
  district: 'Pune',
  state: 'Maharashtra',
};

describe(
  'optimizer (requires MONGODB_URI)',
  { skip: agpHasDatabase ? false : 'MONGODB_URI is not configured' },
  () => {
    let farmer;
    let buyer;
    let listing;
    let order;

    async function agpCleanup() {
      const listings = await AgpListing.find({ batchCode: AGP_TEST_BATCH }).select('_id');
      const orderIds = await AgpOrder.find({
        listingId: { $in: listings.map((row) => row._id) },
      }).select('_id');
      await AgpDeliveryJob.deleteMany({ orderId: { $in: orderIds.map((row) => row._id) } });
      await AgpOrder.deleteMany({ listingId: { $in: listings.map((row) => row._id) } });
      await AgpListing.deleteMany({ batchCode: AGP_TEST_BATCH });
      await AgpHub.deleteMany({ name: AGP_TEST_HUB });
    }

    before(async () => {
      await agpConnectDb();
      farmer = await AgpUser.findOne({ email: 'ravi.patil@example.com' });
      buyer = await AgpUser.findOne({ email: 'meera.shah@example.com' });
      assert.ok(farmer && buyer, 'seeded demo accounts are required');

      await agpCleanup();
      listing = await AgpListing.create({
        farmerId: farmer._id,
        cropName: 'Onion',
        category: 'vegetables',
        batchCode: AGP_TEST_BATCH,
        qualityGrade: 'A',
        availableKg: 1000,
        pricePerKgPaise: 2800,
        district: 'Nashik',
        state: 'Maharashtra',
        status: 'active',
      });
      await AgpHub.create({
        name: AGP_TEST_HUB,
        district: 'Pune',
        state: 'Maharashtra',
        capacityKg: 40_000,
        handlingFeePaise: 80,
        isActive: true,
      });
    });

    after(async () => {
      await agpCleanup();
      await agpDisconnectDb();
    });

    test('compares the direct route with the available hub', async () => {
      const result = await agpRunRouteOptimizer({
        listingId: String(listing._id),
        quantityKg: 1000,
        destination: AGP_DESTINATION,
      });

      assert.equal(result.recommendedOptionId, 'direct');
      assert.equal(result.isSimulated, true);
      assert.ok(result.options.length >= 2, 'direct plus at least the test hub');

      const direct = result.options.find((row) => row.id === 'direct');
      assert.equal(
        direct.transportPaise,
        AGP_OPTIMIZER_TARIFF.directBasePaise +
          AGP_OPTIMIZER_TARIFF.directPerKgPaise * 1000,
      );
      assert.equal(direct.grossPaise, 2_800_000);

      const hubOption = result.options.find(
        (row) => row.routeType === 'hub' && row.hubName === AGP_TEST_HUB,
      );
      assert.ok(hubOption, 'the test hub must be priced');
      assert.equal(hubOption.feasible, false);
      assert.match(hubOption.reason, /not available yet/);
    });

    test('profit comparison assumes the listing district as destination', async () => {
      const result = await agpRunProfitOptimizer({
        listingId: String(listing._id),
        quantityKg: 500,
      });
      assert.equal(result.destinationAssumed, true);
      assert.equal(result.destination.district, 'Nashik');
      assert.equal(result.recommendedOptionId, 'direct');
    });

    test('returns 404 for an unknown listing', async () => {
      await assert.rejects(
        () =>
          agpRunRouteOptimizer({
            listingId: '64b7f0c2f1a2b3c4d5e6f799',
            quantityKg: 10,
            destination: AGP_DESTINATION,
          }),
        (error) => error.status === 404,
      );
    });

    test('confirmation books the recommended option fee onto the leg and the order', async () => {
      const placed = await agpCreateOrder(buyer, {
        listingId: String(listing._id),
        quantityKg: 400,
        destination: AGP_DESTINATION,
      });

      const expected = AGP_OPTIMIZER_TARIFF.directBasePaise + AGP_OPTIMIZER_TARIFF.directPerKgPaise * 400;
      order = await agpConfirmOrder(farmer, String(placed._id));

      assert.equal(order.status, 'confirmed');
      assert.equal(order.routeType, 'direct');
      assert.equal(order.routeQuote.transportPaise, expected);
      assert.equal(order.routeQuote.totalCostPaise, expected);
      assert.equal(order.routeQuote.isSimulated, true);

      const job = await AgpDeliveryJob.findOne({ orderId: order._id });
      assert.equal(job.feePaise, expected, 'leg fee comes from the optimizer option');
      assert.equal(job.quantityKg, 400);
    });
  },
);
