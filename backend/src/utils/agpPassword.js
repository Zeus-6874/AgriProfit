/**
 * AgriProfit password utilities.
 * Purpose: hash and verify passwords with bcryptjs (pure JS, serverless safe).
 * Inputs: plain text password, stored hash.
 * Side effects: none beyond CPU cost of hashing.
 */
import bcrypt from 'bcryptjs';

const AGP_PASSWORD_ROUNDS = 10;

export async function agpHashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, AGP_PASSWORD_ROUNDS);
}

export async function agpVerifyPassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) {
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}
