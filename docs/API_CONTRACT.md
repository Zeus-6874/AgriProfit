# API contract

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

Base `/api`. JSON success `{ "data": ... }`; list `{ "data": [...], "meta": { "page":1,"limit":20,"total":0 } }`; failure `{ "error": { "code":"VALIDATION_ERROR","message":"...","fields":{} } }`. HTTP 200 read/update, 201 create, 400 invalid, 401 unauthenticated, 403 forbidden, 404 missing, 409 conflict, 500 sanitized. JSON IDs strings, dates ISO UTC; amounts paise, kg integer. All endpoints authenticated except health, register, login. Proposed bearer access token held in memory; password hashed with bcrypt; no tokens in URLs or logs. Reload may require login; no refresh flow required. Use rate limits on auth and writes. All list endpoints page/limit (max 50), relevant status/crop/category filters. Server scopes private reads to participant.

| Method/path | Actor | Body or query → data |
|---|---|---|
| GET /health | public | → {status, database} (no secrets) |
| POST /auth/register | public | email,password,role,displayName,district,state → {user,token} (three primary roles only) |
| POST /auth/login | public | email,password → {user,token} |
| GET /auth/me | any | → private user |
| PATCH /profiles/me | any | allowed common fields and profile object → private user |
| GET /profiles/:id | any | → public profile per PROFILE_CONTRACT |
| GET /listings | any | cropName,category,district,page,limit → listing[] |
| POST /listings | farmer | cropName,category,batchCode,qualityGrade,availableKg,pricePerKgPaise,district,state,imageUrl? → listing |
| PATCH /listings/:id | owner farmer | allowed fields, no reserved quantity tampering → listing |
| GET /listings/:id | any | → listing |
| GET /mandi-prices | any | cropName,state → price[] with source, observedAt,isSimulated |
| POST /optimizer/profit | farmer | listingId,quantityKg → {options,recommendedOptionId,isSimulated} |
| POST /optimizer/routes | farmer/buyer | listingId,quantityKg,destination → {options,recommendedOptionId,isSimulated} |
| POST /orders | wholesaler/government | listingId,quantityKg,destination,sampleId? → order |
| GET /orders | farmer/buyer | status → own order[] |
| GET /orders/:id | participants | → order with relevant jobs |
| POST /orders/:id/confirm | owner farmer | {} → order with routeQuote |
| POST /orders/:id/reject | owner farmer | {} → order |
| POST /orders/:id/cancel | owner buyer | {} → pending order cancelled |
| POST /orders/:id/complete | owner buyer | {} → completed order with simulated settlement |
| GET /delivery-jobs | deliveryPartner | status=available or mine=true → eligible jobs / own jobs |
| POST /delivery-jobs/:id/accept | deliveryPartner | {} → job |
| POST /delivery-jobs/:id/status | assigned partner | status (pickedUp/delivered) → job |
| GET /hubs | any | → active hubs |
| GET /hub/inventory | hubManager | → assigned inventory[] |
| GET /hub/incoming | hubManager | → assigned incoming first-mile jobs |
| POST /hub/receive | hubManager | orderId,quantityKg,qualityStatus → inventory |
| POST /hub/dispatch | hubManager | orderId → inventory and lastMile job |
| POST /samples | buyer | listingId,note? → sample |
| GET /samples | buyer/farmer | → own sample[] |
| POST /samples/:id/status | participants | status → sample (role transitions per ORDER_FLOW) |
| POST /reviews | participants | orderId,recipientId,contextKey,stars,comment? → review |
| GET /profiles/:id/reviews | any | → sanitized review[] |
| GET /requirements | any | → open requirement[] |
| POST /requirements | government | cropName,quantityKg,district,deadline → requirement |
| GET /analytics/government | government | → {completedOrders,totalVolumeKg,totalTradePaise,procurementPaise,byCrop,byDistrict,isSimulated} |

