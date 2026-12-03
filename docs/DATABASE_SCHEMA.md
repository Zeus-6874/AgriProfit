# Database schema

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

Proposed canonical MongoDB collections; ObjectId references serialized as string `id` in API. UTC ISO dates over wire. All collections createdAt/updatedAt. Currency INR integer paise (suffix Paise), weight kg positive integer for MVP, distance km decimal. No client-supplied totals. Mongoose timestamps; validate enums and ownership. `users.email` normalized unique.

| Collection | Required fields (besides id/timestamps) |
|---|---|
| users | email, passwordHash, role, displayName, district, state; optional phone, avatarUrl, bio, profile (role-specific fields per PROFILE_CONTRACT.md), isActive |
| listings | farmerId, cropName, category, batchCode, qualityGrade, availableKg, pricePerKgPaise, district, state, status (active/closed), optional imageUrl |
| orders | listingId, farmerId, buyerId, buyerRole, quantityKg, pricePerKgPaise, totalPaise, destination, status, routeType (direct/hub/null), hubId (nullable), routeQuote (nullable), settlementStatus (pending/simulated), optional sampleId |
| deliveryjobs | orderId, legType (direct/firstMile/lastMile), pickup, destination, quantityKg, feePaise, partnerId (nullable), status |
| hubs | name, district, state, location, capacityKg, handlingFeePaise, isActive |
| inventory | hubId, orderId, listingId, batchCode, quantityKg, qualityStatus (accepted/rejected), status (received/dispatched/blocked) |
| reviews | orderId, reviewerId, recipientId, contextKey (order or job ID), stars, comment |
| samples | listingId, farmerId, buyerId, batchCode, status, optional note |
| requirements | governmentId, cropName, quantityKg, district, deadline, status (open/closed) |
| mandiprices | cropName, marketName, district, state, pricePerKgPaise, observedAt, source, isSimulated |

Location snapshots: {label,district,state,lat?,lng?}; exact addresses private. Quote: {routeType,hubId,distanceKm,transportPaise,handlingPaise,otherPaise,totalCostPaise,estimatedMinutes,isSimulated}. `profile` is nested role-specific object; common profile fields top-level. Unique indexes: listings farmerId+batchCode, deliveryjobs orderId+legType, inventory hubId+orderId, reviews orderId+reviewerId+recipientId+contextKey. Additional indexes listings cropName/status, orders farmerId/status and buyerId/status, jobs status/partnerId, reviews recipientId, mandiprices cropName/observedAt. Atomic conditional writes prevent oversell/double acceptance; order+reservation and hub dispatch+job creation need transaction. Aggregate ratings on read; never accept ratingAverage from clients. Seed fictional data with stable logical IDs; actual ObjectIds generated. Do not seed production without approval.
