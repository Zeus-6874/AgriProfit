/**
 * AgriProfit listing database smoke test.
 * Purpose: prove the listing service writes, filters and enforces ownership
 * against the configured database, then removes what it created. Skips when
 * MONGODB_URI is absent so a missing database can never look like a pass.
 * Inputs: backend/.env plus the seeded demo farmer.
 * Side effects: creates and deletes listings with an AGPTEST batch code.
 */
import 'dotenv/config';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { agpConnectDb, agpDisconnectDb } from '../src/config/agpDb.js';
import { AgpUser } from '../src/models/AgpUser.js';
import { AgpListing } from '../src/models/AgpListing.js';
import {
  agpCreateListing,
  agpListListings,
  agpGetListingById,
  agpUpdateListing,
} from '../src/services/agpListingService.js';

const agpHasDatabase = Boolean(process.env.MONGODB_URI);
const AGP_TEST_BATCH = 'AGPTEST-T4-001';

describe(
  'listing lifecycle (requires MONGODB_URI)',
  { skip: agpHasDatabase ? false : 'MONGODB_URI is not configured' },
  () => {
    let farmer;
    let otherFarmer;
    let listing;

    before(async () => {
      await agpConnectDb();
      farmer = await AgpUser.findOne({ email: 'ravi.patil@example.com' });
      otherFarmer = await AgpUser.findOne({ email: 'meera.shah@example.com' });
      assert.ok(farmer, 'seeded farmer account is required');
      await AgpListing.deleteMany({ batchCode: AGP_TEST_BATCH });
    });

    after(async () => {
      await AgpListing.deleteMany({ batchCode: AGP_TEST_BATCH });
      await agpDisconnectDb();
    });

    test('creates a 1000 kg listing for the seeded farmer', async () => {
      listing = await agpCreateListing(farmer, {
        cropName: 'Onion',
        category: 'vegetables',
        batchCode: AGP_TEST_BATCH.toLowerCase(),
        qualityGrade: 'A',
        availableKg: 1000,
        pricePerKgPaise: 2200,
        district: 'Nashik',
        state: 'Maharashtra',
      });

      assert.equal(String(listing.farmerId._id), String(farmer._id));
      assert.equal(listing.farmerId.displayName, 'Ravi Patil');
      assert.equal(listing.availableKg, 1000);
      assert.equal(listing.pricePerKgPaise, 2200);
      assert.equal(listing.batchCode, AGP_TEST_BATCH);
      assert.equal(listing.status, 'active');
    });

    test('rejects a duplicate batch code for the same farmer', async () => {
      await assert.rejects(
        () =>
          agpCreateListing(farmer, {
            cropName: 'Onion',
            category: 'vegetables',
            batchCode: AGP_TEST_BATCH,
            qualityGrade: 'A',
            availableKg: 50,
            pricePerKgPaise: 2100,
            district: 'Nashik',
            state: 'Maharashtra',
          }),
        (error) => error.status === 409,
      );
    });

    test('lists active listings filtered by crop and district', async () => {
      const { items, meta } = await agpListListings(farmer, {
        cropName: 'onion',
        district: 'Nashik',
        status: 'active',
      });
      assert.ok(meta.total >= 1);
      assert.ok(items.some((item) => String(item._id) === String(listing._id)));
    });

    test('reads the listing by id with the farmer summary', async () => {
      const found = await agpGetListingById(String(listing._id));
      assert.equal(found.cropName, 'Onion');
      assert.ok(found.farmerId.displayName);
    });

    test('rejects a patch from a different farmer with 403', async () => {
      await assert.rejects(
        () => agpUpdateListing(otherFarmer, String(listing._id), { pricePerKgPaise: 1 }),
        (error) => error.status === 403,
      );
    });

    test('applies the owner patch and closes the listing', async () => {
      const updated = await agpUpdateListing(farmer, String(listing._id), {
        pricePerKgPaise: 2350,
        status: 'closed',
      });
      assert.equal(updated.pricePerKgPaise, 2350);
      assert.equal(updated.status, 'closed');

      const reloaded = await AgpListing.findById(listing._id);
      assert.equal(reloaded.pricePerKgPaise, 2350);
      assert.equal(reloaded.status, 'closed');
    });

    test('returns 404 for an unknown listing id', async () => {
      await assert.rejects(
        () => agpGetListingById('64b7f0c2f1a2b3c4d5e6f799'),
        (error) => error.status === 404,
      );
    });
  },
);
