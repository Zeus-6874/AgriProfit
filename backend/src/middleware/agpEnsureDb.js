/**
 * AgriProfit database guard middleware.
 * Purpose: establish the Atlas connection before a handler queries, so a
 * failure surfaces immediately instead of hanging until Mongoose buffering
 * times out. Health is mounted ahead of this guard so it can report `down`.
 * Inputs: Express request.
 * Side effects: may open the cached database connection.
 */
import { agpConnectDb } from '../config/agpDb.js';

export async function agpEnsureDb(req, res, next) {
  try {
    await agpConnectDb();
    return next();
  } catch (error) {
    return next(error);
  }
}
