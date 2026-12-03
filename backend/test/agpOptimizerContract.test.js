/**
 * AgriProfit optimizer contract tests (no database required).
 * Purpose: verify the configured tariff, the direct and hub option arithmetic,
 * the ranking rules from OPTIMIZATION_ENGINE, the no-feasible case and the two
 * request validators.
 * Inputs: none.
 * Side effects: none.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  agpDirectOption,
  agpHubOption,
  agpOptimizeListing,
  agpRankOptions,
  AGP_OPTIMIZER_TARIFF,
  AGP_HUB_ROUTE_UNAVAILABLE_REASON,
} from '../src/services/agpOptimizerService.js';
import {
  agpOptimizerProfitSchema,
  agpOptimizerRouteSchema,
} from '../src/validators/agpOptimizerValidators.js';

process.env.NODE_ENV = 'test';
process.env.AGP_JWT_SECRET = 'agp-test-secret-0123456789abcdefghijklmnopqrstuvwxyz';

const AGP_LISTING_ID = '64b7f0c2f1a2b3c4d5e6f710';

const listing = {
  _id: AGP_LISTING_ID,
  cropName: 'Onion',
  batchCode: 'LOT-759',
  pricePerKgPaise: 2800,
  availableKg: 1000,
  district: 'Nashik',
  state: 'Maharashtra',
};

const destination = { label: 'Pune market', district: 'Pune', state: 'Maharashtra' };

const hub = {
  _id: '64b7f0c2f1a2b3c4d5e6f720',
  name: 'AgriProfit Pune Hub',
  district: 'Pune',
  state: 'Maharashtra',
  capacityKg: 40_000,
  handlingFeePaise: 80,
  isActive: true,
};

describe('optimizer tariff', () => {
  test('prices the direct leg at the configured base plus per-kg rate', () => {
    const option = agpDirectOption({ listing, quantityKg: 1000, destination });
    assert.equal(
      option.transportPaise,
      AGP_OPTIMIZER_TARIFF.directBasePaise + AGP_OPTIMIZER_TARIFF.directPerKgPaise * 1000,
    );
    assert.equal(option.transportPaise, 205_000);
    assert.equal(option.handlingPaise, 0);
    assert.equal(option.totalCostPaise, 205_000);
    assert.equal(option.grossPaise, 2_800_000);
    assert.equal(option.netPaise, 2_595_000);
    assert.equal(option.feasible, true);
    assert.equal(option.isSimulated, true);
  });

  test('prices a hub leg as two consolidated legs plus per-kg handling', () => {
    const option = agpHubOption({ listing, quantityKg: 1000, destination, hub });
    assert.equal(option.transportPaise, 130_000);
    assert.equal(option.handlingPaise, 80_000 + 40_000);
    assert.equal(option.totalCostPaise, 250_000);
    assert.equal(option.netPaise, 2_550_000);
    assert.equal(option.hubId, hub._id);
    assert.equal(option.isSimulated, true);
  });

  test('never marks a hub route bookable while hub operations are missing', () => {
    const option = agpHubOption({ listing, quantityKg: 1000, destination, hub });
    assert.equal(option.feasible, false);
    assert.match(option.reason, /not available yet/);
  });

  test('is deterministic: the same input gives the same numbers', () => {
    const first = agpDirectOption({ listing, quantityKg: 250, destination });
    const second = agpDirectOption({ listing, quantityKg: 250, destination });
    assert.deepEqual(first, second);
  });
});

describe('optimizer feasibility', () => {
  test('marks direct infeasible without a destination', () => {
    const option = agpDirectOption({ listing, quantityKg: 100, destination: null });
    assert.equal(option.feasible, false);
    assert.match(option.reason, /destination/i);
  });

  test('marks direct infeasible above the available stock', () => {
    const option = agpDirectOption({ listing, quantityKg: 5000, destination });
    assert.equal(option.feasible, false);
  });

  test('skips hubs outside the destination state', () => {
    const result = agpOptimizeListing({
      listing,
      quantityKg: 100,
      destination: { label: 'Indore market', district: 'Indore', state: 'Madhya Pradesh' },
      hubs: [hub],
    });
    assert.equal(result.options.filter((row) => row.routeType === 'hub').length, 0);
  });

  test('returns a null recommendation when nothing is feasible', () => {
    const result = agpOptimizeListing({ listing, quantityKg: 5000, destination, hubs: [hub] });
    assert.equal(result.recommendedOptionId, null);
    assert.ok(result.options.every((row) => row.feasible === false));
  });

  test('recommends the feasible direct route and keeps hub options visible', () => {
    const result = agpOptimizeListing({ listing, quantityKg: 1000, destination, hubs: [hub] });
    assert.equal(result.recommendedOptionId, 'direct');
    assert.equal(result.options.length, 2);
    assert.equal(result.options[0].id, 'direct');
    assert.equal(result.isSimulated, true);
    assert.match(result.note, /no live freight rate/i);
  });
});

describe('optimizer ranking', () => {
  test('puts feasible options first and higher net proceeds before lower', () => {
    const ranked = agpRankOptions([
      { id: 'c', feasible: false, netPaise: 9_000_000, estimatedMinutes: null },
      { id: 'b', feasible: true, netPaise: 2_000_000, estimatedMinutes: 100 },
      { id: 'a', feasible: true, netPaise: 2_500_000, estimatedMinutes: 200 },
    ]);
    assert.deepEqual(
      ranked.map((row) => row.id),
      ['a', 'b', 'c'],
    );
  });

  test('breaks net-proceeds ties on the shorter estimate then the id', () => {
    const ranked = agpRankOptions([
      { id: 'b', feasible: true, netPaise: 2_000_000, estimatedMinutes: 100 },
      { id: 'a', feasible: true, netPaise: 2_000_000, estimatedMinutes: 100 },
      { id: 'd', feasible: true, netPaise: 2_000_000, estimatedMinutes: 50 },
    ]);
    assert.deepEqual(
      ranked.map((row) => row.id),
      ['d', 'a', 'b'],
    );
  });
});

describe('optimizer requests', () => {
  test('accepts a route comparison with a destination', () => {
    const result = agpOptimizerRouteSchema.safeParse({
      listingId: AGP_LISTING_ID,
      quantityKg: 1000,
      destination: { district: 'Pune', state: 'Maharashtra' },
    });
    assert.equal(result.success, true);
  });

  test('requires a destination for the route comparison', () => {
    assert.equal(
      agpOptimizerRouteSchema.safeParse({ listingId: AGP_LISTING_ID, quantityKg: 1000 }).success,
      false,
    );
  });

  test('accepts the profit comparison and refuses a destination on it', () => {
    assert.equal(
      agpOptimizerProfitSchema.safeParse({ listingId: AGP_LISTING_ID, quantityKg: 500 }).success,
      true,
    );
    assert.equal(
      agpOptimizerProfitSchema.safeParse({
        listingId: AGP_LISTING_ID,
        quantityKg: 500,
        destination,
      }).success,
      false,
    );
  });

  test('rejects fractional, zero and malformed quantities', () => {
    for (const quantityKg of [12.5, 0, -5]) {
      assert.equal(
        agpOptimizerProfitSchema.safeParse({ listingId: AGP_LISTING_ID, quantityKg }).success,
        false,
        `expected ${quantityKg} to be refused`,
      );
    }
    assert.equal(
      agpOptimizerRouteSchema.safeParse({
        listingId: 'listing-1',
        quantityKg: 10,
        destination,
      }).success,
      false,
    );
  });

  test('rejects a client-supplied price or total', () => {
    assert.equal(
      agpOptimizerProfitSchema.safeParse({
        listingId: AGP_LISTING_ID,
        quantityKg: 10,
        netPaise: 1,
      }).success,
      false,
    );
  });

  test('keeps the hub-unavailable reason user-readable', () => {
    assert.match(AGP_HUB_ROUTE_UNAVAILABLE_REASON, /not available yet/);
  });
});
