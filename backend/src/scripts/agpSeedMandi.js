/**
 * AgriProfit mandi price seed.
 * Purpose: store a small, clearly simulated mandi price set so the comparison
 * screen has data without pretending to be a live eNAM feed. Every row is
 * written with isSimulated true and a source that says so. Idempotent: one row
 * per crop and market, refreshed on re-run.
 * Inputs: MONGODB_URI.
 * Side effects: upserts the mandiprices collection.
 */
import 'dotenv/config';
import { agpConnectDb, agpDisconnectDb } from '../config/agpDb.js';
import { AgpMandiPrice } from '../models/AgpMandiPrice.js';

/** Prices are illustrative paise-per-kg values, not observed market rates. */
const AGP_MANDI_SOURCE = 'AgriProfit simulated demo dataset (not live mandi data)';

const AGP_MANDI_MARKETS = [
  { marketName: 'Pimpalgaon Baswant APMC', district: 'Nashik', state: 'Maharashtra' },
  { marketName: 'Gultekdi Market Yard', district: 'Pune', state: 'Maharashtra' },
  { marketName: 'Kalamna Market', district: 'Nagpur', state: 'Maharashtra' },
];

const AGP_MANDI_CROP_PRICES = [
  { cropName: 'Onion', prices: [1850, 1720, 1600] },
  { cropName: 'Tomato', prices: [2400, 2250, 2100] },
  { cropName: 'Wheat', prices: [2650, 2580, 2490] },
  { cropName: 'Soybean', prices: [4720, 4650, 4580] },
  { cropName: 'Cotton', prices: [7100, 6980, 6850] },
  { cropName: 'Pomegranate', prices: [9200, 8900, 8600] },
  { cropName: 'Grapes', prices: [6800, 6500, 6200] },
  { cropName: 'Tur (Pigeon Pea)', prices: [7350, 7200, 7050] },
];

async function agpSeedMandiPrices() {
  await agpConnectDb();
  const observedAt = new Date();
  let written = 0;

  for (const crop of AGP_MANDI_CROP_PRICES) {
    for (const [index, market] of AGP_MANDI_MARKETS.entries()) {
      await AgpMandiPrice.updateOne(
        { cropName: crop.cropName, marketName: market.marketName },
        {
          $set: {
            cropName: crop.cropName,
            marketName: market.marketName,
            district: market.district,
            state: market.state,
            pricePerKgPaise: crop.prices[index],
            observedAt,
            source: AGP_MANDI_SOURCE,
            isSimulated: true,
          },
        },
        { upsert: true },
      );
      written += 1;
    }
  }

  console.log(`[agp] seeded ${written} simulated mandi price rows; source labelled simulated`);
  await agpDisconnectDb();
}

agpSeedMandiPrices().catch(async (error) => {
  console.error('[agp] mandi seed failed:', error?.message || error);
  process.exitCode = 1;
  await agpDisconnectDb().catch(() => {});
});
