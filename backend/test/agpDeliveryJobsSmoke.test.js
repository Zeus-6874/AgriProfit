/**
 * AgriProfit delivery job database smoke test.
 * Purpose: prove confirmation creates the direct leg, acceptance is atomic, and
 * pickedUp/delivered drive the order through inTransit and delivered so the
 * buyer can complete it. Skips when MONGODB_URI is absent.
 * Inputs: backend/.env plus the seeded farmer, wholesaler, partner and manager.
 * Side effects: creates and deletes an AGPTEST listing, its orders and jobs.
 */
import 'dotenv/config';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { agpConnectDb, agpDisconnectDb } from '../src/config/agpDb.js';
import { AgpUser } from '../src/models/AgpUser.js';
import { AgpListing } from '../src/models/AgpListing.js';
import { AgpOrder } from '../src/models/AgpOrder.js';
import { AgpDeliveryJob } from '../src/models/AgpDeliveryJob.js';
import { agpCreateOrder, agpConfirmOrder, agpCompleteOrder } from '../src/services/agpOrderService.js';
import {
  agpListDeliveryJobs,
  agpAcceptDeliveryJob,
  agpUpdateJobStatus,
  agpDeliveryFeePaise,
} from '../src/services/agpDeliveryService.js';

const agpHasDatabase = Boolean(process.env.MONGODB_URI);
const AGP_TEST_BATCH = 'AGPTEST-T4-JOB';

const AGP_DESTINATION = {
  label: 'Nashik APMC, Shop 7',
  district: 'Pune',
  state: 'Maharashtra',
};

