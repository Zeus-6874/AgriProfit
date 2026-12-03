/**
 * AgriProfit listing model.
 * Purpose: persist the `listings` collection from DATABASE_SCHEMA. A listing is
 * one farmer's offered batch of a crop; availableKg is the remaining quantity
 * that order creation may still reserve.
 * Inputs: validated listing payloads from the listing service.
 * Side effects: writes to MongoDB when saved.
 */
import mongoose from 'mongoose';

/** Crop categories used by the marketplace filters (F06). */
export const AGP_LISTING_CATEGORIES = [
  'vegetables',
  'fruits',
  'grains',
  'pulses',
  'oilseeds',
  'spices',
  'other',
];

/** Quality grades a farmer may declare for a batch. */
export const AGP_LISTING_GRADES = ['A', 'B', 'C'];

export const AGP_LISTING_STATUSES = ['active', 'closed'];

const agpListingSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cropName: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: AGP_LISTING_CATEGORIES },
    batchCode: { type: String, required: true, trim: true, uppercase: true },
    qualityGrade: { type: String, required: true, enum: AGP_LISTING_GRADES },
    availableKg: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of kilograms',
      },
    },
    pricePerKgPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of paise',
      },
    },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: AGP_LISTING_STATUSES,
      default: 'active',
      index: true,
    },
    imageUrl: { type: String, trim: true },
  },
  {
    timestamps: true,
    collection: 'listings',
  },
);

// One batch code per farmer, per DATABASE_SCHEMA unique indexes.
agpListingSchema.index({ farmerId: 1, batchCode: 1 }, { unique: true });
agpListingSchema.index({ cropName: 1, status: 1 });
agpListingSchema.index({ district: 1, status: 1 });

export const AgpListing = mongoose.model('Listing', agpListingSchema);
