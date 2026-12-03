/**
 * AgriProfit demo seed script.
 * Purpose: upsert the five fictional accounts so every role can log in for the
 * demo. Idempotent: re-running refreshes the demo password and profile data.
 * Inputs: MONGODB_URI plus optional AGP_SEED_PASSWORD.
 * Side effects: writes the users collection. Never run against production
 * without TL approval.
 */
import 'dotenv/config';
import { agpConnectDb, agpDisconnectDb } from '../config/agpDb.js';
import { AgpUser } from '../models/AgpUser.js';
import { agpHashPassword } from '../utils/agpPassword.js';
import {
  AGP_SEED_ACCOUNTS,
  AGP_SEED_PASSWORD_FALLBACK,
} from './agpSeedAccounts.js';

async function agpSeedDemoAccounts() {
  const usesEnvPassword = Boolean(process.env.AGP_SEED_PASSWORD);
  const password = process.env.AGP_SEED_PASSWORD || AGP_SEED_PASSWORD_FALLBACK;

  await agpConnectDb();
  const passwordHash = await agpHashPassword(password);

  for (const account of AGP_SEED_ACCOUNTS) {
    await AgpUser.updateOne(
      { email: account.email.toLowerCase() },
      {
        $set: {
          email: account.email.toLowerCase(),
          role: account.role,
          displayName: account.displayName,
          district: account.district,
          state: account.state,
          bio: account.bio,
          profile: account.profile,
          passwordHash,
          isActive: true,
        },
      },
      { upsert: true },
    );
    console.log(`[agp] seeded ${account.role}: ${account.email}`);
  }

  console.log(
    `[agp] demo password source: ${
      usesEnvPassword ? 'AGP_SEED_PASSWORD' : 'built-in fallback'
    }`,
  );

  await agpDisconnectDb();
}

agpSeedDemoAccounts().catch(async (error) => {
  console.error('[agp] seed failed:', error?.message || error);
  process.exitCode = 1;
  await agpDisconnectDb().catch(() => {});
});
