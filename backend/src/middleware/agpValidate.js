/**
 * AgriProfit request validation middleware.
 * Purpose: validate and normalise `req.body` with a zod schema, producing the
 * API_CONTRACT per-field validation payload.
 * Inputs: a zod schema.
 * Side effects: replaces req.body with parsed data or calls next with a 400.
 */
import { agpValidationProblem } from '../utils/agpErrors.js';

function agpFieldProblems(error) {
  const fields = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.join('.') : '_';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export function agpValidate(schema) {
  return function agpValidateBody(req, res, next) {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      return next(agpValidationProblem(agpFieldProblems(result.error)));
    }

    req.body = result.data;
    return next();
  };
}

/**
 * Validate and normalise the query string. Unknown keys are stripped by the
 * schema, so cache-busting parameters never fail an otherwise valid read.
 */
export function agpValidateQuery(schema) {
  return function agpValidateQueryString(req, res, next) {
    const result = schema.safeParse(req.query ?? {});

    if (!result.success) {
      return next(agpValidationProblem(agpFieldProblems(result.error)));
    }

    req.query = result.data;
    return next();
  };
}
