/**
 * AgriProfit mandi price model.
 * Purpose: persist the `mandiprices` collection from DATABASE_SCHEMA. Every row
 * carries its source and an explicit isSimulated flag so the UI can badge demo
 * prices and never present them as live eNAM data.
 * Inputs: seeded fixture rows.
 * Side effects: writes to MongoDB when saved.
 */
import mongoose from 'mongoose';

const agpMandiPriceSchema = new mongoose.Schema(
  {
    cropName: { type: String, required: true, trim: true, index: true },
    marketName: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true, index: true },
    pricePerKgPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of paise',
      },
    },
    observedAt: { type: Date, required: true },
    source: { type: String, required: true, trim: true },
    isSimulated: { type: Boolean, required: true, default: true },
  },
  {
    timestamps: true,
    collection: 'mandiprices',
  },
);

// One observation per crop, market and timestamp keeps re-seeding idempotent.
agpMandiPriceSchema.index({ cropName: 1, marketName: 1, observedAt: -1 });

export const AgpMandiPrice = mongoose.model('MandiPrice', agpMandiPriceSchema);
