/**
 * AgriProfit profile projections.
 * Purpose: convert a user document into the public profile shape or the
 * private self shape defined by PROFILE_CONTRACT. Keeps passwordHash, email,
 * phone and receiving addresses out of public responses.
 * Inputs: user document or plain object.
 * Side effects: none.
 */

/**
 * Role-specific profile fields that are safe to publish.
 * hubManager exposes nothing role-specific: hubId stays operational.
 */
export const AGP_PUBLIC_PROFILE_FIELDS = {
  farmer: ['farmName', 'crops', 'farmAreaHectares'],
  wholesaler: ['organizationName', 'businessType'],
  deliveryPartner: ['vehicleType', 'capacityKg', 'serviceArea'],
  hubManager: [],
  government: ['organizationName', 'department'],
};

function agpAsId(value) {
  return value ? String(value) : null;
}

function agpPickProfile(profile, keys) {
  const picked = {};
  if (!profile) {
    return picked;
  }
  for (const key of keys) {
    const value = profile[key];
    if (value !== undefined && value !== null) {
      picked[key] = value;
    }
  }
  return picked;
}

function agpReputation(user) {
  return {
    ratingAverage: typeof user.ratingAverage === 'number' ? user.ratingAverage : null,
    ratingCount: user.ratingCount || 0,
    completedCount: user.completedCount || 0,
  };
}

export function agpToPublicProfile(user) {
  const keys = AGP_PUBLIC_PROFILE_FIELDS[user.role] || [];
  return {
    id: agpAsId(user.id || user._id),
    role: user.role,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl || null,
    district: user.district,
    state: user.state,
    bio: user.bio || null,
    profile: agpPickProfile(user.profile, keys),
    ...agpReputation(user),
    createdAt: user.createdAt,
  };
}

export function agpToPrivateUser(user) {
  const keys = AGP_PUBLIC_PROFILE_FIELDS[user.role] || [];
  const profile = agpPickProfile(user.profile, keys);
  if (user.profile) {
    if (user.profile.receivingAddress) {
      profile.receivingAddress = user.profile.receivingAddress;
    }
    if (user.role === 'hubManager' && user.profile.hubId) {
      profile.hubId = agpAsId(user.profile.hubId);
    }
  }
  return {
    id: agpAsId(user.id || user._id),
    email: user.email,
    phone: user.phone || null,
    role: user.role,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl || null,
    district: user.district,
    state: user.state,
    bio: user.bio || null,
    profile,
    isActive: user.isActive !== false,
    ...agpReputation(user),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Public user identity carried inside orders, jobs and review payloads later.
 */
export function agpToUserSummary(user) {
  if (!user) {
    return null;
  }
  return {
    id: agpAsId(user.id || user._id),
    role: user.role,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl || null,
    district: user.district,
    state: user.state,
  };
}
