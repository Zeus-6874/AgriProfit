/**
 * AgriProfit delivery job contract tests (no database required).
 * Purpose: verify the job validators, the capacity guard, the one-step status
 * guard, the simulated fee and the job projection against API_CONTRACT,
 * DATABASE_SCHEMA and ORDER_FLOW.
 * Inputs: none.
 * Side effects: none.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  agpDeliveryJobQuerySchema,
  agpDeliveryJobStatusSchema,
} from '../src/validators/agpDeliveryValidators.js';
import {
  agpAssertJobCapacity,
  agpAssertJobStatusChange,
  agpDeliveryFeePaise,
  AGP_DELIVERY_BASE_PAISE,
  AGP_DELIVERY_PER_KG_PAISE,
} from '../src/services/agpDeliveryService.js';
import { agpToDeliveryJob } from '../src/utils/agpProjections.js';
import { AgpAppError, AGP_ERROR_CODES } from '../src/utils/agpErrors.js';

process.env.NODE_ENV = 'test';
process.env.AGP_JWT_SECRET = 'agp-test-secret-0123456789abcdefghijklmnopqrstuvwxyz';

const AGP_PARTNER_ID = '64b7f0c2f1a2b3c4d5e6f704';
const AGP_OTHER_PARTNER_ID = '64b7f0c2f1a2b3c4d5e6f705';

const AGP_ACCEPTED_JOB = {
  status: 'accepted',
  partnerId: AGP_PARTNER_ID,
  quantityKg: 600,
};

describe('delivery job fee', () => {
  test('charges the simulated flat base plus a per-kilogram rate', () => {
    assert.equal(agpDeliveryFeePaise(600), AGP_DELIVERY_BASE_PAISE + 600 * AGP_DELIVERY_PER_KG_PAISE);
    assert.equal(agpDeliveryFeePaise(600), 125_000);
    assert.equal(agpDeliveryFeePaise(1), 5_200);
  });
});

describe('delivery partner capacity', () => {
  test('accepts a leg at or under the declared capacity', () => {
    assert.doesNotThrow(() => agpAssertJobCapacity({ profile: { capacityKg: 1500 } }, 1500));
    assert.doesNotThrow(() => agpAssertJobCapacity({ profile: { capacityKg: 1500 } }, 600));
  });

  test('rejects a leg heavier than the declared capacity with 400', () => {
    assert.throws(
      () => agpAssertJobCapacity({ profile: { capacityKg: 100 } }, 600),
      (error) =>
        error instanceof AgpAppError &&
        error.status === 400 &&
        error.code === AGP_ERROR_CODES.VALIDATION_ERROR &&
        /capacity/.test(error.message),
    );
  });

  test('does not enforce a capacity the partner never declared', () => {
    assert.doesNotThrow(() => agpAssertJobCapacity({ profile: {} }, 100_000));
    assert.doesNotThrow(() => agpAssertJobCapacity({}, 100_000));
  });
});

describe('delivery job status guard (ORDER_FLOW)', () => {
  test('lets the assigned partner mark an accepted job picked up', () => {
    assert.equal(
      agpAssertJobStatusChange(AGP_ACCEPTED_JOB, { id: AGP_PARTNER_ID }, 'pickedUp').status,
      'accepted',
    );
  });

  test('refuses a partner who is not assigned the job', () => {
    assert.throws(
      () => agpAssertJobStatusChange(AGP_ACCEPTED_JOB, { id: AGP_OTHER_PARTNER_ID }, 'pickedUp'),
      (error) => error.status === 403 && error.code === AGP_ERROR_CODES.FORBIDDEN,
    );
  });

  test('refuses skipping a step', () => {
    assert.throws(
      () =>
        agpAssertJobStatusChange(AGP_ACCEPTED_JOB, { id: AGP_PARTNER_ID }, 'delivered'),
      (error) => error.status === 409,
    );
    assert.throws(
      () =>
        agpAssertJobStatusChange(
          { ...AGP_ACCEPTED_JOB, status: 'available', partnerId: null },
          { id: AGP_PARTNER_ID },
          'pickedUp',
        ),
      (error) => error.status === 403,
    );
  });

  test('allows delivery only from pickedUp', () => {
    assert.equal(
      agpAssertJobStatusChange(
        { ...AGP_ACCEPTED_JOB, status: 'pickedUp' },
        { id: AGP_PARTNER_ID },
        'delivered',
      ).status,
      'pickedUp',
    );
  });

  test('refuses an unknown next status with 400 and a missing job with 404', () => {
    assert.throws(
      () => agpAssertJobStatusChange(AGP_ACCEPTED_JOB, { id: AGP_PARTNER_ID }, 'accepted'),
      (error) => error.status === 400,
    );
    assert.throws(
      () => agpAssertJobStatusChange(null, { id: AGP_PARTNER_ID }, 'pickedUp'),
      (error) => error.status === 404 && error.code === AGP_ERROR_CODES.NOT_FOUND,
    );
  });
});

describe('delivery job validation', () => {
  test('accepts the available and mine filters', () => {
    const available = agpDeliveryJobQuerySchema.safeParse({ status: 'available', limit: '10' });
    assert.equal(available.success, true);
    assert.equal(available.data.limit, 10);

    const mine = agpDeliveryJobQuerySchema.safeParse({ mine: 'true' });
    assert.equal(mine.success, true);
    assert.equal(mine.data.mine, true);
  });

  test('rejects an unknown status and a one-sided mine flag', () => {
    assert.equal(agpDeliveryJobQuerySchema.safeParse({ status: 'inTransit' }).success, false);
    assert.equal(agpDeliveryJobQuerySchema.safeParse({ mine: 'yes' }).success, false);
  });

  test('strips unknown query keys', () => {
    const result = agpDeliveryJobQuerySchema.safeParse({ _cacheBust: '1' });
    assert.equal(result.success, true);
    assert.equal('_cacheBust' in result.data, false);
  });

  test('only allows the two forward steps in a status body', () => {
    assert.equal(agpDeliveryJobStatusSchema.safeParse({ status: 'pickedUp' }).success, true);
    assert.equal(agpDeliveryJobStatusSchema.safeParse({ status: 'delivered' }).success, true);
    assert.equal(agpDeliveryJobStatusSchema.safeParse({ status: 'available' }).success, false);
    assert.equal(agpDeliveryJobStatusSchema.safeParse({ status: 'accepted' }).success, false);
    assert.equal(agpDeliveryJobStatusSchema.safeParse({}).success, false);
    assert.equal(
      agpDeliveryJobStatusSchema.safeParse({ status: 'delivered', partnerId: 'x' }).success,
      false,
    );
  });
});

describe('delivery job projection', () => {
  const job = agpToDeliveryJob({
    id: 'job-1',
    orderId: 'order-1',
    legType: 'direct',
    pickup: { label: 'Farm gate, Nashik', district: 'Nashik', state: 'Maharashtra' },
    destination: { label: 'Nashik APMC, Shop 14', district: 'Pune', state: 'Maharashtra' },
    quantityKg: 600,
    feePaise: 125_000,
    partnerId: {
      _id: AGP_PARTNER_ID,
      role: 'deliveryPartner',
      displayName: 'Suresh Yadav',
      district: 'Nagpur',
      state: 'Maharashtra',
    },
    status: 'accepted',
    createdAt: new Date('2026-12-03T10:00:00.000Z'),
    updatedAt: new Date('2026-12-03T10:00:00.000Z'),
  });

  test('renders both locations and the assigned partner summary', () => {
    assert.equal(job.legType, 'direct');
    assert.deepEqual(job.pickup, {
      label: 'Farm gate, Nashik',
      district: 'Nashik',
      state: 'Maharashtra',
      lat: null,
      lng: null,
    });
    assert.equal(job.destination.district, 'Pune');
    assert.equal(job.partner.displayName, 'Suresh Yadav');
    assert.equal(job.partnerId, AGP_PARTNER_ID);
    assert.equal(job.feePaise, 125_000);
    assert.equal('passwordHash' in job.partner, false);
  });

  test('keeps only the id when no partner is assigned', () => {
    const open = agpToDeliveryJob({
      id: 'job-2',
      orderId: 'order-2',
      legType: 'direct',
      pickup: job.pickup,
      destination: job.destination,
      quantityKg: 10,
      feePaise: 7_000,
      partnerId: null,
      status: 'available',
    });
    assert.equal(open.partner, null);
    assert.equal(open.partnerId, null);
    assert.equal(open.status, 'available');
  });
});
