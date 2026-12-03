/**
 * AgriProfit order model.
 * Purpose: persist the `orders` collection from DATABASE_SCHEMA. An order
 * snapshots the price and quantity agreed at creation; the listing's
 * availableKg is decremented separately by an atomic reservation.
 * Inputs: validated order payloads from the order service.
 * Side effects: writes to MongoDB when saved.
 */
import mongoose from 'mongoose';

/** ORDER_FLOW order lifecycle. */
export const AGP_ORDER_STATUSES = [
  'pending',
  'confirmed',
  'inTransit',
  'delivered',
  'completed',
  'rejected',
  'cancelled',
];

const AGP_ORDER_ROUTE_TYPES = ['direct', 'hub'];
const AGP_ORDER_SETTLEMENT_STATUSES = ['pending', 'simulated'];

const agpDestinationSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
  },
  { _id: false },
);

const agpRouteQuoteSchema = new mongoose.Schema(
  {
    routeType: { type: String, enum: AGP_ORDER_ROUTE_TYPES, required: true },
    hubId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', default: null },
    distanceKm: { type: Number, default: null },
    transportPaise: { type: Number, default: 0 },
    handlingPaise: { type: Number, default: 0 },
    otherPaise: { type: Number, default: 0 },
    totalCostPaise: { type: Number, default: 0 },
    estimatedMinutes: { type: Number, default: null },
    isSimulated: { type: Boolean, default: true },
  },
  { _id: false },
);

const agpOrderSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    buyerRole: { type: String, required: true },
    quantityKg: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of kilograms',
      },
    },
    pricePerKgPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of paise',
      },
    },
    totalPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of paise',
      },
    },
    destination: { type: agpDestinationSchema, required: true },
    status: {
      type: String,
      enum: AGP_ORDER_STATUSES,
      default: 'pending',
      index: true,
    },
    routeType: { type: String, enum: AGP_ORDER_ROUTE_TYPES, default: null },
    hubId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', default: null },
    routeQuote: { type: agpRouteQuoteSchema, default: null },
    settlementStatus: {
      type: String,
      enum: AGP_ORDER_SETTLEMENT_STATUSES,
      default: 'pending',
    },
    sampleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sample', default: null },
  },
  {
    timestamps: true,
    collection: 'orders',
  },
);

// DATABASE_SCHEMA additional indexes: orders by farmer/status and buyer/status.
agpOrderSchema.index({ farmerId: 1, status: 1 });
agpOrderSchema.index({ buyerId: 1, status: 1 });

export const AgpOrder = mongoose.model('Order', agpOrderSchema);
