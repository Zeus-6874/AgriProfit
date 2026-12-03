/**
 * AgriProfit hub model.
 * Purpose: persist the `hubs` collection from DATABASE_SCHEMA. The optimizer
 * needs a candidate hub's capacity and handling tariff before it can price a
 * hub route, so this collection is read even though the hub operational
 * endpoints are not built yet.
 * Inputs: seeded demo hubs.
 * Side effects: writes to MongoDB when saved.
 */
import mongoose from 'mongoose';

const agpHubLocationSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
  },
  { _id: false },
);

const agpHubSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true, index: true },
    state: { type: String, required: true, trim: true },
    location: { type: agpHubLocationSchema, default: () => ({}) },
    capacityKg: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of kilograms',
      },
    },
    // Paise charged per kilogram handled at the hub.
    handlingFeePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of paise',
      },
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'hubs',
  },
);

agpHubSchema.index({ name: 1, district: 1 }, { unique: true });

export const AgpHub = mongoose.model('Hub', agpHubSchema);
