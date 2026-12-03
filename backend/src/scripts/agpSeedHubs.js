/**
 * AgriProfit hub seed.
 * Purpose: create the fictional hub candidates the optimizer prices hub routes
 * against. Idempotent: re-running updates the same two hubs by name+district.
 * Inputs: MONGODB_URI from backend/.env.
 * Side effects: upserts two rows in the hubs collection.
 */
import 'dotenv/config';
import { agpConnectDb, agpDisconnectDb } from '../config/agpDb.js';
import { AgpHub } from '../models/AgpHub.js';

/** Fictional demo hubs. handlingFeePaise is paise per kilogram handled. */
export const AGP_SEED_HUBS = [
  {
    name: 'AgriProfit Nashik Hub',
    district: 'Nashik',
    state: 'Maharashtra',
    location: { label: 'Lasalgaon APMC campus, Nashik', lat: 20.1494, lng: 74.2247 },
    capacityKg: 50_000,
    handlingFeePaise: 70,
    isActive: true,
  },
  {
    name: 'AgriProfit Pune Hub',
    district: 'Pune',
    state: 'Maharashtra',
    location: { label: 'Market Yard, Gultekdi, Pune', lat: 18.4966, lng: 73.8747 },
    capacityKg: 40_000,
    handlingFeePaise: 80,
    isActive: true,
  },
];

export async function agpSeedHubs() {
  for (const hub of AGP_SEED_HUBS) {
    await AgpHub.updateOne(
      { name: hub.name, district: hub.district },
      { $set: hub },
      { upsert: true },
    );
    console.log(`[agp] seeded hub: ${hub.name} (${hub.district})`);
  }
}

const isMain = process.argv[1] && process.argv[1].endsWith('agpSeedHubs.js');

if (isMain) {
  await agpConnectDb();
  await agpSeedHubs();
  console.log(`[agp] hubs now: ${await AgpHub.countDocuments({})}`);
  await agpDisconnectDb();
}
