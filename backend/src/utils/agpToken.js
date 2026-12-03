/**
 * AgriProfit access token utilities.
 * Purpose: sign and verify the bearer access token described in API_CONTRACT.
 * Tokens carry the user id as subject plus the role claim; the server still
 * reloads the user so a stale role can never grant access.
 * Inputs: user document or raw token string.
 * Side effects: none.
 */
import jwt from 'jsonwebtoken';
import { AgpAppError, AGP_ERROR_CODES } from './agpErrors.js';

const AGP_TOKEN_TTL = '12h';
const AGP_JWT_SECRET_MIN_LENGTH = 32;

function agpJwtSecret() {
  const secret = process.env.AGP_JWT_SECRET;
  if (!secret || secret.length < AGP_JWT_SECRET_MIN_LENGTH) {
    throw new AgpAppError(
      AGP_ERROR_CODES.CONFIG_ERROR,
      'AGP_JWT_SECRET must be configured with at least 32 characters',
      500,
    );
  }
  return secret;
}

export function agpSignToken(user) {
  const subject = String(user.id || user._id);
  return jwt.sign({ role: user.role }, agpJwtSecret(), {
    subject,
    expiresIn: AGP_TOKEN_TTL,
  });
}

export function agpVerifyToken(token) {
  return jwt.verify(token, agpJwtSecret());
}
