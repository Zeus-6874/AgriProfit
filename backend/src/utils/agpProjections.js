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
 * Public listing shape. `farmer` is the user summary when the query populated
 * farmerId, otherwise null and only farmerId is exposed.
 */
export function agpToListing(listing) {
  const populatedFarmer =
    listing.farmerId && typeof listing.farmerId === 'object' ? listing.farmerId : null;
  const farmer = populatedFarmer ? agpToUserSummary(populatedFarmer) : null;

  return {
    id: agpAsId(listing.id || listing._id),
    farmerId: agpAsId(farmer ? farmer.id : listing.farmerId),
    farmer,
    cropName: listing.cropName,
    category: listing.category,
    batchCode: listing.batchCode,
    qualityGrade: listing.qualityGrade,
    availableKg: listing.availableKg,
    pricePerKgPaise: listing.pricePerKgPaise,
    district: listing.district,
    state: listing.state,
    status: listing.status,
    imageUrl: listing.imageUrl || null,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
  };
}

/**
 * Mandi price row. isSimulated and source travel with every price so the UI can
 * badge demo data instead of implying a live feed.
 */
export function agpToMandiPrice(price) {
  return {
    id: agpAsId(price.id || price._id),
    cropName: price.cropName,
    marketName: price.marketName,
    district: price.district,
    state: price.state,
    pricePerKgPaise: price.pricePerKgPaise,
    observedAt: price.observedAt,
    source: price.source,
    isSimulated: price.isSimulated !== false,
  };
}

/**
 * Location snapshot carried by an order. Coordinates stay null until a client
 * supplies them; the district and state are always present.
 */
function agpToDestination(destination) {
  if (!destination) {
    return null;
  }
  const place = destination.toObject ? destination.toObject() : destination;
  return {
    label: place.label,
    district: place.district,
    state: place.state,
    lat: typeof place.lat === 'number' ? place.lat : null,
    lng: typeof place.lng === 'number' ? place.lng : null,
  };
}

function agpToRouteQuote(quote) {
  if (!quote) {
    return null;
  }
  const value = quote.toObject ? quote.toObject() : quote;
  return {
    routeType: value.routeType,
    hubId: agpAsId(value.hubId),
    distanceKm: value.distanceKm ?? null,
    transportPaise: value.transportPaise ?? 0,
    handlingPaise: value.handlingPaise ?? 0,
    otherPaise: value.otherPaise ?? 0,
    totalCostPaise: value.totalCostPaise ?? 0,
    estimatedMinutes: value.estimatedMinutes ?? null,
    isSimulated: value.isSimulated !== false,
  };
}

const AGP_ORDER_LISTING_SUMMARY = [
  'cropName',
  'category',
  'batchCode',
  'qualityGrade',
  'pricePerKgPaise',
  'district',
  'state',
  'imageUrl',
  'status',
];

/**
 * Order shape. `listing`, `farmer` and `buyer` are summaries when the query
 * populated the reference, otherwise null. Price and total come from the stored
 * snapshot, never from the client.
 */
export function agpToOrder(order) {
  const listingDoc =
    order.listingId && typeof order.listingId === 'object' ? order.listingId : null;
  const farmerDoc =
    order.farmerId && typeof order.farmerId === 'object' ? order.farmerId : null;
  const buyerDoc =
    order.buyerId && typeof order.buyerId === 'object' ? order.buyerId : null;

  const listing = listingDoc ? { id: agpAsId(listingDoc.id || listingDoc._id) } : null;
  if (listing) {
    for (const key of AGP_ORDER_LISTING_SUMMARY) {
      listing[key] = listingDoc[key] ?? null;
    }
  }

  return {
    id: agpAsId(order.id || order._id),
    listingId: agpAsId(listingDoc ? listingDoc.id || listingDoc._id : order.listingId),
    listing,
    farmerId: agpAsId(farmerDoc ? farmerDoc.id || farmerDoc._id : order.farmerId),
    farmer: agpToUserSummary(farmerDoc),
    buyerId: agpAsId(buyerDoc ? buyerDoc.id || buyerDoc._id : order.buyerId),
    buyer: agpToUserSummary(buyerDoc),
    buyerRole: order.buyerRole,
    quantityKg: order.quantityKg,
    pricePerKgPaise: order.pricePerKgPaise,
    totalPaise: order.totalPaise,
    destination: agpToDestination(order.destination),
    status: order.status,
    routeType: order.routeType || null,
    hubId: agpAsId(order.hubId),
    routeQuote: agpToRouteQuote(order.routeQuote),
    settlementStatus: order.settlementStatus,
    sampleId: agpAsId(order.sampleId),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

/**
 * Delivery job shape. `partner` is the assigned partner summary when the query
 * populated partnerId, otherwise null. Pickup and destination are the location
 * snapshots stored on the job, so a partner never sees the buyer's address
 * outside the leg they were assigned.
 */
export function agpToDeliveryJob(job) {
  const partnerDoc =
    job.partnerId && typeof job.partnerId === 'object' ? job.partnerId : null;

  return {
    id: agpAsId(job.id || job._id),
    orderId: agpAsId(job.orderId),
    legType: job.legType,
    pickup: agpToDestination(job.pickup),
    destination: agpToDestination(job.destination),
    quantityKg: job.quantityKg,
    feePaise: job.feePaise,
    partnerId: agpAsId(partnerDoc ? partnerDoc.id || partnerDoc._id : job.partnerId),
    partner: agpToUserSummary(partnerDoc),
    status: job.status,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

/**
 * Review shape. `reviewer` is the summary when the query populated reviewerId;
 * reviewerName and reviewerRole are also flat for the existing review lists.
 */
export function agpToReview(review) {
  const reviewerDoc =
    review.reviewerId && typeof review.reviewerId === 'object' ? review.reviewerId : null;

  return {
    id: agpAsId(review.id || review._id),
    orderId: agpAsId(review.orderId),
    reviewerId: agpAsId(reviewerDoc ? reviewerDoc.id || reviewerDoc._id : review.reviewerId),
    reviewer: agpToUserSummary(reviewerDoc),
    reviewerName: reviewerDoc?.displayName || null,
    reviewerRole: review.reviewerRole || reviewerDoc?.role || null,
    recipientId: agpAsId(review.recipientId),
    contextKey: review.contextKey,
    stars: review.stars,
    comment: review.comment || null,
    createdAt: review.createdAt,
  };
}

/**
 * Public user identity carried inside orders, jobs and review payloads.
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
