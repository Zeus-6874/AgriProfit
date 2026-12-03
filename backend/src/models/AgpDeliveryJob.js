/**
 * AgriProfit delivery job model.
 * Purpose: persist the `deliveryjobs` collection from DATABASE_SCHEMA. One job
 * is one transport leg of an order; for the current direct route there is
 * exactly one leg per order.
 * Inputs: jobs created by the order confirmation path.
 * Side effects: writes to MongoDB when saved.
 */
import mongoose from 'mongoose';

/** ORDER_FLOW job lifecycle. */
export const AGP_JOB_STATUSES = ['available', 'accepted', 'pickedUp', 'delivered'];

/** Direct is the only leg in use until hub routing ships. */
export const AGP_JOB_LEG_TYPES = ['direct', 'firstMile', 'lastMile'];

const agpJobPlaceSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
  },
  { _id: false },
);

const agpDeliveryJobSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    legType: { type: String, required: true, enum: AGP_JOB_LEG_TYPES },
    pickup: { type: agpJobPlaceSchema, required: true },
    destination: { type: agpJobPlaceSchema, required: true },
    quantityKg: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of kilograms',
      },
    },
    feePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of paise',
      },
    },
    partnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: AGP_JOB_STATUSES,
      default: 'available',
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'deliveryjobs',
  },
);

// DATABASE_SCHEMA unique index: one job per order per leg.
agpDeliveryJobSchema.index({ orderId: 1, legType: 1 }, { unique: true });

export const AgpDeliveryJob = mongoose.model('DeliveryJob', agpDeliveryJobSchema);
