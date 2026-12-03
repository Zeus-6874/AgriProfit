/**
 * AgriProfit seeded-account smoke test.
 * Purpose: prove the five fictional roles can log in against the configured
 * database. Skips automatically when MONGODB_URI is absent, so `npm test`
 * never reports a false pass.
 * Inputs: backend/.env plus seeded demo accounts.
 * Side effects: opens and closes a database connection; no writes.
 */
import 'dotenv/config';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { agpConnectDb, agpDisconnectDb } from '../src/config/agpDb.js';
import { agpLoginUser, agpRegisterUser } from '../src/services/agpAuthService.js';
import {
  AGP_SEED_ACCOUNTS,
  AGP_SEED_PASSWORD_FALLBACK,
} from '../src/scripts/agpSeedAccounts.js';

const agpHasDatabase = Boolean(process.env.MONGODB_URI);

describe(
  'seeded role login (requires MONGODB_URI)',
  { skip: agpHasDatabase ? false : 'MONGODB_URI is not configured' },
  () => {
    const password = process.env.AGP_SEED_PASSWORD || AGP_SEED_PASSWORD_FALLBACK;

    before(async () => {
      await agpConnectDb();
    });

    after(async () => {
      await agpDisconnectDb();
    });

    for (const account of AGP_SEED_ACCOUNTS) {
      test(`logs in as ${account.role}`, async () => {
        const { user, token } = await agpLoginUser({
          email: account.email,
          password,
        });
        assert.equal(user.role, account.role);
        assert.equal(user.email, account.email);
        assert.equal(token.split('.').length, 3);
      });
    }

    test('rejects an unknown password for a seeded account', async () => {
      await assert.rejects(
        () =>
          agpLoginUser({
            email: AGP_SEED_ACCOUNTS[0].email,
            password: 'definitely-not-the-password',
          }),
        (error) => error.status === 401,
      );
    });
  },
);

describe('privileged registration is refused before any write', () => {
  test('government registration returns 403', async () => {
    await assert.rejects(
      () =>
        agpRegisterUser({
          email: 'public.attempt@example.com',
          password: 'Password123',
          role: 'government',
          displayName: 'Public Attempt',
          district: 'Nashik',
          state: 'Maharashtra',
        }),
      (error) => error.status === 403,
    );
  });
});
