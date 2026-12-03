/**
 * AgriProfit authentication service.
 * Purpose: registration, login and user lookup, keeping rule enforcement out
 * of controllers. Privileged roles are refused before any database write.
 * Inputs: validated payloads from controllers.
 * Side effects: writes users, reads users, signs tokens.
 */
import { AgpUser, AGP_SELF_REGISTER_ROLES } from '../models/AgpUser.js';
import { agpHashPassword, agpVerifyPassword } from '../utils/agpPassword.js';
import { agpSignToken } from '../utils/agpToken.js';
import { AgpAppError, AGP_ERROR_CODES } from '../utils/agpErrors.js';

function agpEmailTaken() {
  return new AgpAppError(
    AGP_ERROR_CODES.EMAIL_TAKEN,
    'An account with this email already exists',
    409,
  );
}

const AGP_INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export async function agpRegisterUser(payload) {
  if (!AGP_SELF_REGISTER_ROLES.includes(payload.role)) {
    throw new AgpAppError(
      AGP_ERROR_CODES.FORBIDDEN,
      'This role is provisioned by an administrator and cannot self-register',
      403,
    );
  }

  const passwordHash = await agpHashPassword(payload.password);

  try {
    const user = await AgpUser.create({
      email: payload.email.toLowerCase(),
      passwordHash,
      role: payload.role,
      displayName: payload.displayName,
      district: payload.district,
      state: payload.state,
      profile: {},
    });

    return { user, token: agpSignToken(user) };
  } catch (error) {
    if (error && error.code === 11000) {
      throw agpEmailTaken();
    }
    throw error;
  }
}

export async function agpLoginUser({ email, password }) {
  const invalidCredentials = new AgpAppError(
    AGP_ERROR_CODES.INVALID_CREDENTIALS,
    AGP_INVALID_CREDENTIALS_MESSAGE,
    401,
  );

  const user = await AgpUser.findOne({ email: String(email).toLowerCase() }).select(
    '+passwordHash',
  );

  if (!user || user.isActive === false) {
    throw invalidCredentials;
  }

  const matches = await agpVerifyPassword(password, user.passwordHash);
  if (!matches) {
    throw invalidCredentials;
  }

  return { user, token: agpSignToken(user) };
}

export async function agpFindUserById(userId) {
  const user = await AgpUser.findById(userId);
  if (!user) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'User not found', 404);
  }
  return user;
}
