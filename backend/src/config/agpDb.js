/**
 * AgriProfit database connection.
 * Purpose: connect to MongoDB Atlas once per process and reuse the connection
 * across warm serverless invocations (SYSTEM_ARCHITECTURE).
 * A cached promise is only reused while a connection attempt is genuinely in
 * flight: once the socket drops, the old promise is discarded so the next call
 * reconnects instead of resolving against a dead connection (the cause of the
 * intermittent `database: down` health response).
 * Inputs: connection string, defaulting to MONGODB_URI.
 * Side effects: opens a Mongoose connection.
 */
import mongoose from 'mongoose';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';

let agpConnectionPromise = null;

// A dropped connection must never be reused: clear the cached attempt so the
// next agpConnectDb call opens a new one.
mongoose.connection.on('disconnected', () => {
  agpConnectionPromise = null;
});
mongoose.connection.on('close', () => {
  agpConnectionPromise = null;
});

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

  // readyState 2 means a connect is already in progress; 0 means we need a new
  // attempt even if an old promise is still sitting in memory.
  if (!agpConnectionPromise || mongoose.connection.readyState === 0) {
    if (mongoose.connection.readyState === 0 && agpConnectionPromise) {
      agpConnectionPromise = null;
    }
    mongoose.set('strictQuery', true);
    agpConnectionPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      })
      .then(() => true)
      .catch((error) => {
        agpConnectionPromise = null;
        throw error;
      });
  }

  await agpConnectionPromise;

  // The promise resolved, but the socket may already have gone away.
  if (mongoose.connection.readyState !== 1) {
    agpConnectionPromise = null;
    throw new AgpAppError(
      AGP_ERROR_CODES.INTERNAL_ERROR,
      'Database connection is not ready',
      503,
    );
  }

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

/** Test hook: expose whether a connection attempt is cached. */
export function agpDbHasCachedAttempt() {
  return agpConnectionPromise !== null;
}

export async function agpDisconnectDb() {
  agpConnectionPromise = null;
  await mongoose.disconnect();
}
