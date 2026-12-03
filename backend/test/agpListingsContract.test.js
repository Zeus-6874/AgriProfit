/**
 * AgriProfit listing and mandi contract tests (no database required).
 * Purpose: verify the listing validators, paging clamp, ownership guard and the
 * listing/mandi response projections against API_CONTRACT and DATABASE_SCHEMA.
 * Inputs: none.
 * Side effects: none.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  agpListingCreateSchema,
  agpListingPatchSchema,
  agpListingQuerySchema,
} from '../src/validators/agpListingValidators.js';
import { agpMandiQuerySchema } from '../src/validators/agpMandiValidators.js';
import {
  agpAssertListingOwner,
  AGP_LISTING_RESERVING_ORDER_STATUSES,
} from '../src/services/agpListingService.js';
import { agpDbSnapshot, agpDbHasCachedAttempt } from '../src/config/agpDb.js';
import { agpPagination, AGP_PAGE_LIMIT_MAX } from '../src/utils/agpPagination.js';
import { agpToListing, agpToMandiPrice } from '../src/utils/agpProjections.js';
import { agpSendList } from '../src/utils/agpResponse.js';
import { AgpAppError, AGP_ERROR_CODES } from '../src/utils/agpErrors.js';

process.env.NODE_ENV = 'test';
process.env.AGP_JWT_SECRET = 'agp-test-secret-0123456789abcdefghijklmnopqrstuvwxyz';

const AGP_VALID_LISTING_BODY = {
  cropName: 'Onion',
  category: 'vegetables',
  batchCode: 'NAS-ON-01',
  qualityGrade: 'A',
  availableKg: 1000,
  pricePerKgPaise: 2200,
  district: 'Nashik',
  state: 'Maharashtra',
};

const AGP_FARMER_ID = '64b7f0c2f1a2b3c4d5e6f701';
const AGP_OTHER_FARMER_ID = '64b7f0c2f1a2b3c4d5e6f703';

function agpFakeResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('listing creation validation', () => {
  test('accepts a valid 1000 kg listing', () => {
    const result = agpListingCreateSchema.safeParse(AGP_VALID_LISTING_BODY);
    assert.equal(result.success, true);
    assert.equal(result.data.availableKg, 1000);
    assert.equal(result.data.pricePerKgPaise, 2200);
  });

  test('normalises the batch code to upper case', () => {
    const result = agpListingCreateSchema.safeParse({
      ...AGP_VALID_LISTING_BODY,
      batchCode: 'nas-on-02',
    });
    assert.equal(result.success, true);
    assert.equal(result.data.batchCode, 'NAS-ON-02');
  });

  test('rejects fractional kilograms', () => {
    const result = agpListingCreateSchema.safeParse({
      ...AGP_VALID_LISTING_BODY,
      availableKg: 12.5,
    });
    assert.equal(result.success, false);
    assert.ok(result.error.issues.some((issue) => issue.path[0] === 'availableKg'));
  });

  test('rejects zero or negative quantities and prices', () => {
    assert.equal(
      agpListingCreateSchema.safeParse({ ...AGP_VALID_LISTING_BODY, availableKg: 0 }).success,
      false,
    );
    assert.equal(
      agpListingCreateSchema.safeParse({ ...AGP_VALID_LISTING_BODY, pricePerKgPaise: -1 }).success,
      false,
    );
  });

  test('rejects an unknown category and grade', () => {
    assert.equal(
      agpListingCreateSchema.safeParse({ ...AGP_VALID_LISTING_BODY, category: 'livestock' })
        .success,
      false,
    );
    assert.equal(
      agpListingCreateSchema.safeParse({ ...AGP_VALID_LISTING_BODY, qualityGrade: 'D' }).success,
      false,
    );
  });

  test('rejects a batch code with punctuation', () => {
    assert.equal(
      agpListingCreateSchema.safeParse({ ...AGP_VALID_LISTING_BODY, batchCode: 'NAS ON 1!' })
        .success,
      false,
    );
  });

  test('rejects client-supplied ownership and status', () => {
    assert.equal(
      agpListingCreateSchema.safeParse({
        ...AGP_VALID_LISTING_BODY,
        farmerId: AGP_OTHER_FARMER_ID,
        status: 'closed',
      }).success,
      false,
    );
  });
});

describe('listing patch validation', () => {
  test('accepts a price change and a close', () => {
    assert.equal(agpListingPatchSchema.safeParse({ pricePerKgPaise: 2350 }).success, true);
    assert.equal(agpListingPatchSchema.safeParse({ status: 'closed' }).success, true);
  });

  test('rejects an empty patch', () => {
    assert.equal(agpListingPatchSchema.safeParse({}).success, false);
  });

  test('rejects an attempt to move ownership or rewrite the batch code', () => {
    assert.equal(
      agpListingPatchSchema.safeParse({ farmerId: AGP_OTHER_FARMER_ID }).success,
      false,
    );
    assert.equal(agpListingPatchSchema.safeParse({ batchCode: 'NEW-01' }).success, false);
  });
});

describe('listing query validation', () => {
  test('coerces paging and keeps the filters', () => {
    const result = agpListingQuerySchema.safeParse({
      page: '2',
      limit: '10',
      cropName: 'Onion',
      category: 'vegetables',
      district: 'Nashik',
    });
    assert.equal(result.success, true);
    assert.equal(result.data.page, 2);
    assert.equal(result.data.limit, 10);
    assert.equal(result.data.category, 'vegetables');
  });

  test('strips unknown query keys instead of failing', () => {
    const result = agpListingQuerySchema.safeParse({ cropName: 'Onion', _cacheBust: '123' });
    assert.equal(result.success, true);
    assert.equal('_cacheBust' in result.data, false);
  });

  test('accepts mine=true for the farmer dashboard', () => {
    const result = agpListingQuerySchema.safeParse({ mine: 'true' });
    assert.equal(result.success, true);
    assert.equal(result.data.mine, true);
  });

  test('rejects a limit above the contract maximum', () => {
    assert.equal(agpListingQuerySchema.safeParse({ limit: '500' }).success, false);
  });
});

describe('mandi query validation', () => {
  test('accepts crop and state filters', () => {
    const result = agpMandiQuerySchema.safeParse({ cropName: 'Onion', state: 'Maharashtra' });
    assert.equal(result.success, true);
  });

  test('rejects a one-character crop name', () => {
    assert.equal(agpMandiQuerySchema.safeParse({ cropName: 'O' }).success, false);
  });
});

describe('pagination clamp', () => {
  test('defaults to page 1 and 20 rows', () => {
    assert.deepEqual(agpPagination({}), { page: 1, limit: 20, skip: 0 });
  });

  test('clamps an oversized limit to the maximum', () => {
    assert.equal(agpPagination({ limit: 500 }).limit, AGP_PAGE_LIMIT_MAX);
  });

  test('never goes below page 1', () => {
    assert.deepEqual(agpPagination({ page: 0, limit: 10 }), { page: 1, limit: 10, skip: 0 });
  });
});

describe('listing ownership', () => {
  const listing = { _id: 'listing-1', farmerId: AGP_FARMER_ID };

  test('allows the owner', () => {
    assert.equal(agpAssertListingOwner(listing, { id: AGP_FARMER_ID }).farmerId, AGP_FARMER_ID);
  });

  test('rejects another farmer with 403', () => {
    assert.throws(
      () => agpAssertListingOwner(listing, { id: AGP_OTHER_FARMER_ID }),
      (error) =>
        error instanceof AgpAppError &&
        error.status === 403 &&
        error.code === AGP_ERROR_CODES.FORBIDDEN,
    );
  });

  test('reports a missing listing as 404', () => {
    assert.throws(
      () => agpAssertListingOwner(null, { id: AGP_FARMER_ID }),
      (error) => error.status === 404 && error.code === AGP_ERROR_CODES.NOT_FOUND,
    );
  });
});

describe('reserved inventory protection', () => {
  test('treats every non-terminal order status as reserving stock', () => {
    assert.deepEqual(AGP_LISTING_RESERVING_ORDER_STATUSES, [
      'pending',
      'confirmed',
      'inTransit',
      'delivered',
    ]);
    for (const released of ['completed', 'rejected', 'cancelled']) {
      assert.equal(
        AGP_LISTING_RESERVING_ORDER_STATUSES.includes(released),
        false,
        `${released} must not hold stock`,
      );
    }
  });
});

describe('database connection state', () => {
  test('reports down without a cached attempt before connecting', () => {
    assert.equal(agpDbHasCachedAttempt(), false);
    assert.equal(agpDbSnapshot(), 'down');
  });
});

describe('listing projection', () => {
  test('renders a populated listing with the farmer summary', () => {
    const listing = agpToListing({
      id: 'listing-1',
      farmerId: {
        id: AGP_FARMER_ID,
        role: 'farmer',
        displayName: 'Ravi Patil',
        district: 'Nashik',
        state: 'Maharashtra',
      },
      cropName: 'Onion',
      category: 'vegetables',
      batchCode: 'NAS-ON-01',
      qualityGrade: 'A',
      availableKg: 1000,
      pricePerKgPaise: 2200,
      district: 'Nashik',
      state: 'Maharashtra',
      status: 'active',
      createdAt: new Date('2026-12-03T00:00:00.000Z'),
      updatedAt: new Date('2026-12-03T00:00:00.000Z'),
    });

    assert.equal(listing.farmerId, AGP_FARMER_ID);
    assert.equal(listing.farmer.displayName, 'Ravi Patil');
    assert.equal(listing.imageUrl, null);
    assert.equal('passwordHash' in listing.farmer, false);
  });

  test('keeps only the id when the farmer is not populated', () => {
    const listing = agpToListing({ id: 'listing-2', farmerId: AGP_FARMER_ID, availableKg: 10 });
    assert.equal(listing.farmer, null);
    assert.equal(listing.farmerId, AGP_FARMER_ID);
  });
});

describe('mandi projection and list envelope', () => {
  test('keeps the source and simulation flag', () => {
    const row = agpToMandiPrice({
      id: 'mandi-1',
      cropName: 'Onion',
      marketName: 'Pimpalgaon Baswant APMC',
      district: 'Nashik',
      state: 'Maharashtra',
      pricePerKgPaise: 1850,
      observedAt: new Date('2026-12-03T06:00:00.000Z'),
      source: 'AgriProfit simulated demo dataset (not live mandi data)',
      isSimulated: true,
    });

    assert.equal(row.pricePerKgPaise, 1850);
    assert.equal(row.isSimulated, true);
    assert.match(row.source, /simulated/i);
  });

  test('renders the list envelope with meta', () => {
    const res = agpFakeResponse();
    agpSendList(res, [{ id: 'a' }], { page: 1, limit: 20, total: 1, isSimulated: true });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.meta, { page: 1, limit: 20, total: 1, isSimulated: true });
    assert.equal(res.body.data.length, 1);
  });
});
