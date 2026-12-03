/**
 * AgriProfit user model.
 * Purpose: persist the `users` collection described by DATABASE_SCHEMA, with
 * the five roles and the nested role-specific profile object from
 * PROFILE_CONTRACT.
 * Inputs: validated user payloads from services.
 * Side effects: writes to MongoDB when saved.
 */
import mongoose from 'mongoose';

export const AGP_ROLES = [
  'farmer',
  'wholesaler',
  'deliveryPartner',
  'hubManager',
  'government',
];

/** Roles allowed to self-register; privileged roles are provisioned by TL. */
export const AGP_SELF_REGISTER_ROLES = ['farmer', 'wholesaler', 'deliveryPartner'];

const agpProfileSchema = new mongoose.Schema(
  {
    farmName: { type: String, trim: true },
    crops: { type: [String], default: undefined },
    farmAreaHectares: { type: Number, min: 0 },
    organizationName: { type: String, trim: true },
    businessType: { type: String, trim: true },
    receivingAddress: { type: String, trim: true },
    vehicleType: { type: String, trim: true },
    capacityKg: { type: Number, min: 0 },
    serviceArea: { type: String, trim: true },
    department: { type: String, trim: true },
    hubId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', default: null },
  },
  { _id: false },
);

const agpUserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: AGP_ROLES, index: true },
    displayName: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    avatarUrl: { type: String, trim: true },
    bio: { type: String, trim: true, maxlength: 500 },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    profile: { type: agpProfileSchema, default: () => ({}) },
    ratingAverage: { type: Number, default: null, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    completedCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'users',
  },
);

export const AgpUser = mongoose.model('User', agpUserSchema);