List/item entity shapes follow DATABASE_SCHEMA, excluding sensitive data; user shapes follow PROFILE_CONTRACT. `options` array: {id,label,routeType,hubId,grossPaise,totalCostPaise,netPaise,estimatedMinutes,feasible,reason,isSimulated}. Analytics byCrop/byDistrict entries {label,volumeKg,tradePaise}. `recommendedOptionId` null if none feasible. Farmer optimizer can compare mandi estimates with marketplace options; no sale execution implied by a quote. Server computes quote again on confirm. Proposed contract requires TL approval before dependent UI development.

## Frontend integration (DEV1), verified 2026-12-03

Production base URL: `https://agriprofit.vercel.app/api`. Local base URL: `http://localhost:5000/api`. Build the client with a relative base (`/api`) so one build works on both; no `VITE_` secret is ever needed.

Auth flow: `POST /auth/register` or `POST /auth/login` → `data.token` plus `data.user` (private shape). Send `Authorization: Bearer <token>` on every other call. Keep the token in memory (or sessionStorage at most); there is no refresh flow, so a 401 means send the user back to `/login`. Load the session on boot with `GET /auth/me`, which returns the same private user shape.

Verified live responses: login 200 for all five seeded roles; `/auth/me` 200 with no `passwordHash`; `PATCH /profiles/me` 200 and persisted; `GET /profiles/:id` 200 public shape with no email, phone or address; privileged registration 403; duplicate email 409; missing or bad token 401. Errors are always `{ "error": { "code", "message", "fields"? } }` — branch on `code`, not on message text. `fields` keys match request body keys for `VALIDATION_ERROR`.

### T4 additions (listings, mandi prices), verified 2026-12-03

`GET /listings` and `GET /mandi-prices` return the list envelope `{ "data": [...], "meta": { "page", "limit", "total", "isSimulated"? } }`. Listings default to `status=active`; a farmer may pass `mine=true` to see their own listings in every status (403 for other roles) and `status` to narrow. `cropName` and `district` match case-insensitively and exactly; `limit` is capped at 50.

Listing item: `{id, farmerId, farmer, cropName, category, batchCode, qualityGrade, availableKg, pricePerKgPaise, district, state, status, imageUrl, createdAt, updatedAt}`. `farmer` is `{id, role, displayName, avatarUrl, district, state}`. `batchCode` is normalised to upper case, unique per farmer (409 `CONFLICT` on reuse) and immutable after creation; a patch may change crop, category, grade, quantity, price, place, image and `status`.

Categories: `vegetables`, `fruits`, `grains`, `pulses`, `oilseeds`, `spices`, `other`. Grades: `A`, `B`, `C`. Quantities are whole kg, prices whole paise per kg.

No live mandi feed is connected. Every price row carries `source` and `isSimulated`, and `meta.isSimulated` is true when the whole page is simulated — render the badge from that flag, never as live data. Seed with `npm --prefix backend run seed:mandi` (24 rows, three Maharashtra markets, eight crops).

### T4 orders (atomic reservation), verified 2026-12-03

`POST /orders` (wholesaler or government) → 201 with the order. Body: `{listingId, quantityKg, destination:{label,district,state,lat?,lng?}, sampleId?}`. Nothing else is accepted: `pricePerKgPaise`, `totalPaise`, `farmerId`, `buyerId` and `status` are derived server-side (`totalPaise = quantityKg × listing price at creation`). Quantities are whole kg.

Reservation is atomic: a single conditional `findOneAndUpdate` decrements `listing.availableKg` only when `availableKg >= quantityKg` and the listing is `active`. Two buyers racing for the same stock therefore cannot both succeed — the loser gets `409 CONFLICT` with `Only <n> kg is available on this listing`. If the order write itself fails, the reservation is returned before the error propagates. Ordering your own listing is `403`.

`GET /orders` returns only the caller's own orders: a farmer sees orders placed on their listings, a wholesaler or government account sees the orders it placed; other roles get `403`. Filter with `status`, page with `page`/`limit`.

