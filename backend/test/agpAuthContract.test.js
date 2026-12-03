/**
 * AgriProfit auth and profile contract tests (no database required).
 * Purpose: verify password hashing, token handling, role authorization,
 * profile projections, validation rules and the error envelope without needing
 * a live MongoDB connection.
 * Inputs: none.
 * Side effects: none.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { agpHashPassword, agpVerifyPassword } from '../src/utils/agpPassword.js';
import { agpSignToken, agpVerifyToken } from '../src/utils/agpToken.js';
import {
  agpToPublicProfile,
  agpToPrivateUser,
} from '../src/utils/agpProjections.js';
import {
  agpRegisterSchema,
  agpLoginSchema,
} from '../src/validators/agpAuthValidators.js';
import { agpProfilePatchSchema } from '../src/validators/agpProfileValidators.js';
import { agpRequireRole } from '../src/middleware/agpRequireRole.js';
import { agpErrorHandler } from '../src/middleware/agpErrorHandler.js';
import { agpRegisterUser } from '../src/services/agpAuthService.js';
import { AgpAppError, AGP_ERROR_CODES } from '../src/utils/agpErrors.js';

process.env.NODE_ENV = 'test';
process.env.AGP_JWT_SECRET =
  'agp-test-secret-0123456789abcdefghijklmnopqrstuvwxyz';

const AGP_SAMPLE_FARMER = {
  id: '64b7f0c2f1a2b3c4d5e6f701',
  email: 'ravi.patil@example.com',
  phone: '+919800000001',
  role: 'farmer',
  displayName: 'Ravi Patil',
  district: 'Nashik',
  state: 'Maharashtra',
  bio: 'Onion and tomato farmer.',
  passwordHash: '$2a$10$hash-that-must-never-leak',
  profile: {
    farmName: 'Patil Farms',
    crops: ['Onion', 'Tomato'],
    farmAreaHectares: 3.5,
    receivingAddress: 'Private farm address',
  },
  ratingAverage: null,
  ratingCount: 0,
  completedCount: 0,
  isActive: true,
  createdAt: new Date('2026-12-03T00:00:00.000Z'),
  updatedAt: new Date('2026-12-03T00:00:00.000Z'),
};

const AGP_SAMPLE_WHOLESALER = {
  ...AGP_SAMPLE_FARMER,
  id: '64b7f0c2f1a2b3c4d5e6f702',
  email: 'meera.shah@example.com',
  role: 'wholesaler',
  displayName: 'Meera Shah',
  profile: {
    organizationName: 'Shah Traders',
    businessType: 'Wholesaler',
    receivingAddress: 'Private warehouse address',
  },
};

const AGP_VALID_REGISTER_BODY = {
  email: 'new.farmer@example.com',
  password: 'Password123',
  role: 'farmer',
  displayName: 'New Farmer',
  district: 'Nashik',
  state: 'Maharashtra',
};

function agpFakeResponse() {
  return {
    statusCode: 200,
    body: undefined,
    headersSent: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function agpFakeNext() {
  const record = { calls: 0, error: undefined };
  const next = (error) => {
    record.calls += 1;
    record.error = error;
  };
  next.record = record;
  return next;
}

describe('password hashing', () => {
  test('verifies the correct password', async () => {
    const hash = await agpHashPassword('Password123');
    assert.notEqual(hash, 'Password123');
    assert.equal(await agpVerifyPassword('Password123', hash), true);
  });

  test('rejects a wrong password', async () => {
    const hash = await agpHashPassword('Password123');
    assert.equal(await agpVerifyPassword('WrongPassword', hash), false);
  });

  test('rejects a missing hash instead of throwing', async () => {
    assert.equal(await agpVerifyPassword('Password123', undefined), false);
  });
});

describe('access tokens', () => {
  test('signs and verifies subject and role', () => {
    const token = agpSignToken({ id: AGP_SAMPLE_FARMER.id, role: 'farmer' });
    const payload = agpVerifyToken(token);
    assert.equal(payload.sub, AGP_SAMPLE_FARMER.id);
    assert.equal(payload.role, 'farmer');
  });

  test('rejects a tampered token', () => {
    const token = agpSignToken({ id: AGP_SAMPLE_FARMER.id, role: 'farmer' });
    assert.throws(() => agpVerifyToken(`${token}tampered`));
  });
});

describe('profile projections', () => {
  test('public profile hides password hash, email, phone and address', () => {
    const profile = agpToPublicProfile(AGP_SAMPLE_FARMER);
    assert.equal('passwordHash' in profile, false);
    assert.equal('email' in profile, false);
    assert.equal('phone' in profile, false);
    assert.equal('receivingAddress' in profile.profile, false);
    assert.equal(profile.profile.farmName, 'Patil Farms');
    assert.equal(profile.ratingAverage, null);
    assert.equal(profile.ratingCount, 0);
  });

  test('public wholesaler profile hides the receiving address', () => {
    const profile = agpToPublicProfile(AGP_SAMPLE_WHOLESALER);
    assert.equal(profile.profile.organizationName, 'Shah Traders');
    assert.equal('receivingAddress' in profile.profile, false);
  });

  test('private profile keeps contact fields and drops the hash', () => {
    const user = agpToPrivateUser(AGP_SAMPLE_FARMER);
    assert.equal(user.email, 'ravi.patil@example.com');
    assert.equal(user.phone, '+919800000001');
    assert.equal(user.profile.receivingAddress, 'Private farm address');
    assert.equal('passwordHash' in user, false);
  });
});

describe('request validation', () => {
  test('accepts a valid farmer registration', () => {
    const result = agpRegisterSchema.safeParse(AGP_VALID_REGISTER_BODY);
    assert.equal(result.success, true);
  });

  test('rejects an invalid email', () => {
    const result = agpRegisterSchema.safeParse({
      ...AGP_VALID_REGISTER_BODY,
      email: 'not-an-email',
    });
    assert.equal(result.success, false);
    assert.ok(result.error.issues.some((issue) => issue.path[0] === 'email'));
  });

  test('rejects a short password', () => {
    const result = agpRegisterSchema.safeParse({
      ...AGP_VALID_REGISTER_BODY,
      password: 'short',
    });
    assert.equal(result.success, false);
    assert.ok(result.error.issues.some((issue) => issue.path[0] === 'password'));
  });

  test('rejects an unknown role', () => {
    const result = agpRegisterSchema.safeParse({
      ...AGP_VALID_REGISTER_BODY,
      role: 'admin',
    });
    assert.equal(result.success, false);
  });

  test('rejects client-supplied privileged fields', () => {
    const result = agpRegisterSchema.safeParse({
      ...AGP_VALID_REGISTER_BODY,
      passwordHash: 'injected',
      isActive: false,
    });
    assert.equal(result.success, false);
  });

  test('login requires an email and a password', () => {
    assert.equal(agpLoginSchema.safeParse({ email: 'a@example.com' }).success, false);
    assert.equal(
      agpLoginSchema.safeParse({ email: 'a@example.com', password: 'x' }).success,
      true,
    );
  });

  test('profile patch rejects unknown top-level keys', () => {
    assert.equal(agpProfilePatchSchema.safeParse({ role: 'government' }).success, false);
    assert.equal(agpProfilePatchSchema.safeParse({ bio: 'Hello' }).success, true);
  });
});

describe('role authorization', () => {
  test('blocks a role outside the allow-list with 403', () => {
    const next = agpFakeNext();
    agpRequireRole('wholesaler')({ user: { role: 'farmer' } }, agpFakeResponse(), next);
    assert.equal(next.record.calls, 1);
    assert.equal(next.record.error.status, 403);
    assert.equal(next.record.error.code, AGP_ERROR_CODES.FORBIDDEN);
  });

  test('passes an allowed role through', () => {
    const next = agpFakeNext();
    agpRequireRole('wholesaler', 'government')(
      { user: { role: 'government' } },
      agpFakeResponse(),
      next,
    );
    assert.equal(next.record.calls, 1);
    assert.equal(next.record.error, undefined);
  });

  test('rejects an unauthenticated request with 401', () => {
    const next = agpFakeNext();
    agpRequireRole('farmer')({}, agpFakeResponse(), next);
    assert.equal(next.record.error.status, 401);
  });
});

describe('privileged registration', () => {
  test('government cannot self-register', async () => {
    await assert.rejects(
      () =>
        agpRegisterUser({
          ...AGP_VALID_REGISTER_BODY,
          email: 'office@example.com',
          role: 'government',
        }),
      (error) =>
        error instanceof AgpAppError &&
        error.status === 403 &&
        error.code === AGP_ERROR_CODES.FORBIDDEN,
    );
  });

  test('hubManager cannot self-register', async () => {
    await assert.rejects(
      () =>
        agpRegisterUser({
          ...AGP_VALID_REGISTER_BODY,
          email: 'hub@example.com',
          role: 'hubManager',
        }),
      (error) => error instanceof AgpAppError && error.status === 403,
    );
  });
});

describe('error envelope', () => {
  test('renders a known error with its status and code', () => {
    const res = agpFakeResponse();
    agpErrorHandler(
      new AgpAppError(AGP_ERROR_CODES.FORBIDDEN, 'Nope', 403),
      {},
      res,
      () => {},
    );
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { error: { code: 'FORBIDDEN', message: 'Nope' } });
  });

  test('includes per-field messages for validation errors', () => {
    const res = agpFakeResponse();
    const error = new AgpAppError(
      AGP_ERROR_CODES.VALIDATION_ERROR,
      'Request validation failed',
      400,
      { email: 'Enter a valid email address' },
    );
    agpErrorHandler(error, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.error.fields.email, 'Enter a valid email address');
  });

  test('hides internals for an unexpected error', () => {
    const res = agpFakeResponse();
    agpErrorHandler(new Error('mongodb+srv://user:secret@cluster/db'), {}, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.error.code, 'INTERNAL_ERROR');
    assert.equal(res.body.error.message, 'Unexpected server error');
    assert.equal(JSON.stringify(res.body).includes('secret'), false);
  });
});
