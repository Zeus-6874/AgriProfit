/**
 * AgriProfit order contract tests (no database required).
 * Purpose: verify the order validators, the ORDER_FLOW transition guard, the
 * server-side total and the order projection against API_CONTRACT and
 * DATABASE_SCHEMA.
 * Inputs: none.
 * Side effects: none.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  agpOrderCreateSchema,
  agpOrderQuerySchema,
  agpOrderTransitionSchema,
} from '../src/validators/agpOrderValidators.js';
import {
  agpAssertOrderAction,
  agpAssertOrderParticipant,
  agpOrderTotalPaise,
  AGP_ORDER_ACTION_RULES,
} from '../src/services/agpOrderService.js';
import { agpToOrder } from '../src/utils/agpProjections.js';
import { AgpAppError, AGP_ERROR_CODES } from '../src/utils/agpErrors.js';

process.env.NODE_ENV = 'test';
process.env.AGP_JWT_SECRET = 'agp-test-secret-0123456789abcdefghijklmnopqrstuvwxyz';

const AGP_LISTING_ID = '64b7f0c2f1a2b3c4d5e6f710';
const AGP_FARMER_ID = '64b7f0c2f1a2b3c4d5e6f701';
const AGP_BUYER_ID = '64b7f0c2f1a2b3c4d5e6f702';
const AGP_OTHER_ID = '64b7f0c2f1a2b3c4d5e6f703';

const AGP_VALID_ORDER = {
  listingId: AGP_LISTING_ID,
  quantityKg: 600,
  destination: {
    label: 'Nashik APMC, Shop 14',
    district: 'Nashik',
    state: 'Maharashtra',
  },
};

const AGP_PENDING_ORDER = {
  status: 'pending',
  farmerId: AGP_FARMER_ID,
  buyerId: AGP_BUYER_ID,
  quantityKg: 600,
};

const agpFarmer = { id: AGP_FARMER_ID };
const agpBuyer = { id: AGP_BUYER_ID };

describe('order creation validation', () => {
  test('accepts 600 kg with a destination', () => {
    const result = agpOrderCreateSchema.safeParse(AGP_VALID_ORDER);
    assert.equal(result.success, true);
    assert.equal(result.data.quantityKg, 600);
    assert.equal(result.data.destination.label, 'Nashik APMC, Shop 14');
  });

  test('rejects a fractional quantity', () => {
    const result = agpOrderCreateSchema.safeParse({
      ...AGP_VALID_ORDER,
      quantityKg: 12.5,
    });
    assert.equal(result.success, false);
    assert.ok(result.error.issues.some((issue) => issue.path[0] === 'quantityKg'));
  });

  test('rejects zero kilograms', () => {
    assert.equal(
      agpOrderCreateSchema.safeParse({ ...AGP_VALID_ORDER, quantityKg: 0 }).success,
      false,
    );
  });

  test('requires a destination with a district and state', () => {
    const missingDistrict = agpOrderCreateSchema.safeParse({
      ...AGP_VALID_ORDER,
      destination: { label: 'Nashik APMC', state: 'Maharashtra' },
    });
    assert.equal(missingDistrict.success, false);

    const missingDestination = agpOrderCreateSchema.safeParse({
      ...AGP_VALID_ORDER,
      destination: undefined,
    });
    assert.equal(missingDestination.success, false);
  });

  test('rejects a destination with unknown keys', () => {
    assert.equal(
      agpOrderCreateSchema.safeParse({
        ...AGP_VALID_ORDER,
        destination: { ...AGP_VALID_ORDER.destination, pincode: '422001' },
      }).success,
      false,
    );
  });

  test('rejects client-supplied price, total, buyer or status', () => {
    for (const extra of [
      { totalPaise: 1 },
      { pricePerKgPaise: 1 },
      { buyerId: AGP_OTHER_ID },
      { status: 'completed' },
      { farmerId: AGP_OTHER_ID },
    ]) {
      assert.equal(
        agpOrderCreateSchema.safeParse({ ...AGP_VALID_ORDER, ...extra }).success,
        false,
        `expected ${Object.keys(extra)[0]} to be refused`,
      );
    }
  });

  test('rejects a malformed listing id', () => {
    assert.equal(
      agpOrderCreateSchema.safeParse({ ...AGP_VALID_ORDER, listingId: 'listing-1' }).success,
      false,
    );
  });
});

describe('order query validation', () => {
  test('accepts a status filter and paging', () => {
    const result = agpOrderQuerySchema.safeParse({ status: 'confirmed', page: '2', limit: '5' });
    assert.equal(result.success, true);
    assert.equal(result.data.page, 2);
    assert.equal(result.data.limit, 5);
  });

  test('rejects an unknown status', () => {
    assert.equal(agpOrderQuerySchema.safeParse({ status: 'archived' }).success, false);
  });

  test('strips unknown query keys', () => {
    const result = agpOrderQuerySchema.safeParse({ _cacheBust: '1' });
    assert.equal(result.success, true);
    assert.equal('_cacheBust' in result.data, false);
  });
});

describe('order transition body', () => {
  test('accepts an empty body', () => {
    assert.equal(agpOrderTransitionSchema.safeParse({}).success, true);
  });

  test('refuses a client-chosen status', () => {
    assert.equal(agpOrderTransitionSchema.safeParse({ status: 'completed' }).success, false);
  });
});

describe('order money', () => {
  test('multiplies whole kilograms by paise per kilogram', () => {
    assert.equal(agpOrderTotalPaise(600, 2200), 1_320_000);
    assert.equal(agpOrderTotalPaise(1, 1), 1);
  });
});

describe('order transitions (ORDER_FLOW)', () => {
  test('declares the four transitions and their rules', () => {
    assert.deepEqual(Object.keys(AGP_ORDER_ACTION_RULES).sort(), [
      'cancel',
      'complete',
      'confirm',
      'reject',
    ]);
    assert.equal(AGP_ORDER_ACTION_RULES.confirm.actor, 'farmer');
    assert.equal(AGP_ORDER_ACTION_RULES.confirm.to, 'confirmed');
    assert.equal(AGP_ORDER_ACTION_RULES.reject.restoresQuantity, true);
    assert.equal(AGP_ORDER_ACTION_RULES.cancel.restoresQuantity, true);
    assert.equal(AGP_ORDER_ACTION_RULES.complete.restoresQuantity, false);
    assert.deepEqual(AGP_ORDER_ACTION_RULES.complete.from, ['delivered']);
  });

  test('lets the owner farmer confirm a pending order', () => {
    assert.equal(agpAssertOrderAction(AGP_PENDING_ORDER, agpFarmer, 'confirm').status, 'pending');
  });

  test('refuses confirmation by the buyer with 403', () => {
    assert.throws(
      () => agpAssertOrderAction(AGP_PENDING_ORDER, agpBuyer, 'confirm'),
      (error) =>
        error instanceof AgpAppError &&
        error.status === 403 &&
        error.code === AGP_ERROR_CODES.FORBIDDEN,
    );
  });

  test('refuses confirmation of an order that is no longer pending', () => {
    assert.throws(
      () =>
        agpAssertOrderAction({ ...AGP_PENDING_ORDER, status: 'cancelled' }, agpFarmer, 'confirm'),
      (error) => error.status === 409 && error.code === AGP_ERROR_CODES.CONFLICT,
    );
  });

  test('lets the buyer cancel a pending order but not a confirmed one', () => {
    assert.equal(agpAssertOrderAction(AGP_PENDING_ORDER, agpBuyer, 'cancel').status, 'pending');
    assert.throws(
      () =>
        agpAssertOrderAction({ ...AGP_PENDING_ORDER, status: 'confirmed' }, agpBuyer, 'cancel'),
      (error) => error.status === 409,
    );
  });

  test('refuses a farmer rejecting someone else\'s order', () => {
    assert.throws(
      () => agpAssertOrderAction(AGP_PENDING_ORDER, { id: AGP_OTHER_ID }, 'reject'),
      (error) => error.status === 403,
    );
  });

  test('only allows completion of a delivered order, by the buyer', () => {
    assert.throws(
      () => agpAssertOrderAction(AGP_PENDING_ORDER, agpBuyer, 'complete'),
      (error) => error.status === 409,
    );
    assert.equal(
      agpAssertOrderAction({ ...AGP_PENDING_ORDER, status: 'delivered' }, agpBuyer, 'complete')
        .status,
      'delivered',
    );
    assert.throws(
      () =>
        agpAssertOrderAction({ ...AGP_PENDING_ORDER, status: 'delivered' }, agpFarmer, 'complete'),
      (error) => error.status === 403,
    );
  });

  test('reports a missing order as 404', () => {
    assert.throws(
      () => agpAssertOrderAction(null, agpBuyer, 'cancel'),
      (error) => error.status === 404 && error.code === AGP_ERROR_CODES.NOT_FOUND,
    );
  });
});

describe('order read access', () => {
  test('allows both parties', () => {
    assert.equal(agpAssertOrderParticipant(AGP_PENDING_ORDER, agpFarmer).status, 'pending');
    assert.equal(agpAssertOrderParticipant(AGP_PENDING_ORDER, agpBuyer).status, 'pending');
  });

  test('refuses an unrelated account', () => {
    assert.throws(
      () => agpAssertOrderParticipant(AGP_PENDING_ORDER, { id: AGP_OTHER_ID }),
      (error) => error.status === 403,
    );
  });

  test('accepts populated party references', () => {
    const populated = {
      ...AGP_PENDING_ORDER,
      farmerId: { _id: AGP_FARMER_ID, displayName: 'Ravi Patil' },
      buyerId: { _id: AGP_BUYER_ID, displayName: 'Meera Shah' },
    };
    assert.equal(agpAssertOrderParticipant(populated, agpBuyer).status, 'pending');
  });
});

describe('order projection', () => {
  const order = agpToOrder({
    id: 'order-1',
    listingId: { _id: AGP_LISTING_ID, cropName: 'Onion', batchCode: 'NAS-ON-01', availableKg: 400 },
    farmerId: {
      _id: AGP_FARMER_ID,
      role: 'farmer',
      displayName: 'Ravi Patil',
      district: 'Nashik',
      state: 'Maharashtra',
    },
    buyerId: {
      _id: AGP_BUYER_ID,
      role: 'wholesaler',
      displayName: 'Meera Shah',
      district: 'Pune',
      state: 'Maharashtra',
    },
    buyerRole: 'wholesaler',
    quantityKg: 600,
    pricePerKgPaise: 2200,
    totalPaise: 1_320_000,
    destination: { label: 'Nashik APMC, Shop 14', district: 'Nashik', state: 'Maharashtra' },
    status: 'pending',
    routeType: null,
    hubId: null,
    routeQuote: null,
    settlementStatus: 'pending',
    sampleId: null,
    createdAt: new Date('2026-12-03T09:00:00.000Z'),
    updatedAt: new Date('2026-12-03T09:00:00.000Z'),
  });

  test('renders parties, listing summary and the stored total', () => {
    assert.equal(order.listing.id, AGP_LISTING_ID);
    assert.equal(order.listing.cropName, 'Onion');
    assert.equal(order.farmer.displayName, 'Ravi Patil');
    assert.equal(order.buyer.displayName, 'Meera Shah');
    assert.equal(order.farmerId, AGP_FARMER_ID);
    assert.equal(order.buyerId, AGP_BUYER_ID);
    assert.equal(order.totalPaise, 1_320_000);
    assert.equal(order.listing.availableKg, undefined, 'stock must not travel on an order');
  });

  test('defaults route fields to null and keeps the destination', () => {
    assert.equal(order.routeType, null);
    assert.equal(order.routeQuote, null);
    assert.equal(order.hubId, null);
    assert.deepEqual(order.destination, {
      label: 'Nashik APMC, Shop 14',
      district: 'Nashik',
      state: 'Maharashtra',
      lat: null,
      lng: null,
    });
    assert.equal('passwordHash' in order.farmer, false);
  });

  test('keeps only ids when references are not populated', () => {
    const bare = agpToOrder({
      id: 'order-2',
      listingId: AGP_LISTING_ID,
      farmerId: AGP_FARMER_ID,
      buyerId: AGP_BUYER_ID,
      quantityKg: 1,
      pricePerKgPaise: 1,
      totalPaise: 1,
      status: 'pending',
    });
    assert.equal(bare.listing, null);
    assert.equal(bare.farmer, null);
    assert.equal(bare.listingId, AGP_LISTING_ID);
    assert.equal(bare.settlementStatus, undefined);
  });
});
