/**
 * AgriProfit profile service.
 * Purpose: apply role-scoped profile edits and read public profiles, enforcing
 * the PROFILE_CONTRACT editable-field allow-list per role.
 * Inputs: current user document plus a validated patch, or a target user id.
 * Side effects: writes the user document on update; reads on lookup.
 */
import { AgpUser } from '../models/AgpUser.js';
import { agpReputationForUser } from './agpReviewService.js';
import { AgpAppError, AGP_ERROR_CODES, agpValidationProblem } from '../utils/agpErrors.js';

/**
 * Role-specific editable profile fields and their value kinds.
 * hubManager has none: its hub assignment is provisioned by TL.
 */
const AGP_PROFILE_PATCH_FIELDS = {
  farmer: { farmName: 'string', crops: 'stringArray', farmAreaHectares: 'number' },
  wholesaler: {
    organizationName: 'string',
    businessType: 'string',
    receivingAddress: 'text',
  },
  deliveryPartner: { vehicleType: 'string', capacityKg: 'number', serviceArea: 'text' },
  hubManager: {},
  government: {
    organizationName: 'string',
    department: 'string',
    receivingAddress: 'text',
  },
};

const AGP_COMMON_PROFILE_FIELDS = [
  'displayName',
  'phone',
  'avatarUrl',
  'bio',
  'district',
  'state',
];

const AGP_PROFILE_TEXT_MAX = 160;
const AGP_PROFILE_ADDRESS_MAX = 240;
const AGP_PROFILE_MAX_CROPS = 20;

function agpCoerceProfileValue(field, kind, value) {
  const problem = (message) => agpValidationProblem({ [`profile.${field}`]: message });

  if (kind === 'number') {
    const numeric = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numeric) || numeric < 0) {
      throw problem('Must be a number of 0 or more');
    }
    return numeric;
  }

  if (kind === 'stringArray') {
    if (!Array.isArray(value)) {
      throw problem('Must be a list of values');
    }
    if (value.length > AGP_PROFILE_MAX_CROPS) {
      throw problem(`Must contain at most ${AGP_PROFILE_MAX_CROPS} entries`);
    }
    return value.map((entry) => {
      if (typeof entry !== 'string' || !entry.trim()) {
        throw problem('Entries must be non-empty text');
      }
      return entry.trim().slice(0, 60);
    });
  }

  if (typeof value !== 'string') {
    throw problem('Must be text');
  }

  const text = value.trim();
  const max = kind === 'text' ? AGP_PROFILE_ADDRESS_MAX : AGP_PROFILE_TEXT_MAX;
  if (text.length > max) {
    throw problem(`Must be at most ${max} characters`);
  }
  return text;
}

export async function agpUpdateOwnProfile(user, patch) {
  const allowedFields = AGP_PROFILE_PATCH_FIELDS[user.role] || {};
  const changed = [];

  for (const field of AGP_COMMON_PROFILE_FIELDS) {
    if (patch[field] !== undefined) {
      user.set(field, patch[field]);
      changed.push(field);
    }
  }

  if (patch.profile !== undefined) {
    for (const [field, value] of Object.entries(patch.profile)) {
      const kind = allowedFields[field];
      if (!kind) {
        throw agpValidationProblem({
          [`profile.${field}`]: `Not an editable ${user.role} profile field`,
        });
      }
      user.set(`profile.${field}`, agpCoerceProfileValue(field, kind, value));
      changed.push(`profile.${field}`);
    }
  }

  if (changed.length === 0) {
    throw agpValidationProblem({ _: 'Provide at least one field to update' });
  }

  await user.save();
  return user;
}

export async function agpGetPublicProfileById(userId) {
  const user = await AgpUser.findById(userId);
  if (!user || user.isActive === false) {
    throw new AgpAppError(AGP_ERROR_CODES.NOT_FOUND, 'Profile not found', 404);
  }

  // PROFILE_CONTRACT: ratings are aggregated on read, never stored as a
  // client-supplied number. Nothing is saved here.
  const reputation = await agpReputationForUser(user);
  user.ratingAverage = reputation.ratingAverage;
  user.ratingCount = reputation.ratingCount;
  user.completedCount = reputation.completedCount;

  return user;
}
