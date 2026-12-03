/**
 * AgriProfit request validation middleware.
 * Purpose: validate and normalise `req.body` with a zod schema, producing the
 * API_CONTRACT per-field validation payload.
 * Inputs: a zod schema.
 * Side effects: replaces req.body with parsed data or calls next with a 400.
 */
import { agpValidationProblem } from '../utils/agpErrors.js';

export function agpValidate(schema) {
  return function agpValidateBody(req, res, next) {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        const key = issue.path.length ? issue.path.join('.') : '_';
        if (!fields[key]) {
          fields[key] = issue.message;
        }
      }
      return next(agpValidationProblem(fields));
    }

    req.body = result.data;
    return next();
  };
}