`GET /orders/:id` is readable by the farmer and the buyer on that order only.

Transitions are `POST` with an empty body; the new status comes from the action, never from the client:

| Route | Who | From → to | Stock |
|---|---|---|---|
| `/orders/:id/confirm` | owner farmer | pending → confirmed | stays reserved |
| `/orders/:id/reject` | owner farmer | pending → rejected | restored once |
| `/orders/:id/cancel` | owner buyer | pending → cancelled | restored once |
| `/orders/:id/complete` | owner buyer | delivered → completed | not decremented again |

`complete` sets `settlementStatus: "simulated"` — no real payment. It requires `delivered`, which the delivery-job flow sets; until jobs ship, an order cannot be completed through the API. A wrong party gets `403`, a wrong status `409`, and a repeat of a successful transition `409` without touching stock again (the transition itself is conditional, so restore happens exactly once).

Order item: `{id, listingId, listing, farmerId, farmer, buyerId, buyer, buyerRole, quantityKg, pricePerKgPaise, totalPaise, destination:{label,district,state,lat,lng}, status, routeType, hubId, routeQuote, settlementStatus, sampleId, createdAt, updatedAt}`. `listing` is `{id, cropName, category, batchCode, qualityGrade, pricePerKgPaise, district, state, imageUrl, status}`; `farmer` and `buyer` use the same user summary as listings. `routeType`, `hubId` and `routeQuote` stay `null` until the optimizer picks a route at confirmation. Statuses: `pending`, `confirmed`, `inTransit`, `delivered`, `completed`, `rejected`, `cancelled`.

Multiple orders may reserve parts of one batch; `availableKg` is the truthful remaining stock. A farmer patch can still set `availableKg` directly, so the marketplace should treat `availableKg === 0` as sold out.

### T4 delivery jobs (direct leg), verified 2026-12-03

Confirming an order now creates its transport leg and a route quote, so an order can travel
`pending → confirmed → inTransit → delivered → completed` through the API.

`POST /orders/:id/confirm` (owner farmer) creates exactly one `legType: "direct"` job with status `available`, and sets `routeType: "direct"` plus `routeQuote`. Hub legs (`firstMile`/`lastMile`) are not built yet. If the leg cannot be created the order returns to `pending` rather than sitting confirmed with nothing to deliver it.

`routeQuote` = `{routeType:"direct", hubId:null, distanceKm:null, transportPaise, handlingPaise:0, otherPaise:0, totalCostPaise, estimatedMinutes:null, isSimulated:true}`. The fee is a **simulated** estimate — flat ₹50 pickup plus ₹2/kg — because no distance matrix or freight rate is connected. Render it as an estimate, not a live quote.

All delivery routes are `deliveryPartner` only (403 for every other role):

| Endpoint | Body | Result |
|---|---|---|
| `GET /delivery-jobs` | — | open legs the partner can carry |
| `GET /delivery-jobs?mine=true&status=` | — | legs assigned to the caller |
| `POST /delivery-jobs/:id/accept` | `{}` | `available → accepted` |
| `POST /delivery-jobs/:id/status` | `{status:"pickedUp"}` | `accepted → pickedUp`, order becomes `inTransit` |
| `POST /delivery-jobs/:id/status` | `{status:"delivered"}` | `pickedUp → delivered`, order becomes `delivered` |

- `GET /delivery-jobs` returns `status=available`, unassigned legs only, and hides legs heavier than the caller's declared `profile.capacityKg` (an undeclared capacity is not enforced). `mine=true` returns the caller's own legs in every status.
- Acceptance is atomic: one conditional write requires `status:"available"` and `partnerId:null`. A second partner gets `409 CONFLICT` (`Another partner accepted this job first`), and a repeat accept gets `409`.
- A leg above the partner's declared capacity → `400 VALIDATION_ERROR` (`This leg is 600 kg, above your declared capacity of 100 kg`).
- Only the assigned partner may advance a job (`403` otherwise); skipping a step, or repeating one, is `409`. The write is conditional, so a duplicate tap cannot apply twice.
- Settlement is still simulated: completion sets `settlementStatus: "simulated"`. No payment is ever taken.