describe(
  'delivery job lifecycle (requires MONGODB_URI)',
  { skip: agpHasDatabase ? false : 'MONGODB_URI is not configured' },
  () => {
    let farmer;
    let buyer;
    let partner;
    let manager;
    let listing;
    let order;
    let job;

    async function agpCreateConfirmedOrder(quantityKg) {
      const placed = await agpCreateOrder(buyer, {
        listingId: String(listing._id),
        quantityKg,
        destination: AGP_DESTINATION,
      });
      return agpConfirmOrder(farmer, String(placed._id));
    }

    async function agpCleanup() {
      const listings = await AgpListing.find({ batchCode: AGP_TEST_BATCH }).select('_id');
      const orderIds = await AgpOrder.find({ listingId: { $in: listings.map((l) => l._id) } }).select(
        '_id',
      );
      await AgpDeliveryJob.deleteMany({ orderId: { $in: orderIds.map((o) => o._id) } });
      await AgpOrder.deleteMany({ listingId: { $in: listings.map((l) => l._id) } });
      await AgpListing.deleteMany({ batchCode: AGP_TEST_BATCH });
    }

    before(async () => {
      await agpConnectDb();
      farmer = await AgpUser.findOne({ email: 'ravi.patil@example.com' });
      buyer = await AgpUser.findOne({ email: 'meera.shah@example.com' });
      partner = await AgpUser.findOne({ email: 'suresh.yadav@example.com' });
      manager = await AgpUser.findOne({ email: 'anita.deshmukh@example.com' });
      assert.ok(farmer && buyer && partner && manager, 'seeded demo accounts are required');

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
    });

    after(async () => {
      await agpCleanup();
      await agpDisconnectDb();
    });

    test('confirmation creates one available direct leg and a simulated quote', async () => {
      order = await agpCreateConfirmedOrder(600);
      assert.equal(order.status, 'confirmed');
      assert.equal(order.routeType, 'direct');
      assert.equal(order.routeQuote.isSimulated, true);
      assert.equal(order.routeQuote.totalCostPaise, agpDeliveryFeePaise(600));

      job = await AgpDeliveryJob.findOne({ orderId: order._id });
      assert.ok(job, 'a delivery job must exist for a confirmed order');
      assert.equal(job.legType, 'direct');
      assert.equal(job.status, 'available');
      assert.equal(job.partnerId, null);
      assert.equal(job.quantityKg, 600);
      assert.equal(job.feePaise, agpDeliveryFeePaise(600));
      assert.equal(job.pickup.district, 'Nashik');
      assert.equal(job.destination.label, AGP_DESTINATION.label);
    });

    test('rejects a second confirmation, so only one leg exists', async () => {
      await assert.rejects(() => agpConfirmOrder(farmer, String(order._id)), (e) => e.status === 409);
      assert.equal(await AgpDeliveryJob.countDocuments({ orderId: order._id }), 1);
    });

    test('lists open legs for a partner and refuses other roles', async () => {
      const open = await agpListDeliveryJobs(partner, {});
      assert.ok(open.items.some((item) => String(item._id) === String(job._id)));

      await assert.rejects(() => agpListDeliveryJobs(farmer, {}), (e) => e.status === 403);
      await assert.rejects(() => agpListDeliveryJobs(manager, {}), (e) => e.status === 403);
    });

    test('hides a leg heavier than the partner declared capacity', async () => {
      const smallVehicle = {
        id: partner.id,
        role: 'deliveryPartner',
        profile: { capacityKg: 100 },
      };
      const open = await agpListDeliveryJobs(smallVehicle, {});
      assert.equal(
        open.items.some((item) => String(item._id) === String(job._id)),
        false,
      );
    });

    test('accepts the leg atomically and refuses a second partner', async () => {
      const accepted = await agpAcceptDeliveryJob(partner, String(job._id));
      assert.equal(accepted.status, 'accepted');
      assert.equal(String(accepted.partnerId._id), String(partner._id));

      await assert.rejects(
        () => agpAcceptDeliveryJob(manager, String(job._id)),
        (error) => error.status === 409 && /already been accepted/.test(error.message),
      );

      const openNow = await agpListDeliveryJobs(partner, {});
      assert.equal(
        openNow.items.some((item) => String(item._id) === String(job._id)),
        false,
      );

      const mine = await agpListDeliveryJobs(partner, { mine: true });
      assert.ok(mine.items.some((item) => String(item._id) === String(job._id)));
    });

    test('refuses a status update from another account', async () => {
      await assert.rejects(
        () => agpUpdateJobStatus(manager, String(job._id), 'pickedUp'),
        (error) => error.status === 403,
      );
    });

    test('pickedUp moves the order to inTransit', async () => {
      const pickedUp = await agpUpdateJobStatus(partner, String(job._id), 'pickedUp');
      assert.equal(pickedUp.status, 'pickedUp');

      const reloaded = await AgpOrder.findById(order._id);
      assert.equal(reloaded.status, 'inTransit');

      await assert.rejects(
        () => agpUpdateJobStatus(partner, String(job._id), 'pickedUp'),
        (error) => error.status === 409,
      );
    });

    test('delivered moves the order to delivered and unlocks completion', async () => {
      const delivered = await agpUpdateJobStatus(partner, String(job._id), 'delivered');
      assert.equal(delivered.status, 'delivered');

      const reloaded = await AgpOrder.findById(order._id);
      assert.equal(reloaded.status, 'delivered');

      await assert.rejects(
        () => agpUpdateJobStatus(partner, String(job._id), 'delivered'),
        (error) => error.status === 409,
        'a repeat delivery must not apply twice',
      );

      const completed = await agpCompleteOrder(buyer, String(order._id));
      assert.equal(completed.status, 'completed');
      assert.equal(completed.settlementStatus, 'simulated');
    });

    test('refuses a leg above the declared capacity with 400', async () => {
      // 400 kg still unreserved after the first leg, so stay under it.
      const second = await agpCreateConfirmedOrder(300);
      const secondJob = await AgpDeliveryJob.findOne({ orderId: second._id });

      await AgpUser.updateOne({ _id: partner._id }, { $set: { 'profile.capacityKg': 100 } });
      try {
        const smallPartner = await AgpUser.findById(partner._id);
        await assert.rejects(
          () => agpAcceptDeliveryJob(smallPartner, String(secondJob._id)),
          (error) => error.status === 400 && /capacity/.test(error.message),
        );
        assert.equal((await AgpDeliveryJob.findById(secondJob._id)).status, 'available');
      } finally {
        await AgpUser.updateOne({ _id: partner._id }, { $set: { 'profile.capacityKg': 1500 } });
      }

      const restored = await AgpUser.findById(partner._id);
      const accepted = await agpAcceptDeliveryJob(restored, String(secondJob._id));
      assert.equal(accepted.status, 'accepted');
    });

    test('returns 404 for an unknown job id', async () => {
      await assert.rejects(
        () => agpAcceptDeliveryJob(partner, '64b7f0c2f1a2b3c4d5e6f799'),
        (error) => error.status === 404,
      );
      await assert.rejects(
        () => agpUpdateJobStatus(partner, '64b7f0c2f1a2b3c4d5e6f799', 'pickedUp'),
        (error) => error.status === 404,
      );
    });
  },
);
