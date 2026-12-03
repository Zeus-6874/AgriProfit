/**
 * AgriProfit centralized error handler.
 * Purpose: render every failure as the API_CONTRACT envelope, hide internals
 * from clients and keep credentials out of server logs.
 * Inputs: an error plus the Express request/response/next chain.
 * Side effects: writes the error response; logs redacted diagnostics.
 */
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';

/** Strip connection strings that some driver errors echo back. */
function agpRedact(text) {
  return String(text).replace(/mongodb(\+srv)?:\/\/[^\s"']+/gi, 'mongodb://<redacted>');
}

export function agpErrorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof AgpAppError) {
    const body = { error: { code: error.code, message: error.message } };
    if (error.fields) {
      body.error.fields = error.fields;
    }
    return res.status(error.status).json(body);
  }

  if (error && error.name === 'ValidationError' && error.errors) {
    const fields = {};
    for (const [key, detail] of Object.entries(error.errors)) {
      fields[key] = detail.message;
    }
    return res.status(400).json({
      error: {
        code: AGP_ERROR_CODES.VALIDATION_ERROR,
        message: 'Request validation failed',
        fields,
      },
    });
  }

  if (error && error.name === 'CastError') {
    return res.status(400).json({
      error: {
        code: AGP_ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid identifier',
      },
    });
  }

  if (error && error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: AGP_ERROR_CODES.VALIDATION_ERROR,
        message: 'Malformed JSON body',
      },
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[agp] unhandled error:', agpRedact(error?.message || error));
  }

  return res.status(500).json({
    error: {
      code: AGP_ERROR_CODES.INTERNAL_ERROR,
      message: 'Unexpected server error',
    },
  });
}
