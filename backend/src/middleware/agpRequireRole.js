/**
 * AgriProfit role authorization middleware.
 * Purpose: restrict a route to an explicit allow-list of roles. Runs after
 * agpAuthenticate, which has already loaded the authoritative role.
 * Inputs: allowed role names.
 * Side effects: calls next with a 403 error when the role is not allowed.
 */
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';

export function agpRequireRole(...allowedRoles) {
  return function agpRoleGuard(req, res, next) {
    if (!req.user) {
      return next(
        new AgpAppError(
          AGP_ERROR_CODES.UNAUTHENTICATED,
          'Authentication required',
          401,
        ),
      );
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AgpAppError(
          AGP_ERROR_CODES.FORBIDDEN,
          'Your role cannot access this resource',
          403,
        ),
      );
    }
    return next();
  };
}
