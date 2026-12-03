/**
 * AgriProfit unknown-route handler.
 * Purpose: answer unmatched routes with the contract error envelope instead of
 * Express's HTML page.
 * Inputs: Express request/response.
 * Side effects: writes a 404 response.
 */
import { AGP_ERROR_CODES } from '../utils/agpErrors.js';

export function agpNotFound(req, res) {
  return res.status(404).json({
    error: {
      code: AGP_ERROR_CODES.NOT_FOUND,
      message: 'Resource not found',
    },
  });
}