Job item: `{id, orderId, legType, pickup:{label,district,state,lat,lng}, destination:{label,district,state,lat,lng}, quantityKg, feePaise, partnerId, partner, status, createdAt, updatedAt}`. `partner` is `{id, role, displayName, avatarUrl, district, state}` or `null` while unassigned. `pickup.label` is `Farm gate, <district>`. There is no `cropName` or `distanceKm` on a job yet.

### T4 optimizer (profit and route comparison), verified 2026-12-03

`POST /optimizer/routes` — `{listingId, quantityKg, destination:{district, state, label?}}` (any authenticated role).
`POST /optimizer/profit` — `{listingId, quantityKg}`; the destination is assumed to be the listing's own district and the response says `destinationAssumed: true`.

Both return `{data: {listingId, cropName, batchCode, quantityKg, pricePerKgPaise, destination, options[], recommendedOptionId, isSimulated, tariff, note}}`.

Option shape (matches the frontend component):
`{id, label, routeType:"direct"|"hub", hubId, hubName, distanceKm, pricePerKgPaise, quantityKg, grossPaise, transportPaise, handlingPaise, otherPaise, totalCostPaise, netPaise, estimatedMinutes, feasible, reason, isSimulated}`.

- `netPaise = grossPaise − totalCostPaise`; `grossPaise = quantityKg × pricePerKgPaise`. All money is integer paise and some fields are `null` (no distance matrix): `distanceKm` and `estimatedMinutes` are `null`, so show an estimate label rather than a road distance or ETA.
- Tariff is explicitly configured and returned in `tariff`: direct = ₹50 base + ₹2/kg; hub = two legs at ₹50 base + ₹1.20/kg plus hub handling (`handlingFeePaise` per kg from the hub row + ₹0.40/kg). Every option has `isSimulated: true`. No live freight rate, distance or mandi feed is used, and a quote never executes a sale.
- Ordering: feasible options first, then `netPaise` descending, then `estimatedMinutes` ascending, then `id`. `recommendedOptionId` is `null` when nothing is feasible.
- Hub options are priced but always `feasible: false` with the reason `Hub receipt and dispatch are not available yet, so this route cannot be booked.` — the comparison is visible, no order can be stranded on a leg nothing can accept.
- Hubs come from the `hubs` collection (`npm --prefix backend run seed:hubs` creates two fictional Maharashtra hubs). With no active hub, only the direct option is returned; nothing is invented.

`POST /orders/:id/confirm` now runs this engine on the order and books the recommended option: `routeType` and `routeQuote` come from the option and the delivery leg's `feePaise` is the option's `transportPaise`. If no option is feasible the order is put back to `pending` with `409 CONFLICT` (`No feasible delivery route for this order, so it stays pending`). The quote and the leg fee therefore always agree.

### Stabilization (audit fixes), verified 2026-12-03

- `PATCH /listings/:id` refuses `availableKg` with `409 CONFLICT` while the listing has any `pending`, `confirmed`, `inTransit` or `delivered` order, because those kilograms are already reserved. Other fields (price, grade, place, image, `status`) stay editable. Once every order on the batch is terminal the quantity is editable again.
- `GET /health` now reconnects instead of reusing a dead cached connection: the cached attempt is cleared on `disconnected`/`close` and whenever the socket is not ready, so a dropped Atlas socket recovers on the next request rather than reporting `down` indefinitely.
- Frontend: only endpoints that are genuinely unbuilt may fall back to demo data. `/orders`, `/orders/:id`, `/delivery-jobs`, `/optimizer/routes` and `/optimizer/profit` now surface a real 404 instead of rendering mock records, so a missing or foreign order shows an error, not invented data.
