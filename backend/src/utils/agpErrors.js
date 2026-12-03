/**
 * AgriProfit error primitives.
 * Purpose: one source of API error codes plus the error class services and
 * middleware throw. The error handler maps these onto the API_CONTRACT
 * failure envelope.
 * Inputs: none. Outputs: error codes, AgpAppError instances.
 * Side effects: none.
 */

export const AGP_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  CONFIG_ERROR: 'CONFIG_ERROR',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
};

export class AgpAppError extends Error {
  /**
   * @param {string} code one of AGP_ERROR_CODES
   * @param {string} message client-safe message
   * @param {number} status HTTP status code
   * @param {object} [fields] per-field validation messages
   */
  constructor(code, message, status = 500, fields) {
    super(message);
    this.name = 'AgpAppError';
    this.code = code;
    this.status = status;
    if (fields) {
      this.fields = fields;
    }
  }
}

export function agpValidationProblem(fields) {
  return new AgpAppError(
    AGP_ERROR_CODES.VALIDATION_ERROR,
    'Request validation failed',
    400,
    fields,
  );
}
