/**
 * AgriProfit review model.
 * Purpose: persist the `reviews` collection from DATABASE_SCHEMA. A review is
 * one verified rating of one transaction participant by another, tied to the
 * completed order and, when the recipient is a delivery partner, to the job the
 * two parties actually shared.
 * Inputs: validated review payloads from the review service.
 * Side effects: writes to MongoDB when saved.
 */
import mongoose from 'mongoose';

const agpReviewSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reviewerRole: { type: String, required: true },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Order id for the farmer/buyer pair, job id for a delivery partner.
    contextKey: { type: String, required: true, trim: true },
    stars: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'Must be a whole number of stars',
      },
    },
    comment: { type: String, trim: true, maxlength: 500 },
  },
  {
    timestamps: true,
    collection: 'reviews',
  },
);

// DATABASE_SCHEMA unique index: one review per order/reviewer/recipient/context.
agpReviewSchema.index(
  { orderId: 1, reviewerId: 1, recipientId: 1, contextKey: 1 },
  { unique: true },
);
agpReviewSchema.index({ recipientId: 1, createdAt: -1 });

export const AgpReview = mongoose.model('Review', agpReviewSchema);
