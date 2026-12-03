/**
 * AgriProfit demo account definitions.
 * Purpose: one fictional account per role, shared by the seed script and the
 * database smoke test so they cannot drift apart.
 * All identities are fictional and use example.com addresses. No real PII.
 * Inputs: none.
 * Side effects: none.
 */

export const AGP_SEED_PASSWORD_FALLBACK = 'AgriProfit@2026';

export const AGP_SEED_ACCOUNTS = [
  {
    email: 'ravi.patil@example.com',
    role: 'farmer',
    displayName: 'Ravi Patil',
    district: 'Nashik',
    state: 'Maharashtra',
    bio: 'Onion and tomato farmer supplying wholesale buyers.',
    profile: {
      farmName: 'Patil Farms',
      crops: ['Onion', 'Tomato'],
      farmAreaHectares: 3.5,
    },
  },
  {
    email: 'meera.shah@example.com',
    role: 'wholesaler',
    displayName: 'Meera Shah',
    district: 'Pune',
    state: 'Maharashtra',
    bio: 'Bulk buyer for regional retail chains.',
    profile: {
      organizationName: 'Shah Traders',
      businessType: 'Wholesaler',
      receivingAddress: 'Market Yard, Gultekdi, Pune',
    },
  },
  {
    email: 'suresh.yadav@example.com',
    role: 'deliveryPartner',
    displayName: 'Suresh Yadav',
    district: 'Nagpur',
    state: 'Maharashtra',
    bio: 'Independent transport partner covering the Nashik to Pune corridor.',
    profile: {
      vehicleType: 'Tempo',
      capacityKg: 1500,
      serviceArea: 'Nashik to Pune',
    },
  },
  {
    email: 'anita.deshmukh@example.com',
    role: 'hubManager',
    displayName: 'Anita Deshmukh',
    district: 'Nashik',
    state: 'Maharashtra',
    bio: 'Operates the demonstration aggregation hub.',
    profile: {},
  },
  {
    email: 'procurement.nashik@example.com',
    role: 'government',
    displayName: 'Nashik District Procurement Cell',
    district: 'Nashik',
    state: 'Maharashtra',
    bio: 'Illustrative district procurement account for the demonstration.',
    profile: {
      organizationName: 'District Agriculture Office',
      department: 'Procurement',
      receivingAddress: 'District Agriculture Office, Nashik',
    },
  },
];
