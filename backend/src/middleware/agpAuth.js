/**
 * AgriProfit authentication middleware.
 * Purpose: verify the bearer access token, then reload the user document so
 * authorization decisions always use the stored role rather than a claim a
 * client could have been issued earlier.
 * Inputs: Authorization header on the request.
 * Side effects: attaches `req.user`; performs one database read.
 */
import { AgpUser } from '../models/AgpUser.js';
import { agpVerifyToken } from '../utils/agpToken.js';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';

function agpUnauthenticated() {
  return new AgpAppError(
    AGP_ERROR_CODES.UNAUTHENTICATED,
    'Authentication required',
    401,
  );
}

export async function agpAuthenticate(req, res, next) {
  try {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw agpUnauthenticated();
    }

    let payload;
    try {
      payload = agpVerifyToken(token);
    } catch {
      throw agpUnauthenticated();
    }

    const user = await AgpUser.findById(payload.sub);
    if (!user || user.isActive === false) {
      throw agpUnauthenticated();
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
