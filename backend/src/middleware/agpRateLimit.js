/**
 * AgriProfit rate limiting middleware.
 * Purpose: throttle authentication attempts as required by API_CONTRACT.
 * Disabled in tests and via AGP_RATE_LIMIT_DISABLED for local runs.
 * Inputs: Express request.
 * Side effects: counts requests per client address.
 */
import rateLimit from 'express-rate-limit';
import { AGP_ERROR_CODES } from '../utils/agpErrors.js';

const AGP_AUTH_WINDOW_MS = 15 * 60 * 1000;
const AGP_AUTH_MAX_ATTEMPTS = 30;

const AGP_WRITE_WINDOW_MS = 60 * 1000;
const AGP_WRITE_MAX_REQUESTS = 60;

const agpAuthLimiter = rateLimit({
  windowMs: AGP_AUTH_WINDOW_MS,
  limit: AGP_AUTH_MAX_ATTEMPTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({
      error: {
        code: AGP_ERROR_CODES.RATE_LIMITED,
        message: 'Too many authentication attempts, try again later',
      },
    }),
});

function agpRateLimitDisabled() {
  return (
    process.env.NODE_ENV === 'test' ||
    process.env.AGP_RATE_LIMIT_DISABLED === 'true'
  );
}

const agpWriteLimiter = rateLimit({
  windowMs: AGP_WRITE_WINDOW_MS,
  limit: AGP_WRITE_MAX_REQUESTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({
      error: {
        code: AGP_ERROR_CODES.RATE_LIMITED,
        message: 'Too many writes, try again shortly',
      },
    }),
});

export function agpAuthRateLimit(req, res, next) {
  if (agpRateLimitDisabled()) {
    return next();
  }
  return agpAuthLimiter(req, res, next);
}

/** Throttle listing (and later order) writes per client address. */
export function agpWriteRateLimit(req, res, next) {
  if (agpRateLimitDisabled()) {
    return next();
  }
  return agpWriteLimiter(req, res, next);
}
