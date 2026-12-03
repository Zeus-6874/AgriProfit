# Profiles and permissions

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

All five roles have dashboard, profile view/edit and logout. Public profile is a minimal reputation card; private contact, exact address and sensitive identity data are restricted to owner and authorized transaction parties where necessary. No Aadhaar, bank details or real government identity documents in demo.

| Role value | Editable profile fields | Dashboard and capabilities |
|---|---|---|
| farmer | displayName, avatarUrl, district, state, bio, farmName, crops, farmAreaHectares | Listings, prices, optimizer, incoming orders, samples, earnings, reviews |
| wholesaler | displayName, avatarUrl, district, state, bio, organizationName, businessType, receivingAddress | Marketplace, samples, orders, reviews, spending |
| deliveryPartner | displayName, avatarUrl, district, state, bio, vehicleType, capacityKg, serviceArea | Available jobs, accepted jobs, status, earnings, reviews |
| hubManager | displayName, avatarUrl, district, state, bio, hubId | Assigned hub inventory, verify receipts, dispatch |
| government | displayName, avatarUrl, district, state, bio, organizationName, department, receivingAddress | Procurement, requirements, expenditure, aggregate analytics |

Common private fields: email, phone, createdAt; email change excluded from MVP. Public: id, role, displayName, avatarUrl, district, state, bio, role-specific non-sensitive business/farm/vehicle details, ratingAverage (null if none), ratingCount, completedCount. Never return passwordHash or exact private address in public response. Hub manager and government accounts are seeded/provisioned by TL; no self-registration with privileged role. Other three roles can register. No role switching or escalation from profile form. Government procurement and analytics permissions checked server-side. Seed five fictional profiles; no real PII. Profile completion not a separate role; require valid vehicle capacity before accepting a job and receiving address before ordering.

Rating graph: farmer ↔ buyer (wholesaler or government), farmer ↔ first-mile/direct delivery partner, buyer ↔ last-mile/direct partner. If two delivery legs exist, rate only participants actually interacted with; no invented interactions. Hub manager has profile but no rating requirement. Verified completed transactions only; 1–5 integer stars, optional comment <=500 chars, one review per order/reviewer/recipient/job context. Show average and count; no ratings = Not yet rated. Role-specific prompts: quality/quantity/readiness for farmer; payment/receiving readiness for buyer (payment simulated); punctuality/handling for delivery partner. Use one overall score in MVP, criteria are guidance only.
