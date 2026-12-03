/**
 * AgriProfit database connection.
 * Purpose: connect to MongoDB Atlas once per process and reuse the connection
 * across warm serverless invocations (SYSTEM_ARCHITECTURE).
 * Inputs: connection string, defaulting to MONGODB_URI.
 * Side effects: opens a Mongoose connection.
 */
import mongoose from 'mongoose';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';

let agpConnectionPromise = null;

export async function agpConnectDb(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFIG_ERROR,
      'MONGODB_URI is not configured',
      500,
    );
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!agpConnectionPromise) {
    mongoose.set('strictQuery', true);
    agpConnectionPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      })
      .catch((error) => {
        agpConnectionPromise = null;
        throw error;
      });
  }

  await agpConnectionPromise;
  return mongoose.connection;
}

/**
 * Report connection state without throwing, for the public health check.
 * Returns 'up' | 'connecting' | 'down'.
 */
export function agpDbSnapshot() {
  const state = mongoose.connection.readyState;
  if (state === 1) {
    return 'up';
  }
  if (state === 2) {
    return 'connecting';
  }
  return 'down';
}

export async function agpDisconnectDb() {
  agpConnectionPromise = null;
  await mongoose.disconnect();
}
