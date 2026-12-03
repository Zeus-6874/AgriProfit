# TL progress — Team leader

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

Branch: tl. Assignment: Backend/API/Atlas/optimizer/deploy; approve all shared docs and resolve contracts; provision five fictional accounts; run P0 and deploy.
Status: T1 code complete and partially verified. Every 30 minutes and after each task record time IST, task ID, status, changed paths, commit, tests actually run/results, pending registry rows, blockers/owner, next action. Escalate after five minutes. No completed work asserted.

## Status log

| Time IST | Task | Status | Changed paths | Tests actually run | Result |
|---|---|---|---|---|---|
| 12:55 | T1 | Implemented, verified without database | `backend/src/**`, `backend/test/**`, `backend/package.json`, `backend/.env.example`, `api/index.js`, `vercel.json`, root `package.json`, `.gitignore` | `npm --prefix backend test` | 24 passed, 0 failed, 1 suite skipped (`MONGODB_URI` not configured) |
| 12:55 | T1 | HTTP layer exercised on a loopback listener | — | `GET /api/health`, `GET /api/auth/me`, `POST /api/auth/register` (invalid), `GET /api/nope` | 503 `{status:degraded,database:down}`; 401 `UNAUTHENTICATED`; 400 `VALIDATION_ERROR` with per-field messages; 404 `NOT_FOUND` |
| 12:55 | T1 | Dependency install | `package-lock.json` | `npm install -w backend` | 109 packages, 0 native builds |

### Pending registry entries
All T1 identifiers were submitted in `docs/IDENTIFIER_REGISTRY.md` under the "T1 backend foundation" section.

### Blockers
- `MONGODB_URI` is empty in `backend/.env`. The five demo accounts cannot be seeded, so five-role login and the database smoke suite remain **not verified**. Owner: TL (human).
- Seeded-account login, `/api/auth/me` with a real token, profile patch persistence and duplicate-email 409 cannot be evidenced until the database exists.
- Vercel deployment not attempted; `/api/health` is unverified on a deployed URL.

### Next action
Seed the five fictional accounts once `MONGODB_URI` is present, run the database smoke suite, then deploy and verify `/api/health` before starting T4.

## T1 verification against Atlas (2026-12-03, 13:05 IST)

`MONGODB_URI` supplied by TL and configured locally. Real results, nothing inferred:

| Check | Method | Result |
|---|---|---|
| Seed five accounts | `npm --prefix backend run seed` | exit 0, one account per role written |
| Full suite | `npm --prefix backend test` | 30 passed, 0 failed, 0 skipped, exit 0 |
| Health | `GET /api/health` | 200 `{status:"ok", database:"up"}` |
| Five roles log in | `POST /api/auth/login` per seeded account | 200, role matches, 3-part token for each |
| Private self | `GET /api/auth/me` (farmer token) | 200, email present, no passwordHash |
| Public profile | `GET /api/profiles/:id` (wholesaler token) | 200, `farmName` present, no email/phone/receivingAddress |
| Profile edit | `PATCH /api/profiles/me` then re-read | 200, bio persisted across requests |
| Privileged registration | `POST /api/auth/register` role=government | 403 FORBIDDEN, no account created |
| Duplicate email | `POST /api/auth/register` on seeded email | 409 EMAIL_TAKEN |

Observed once: a `MongooseServerSelectionError` (`ReplicaSetNoPrimary`, Atlas suggests checking the IP access list) when the test suite and a verification script connected at the same moment. Passed unchanged on rerun. Treat the cluster connection as occasionally flaky under concurrent clients, not as a code defect.

### Remaining blockers
- Vercel project not created; `MONGODB_URI` and `AGP_JWT_SECRET` are not set as deployment environment variables. No deployment attempted, so `/api/health` is unverified on a deployed URL.
- `tl` is not pushed; `origin` now points at GitHub and the branch is local only.

### Next action
Create/link the Vercel project, set the two server-only variables, deploy, then verify `/api/health`, login and a persisted write on the deployed URL before starting T4.

## First deployment (2026-12-03, 13:20 IST)

| Item | Value |
|---|---|
| Project | `zeus-6874s-projects/agriprofit` (`prj_UkXDxU8KZLYyrAdMdZlEvcsuljHu`) |
| Production | https://agriprofit.vercel.app |
| Secrets | `MONGODB_URI`, `AGP_JWT_SECRET` stored as Production secrets, never printed |
| Commit | `tl` pushed to GitHub; deploy made from local CLI |

### Verified live
- Function boots and returns JSON envelopes: `POST /api/auth/register` role=government → **403**; unknown route → **404**; `/` → 404 (no frontend yet, expected).
- `GET /api/health` and login respond with contract JSON, not a crash page.

### Blocked
`GET /api/health` → 503 `{status:"degraded",database:"down"}` and login → 500. Runtime log states plainly: *"Could not connect to any servers in your MongoDB Atlas cluster… IP that isn't whitelisted."* Atlas Network Access does not allow Vercel's egress. Owner: TL (human); requires allowing Vercel (0.0.0.0/0) in Atlas. No code change can fix this.

### Two defects found by deploying that local runs could not reveal
1. `ERR_REQUIRE_ESM` — Vercel compiled the ESM function to CommonJS. Fixed by declaring `"type": "module"` in the root `package.json`.
2. `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` — express-rate-limit threw on every auth request behind Vercel's proxy. Fixed with `app.set('trust proxy', 1)`.
3. Added `agpEnsureDb` so data routes fail in ~8s with a clear error instead of buffering for 10s.

All 30 tests still pass after these changes.

## First deployment operational (2026-12-03, 13:35 IST)

Atlas Network Access now permits Vercel's egress. `https://agriprofit.vercel.app` is live and functional. Re-verified against the deployed URL, not locally:

| Check | Live result |
|---|---|
| `GET /api/health` | 200 `{status:"ok", database:"up"}` in ~740ms |
| Login, all five seeded roles | 200 each, role matches account, 3-part token |
| `GET /api/auth/me` (farmer token) | 200, email present, no passwordHash |
| `PATCH /api/profiles/me` then re-read | 200, new bio persisted across two invocations |
| `GET /api/profiles/:id` | 200, `farmName` present, no email/phone/receivingAddress |
| Register `role=government` | 403 FORBIDDEN |
| Duplicate email registration | 409 EMAIL_TAKEN |
| No token / malformed token | 401 both |

Satisfies QA_TEST_PLAN Q01 (five seeded accounts log in) on production. `/` returns 404 by design: no frontend deployed yet, only `/api/*` is exposed.

### Shared with the team
- Base URL for DEV1: `https://agriprofit.vercel.app/api`
- Demo password: value of `AGP_SEED_PASSWORD` (default `AgriProfit@2026`), seed accounts listed in `backend/src/scripts/agpSeedAccounts.js`
- T1 complete. Next per `docs/PLAN.md`: T4 (listings, orders, optimizer, delivery jobs).

## T4 part 1: listings and mandi prices (2026-12-03, 14:05 IST)

Shipped the first half of T4 on `tl`: `/api/listings` (list, create, read, patch) and `/api/mandi-prices`.

### Behaviour
- Listings default to `status=active`, newest first, `page`/`limit` from the contract (default 20, cap 50). `cropName` and `district` match case-insensitively and exactly; `category` filters; a farmer may pass `mine=true` to see their own listings in every status.
- Creation is farmer-only, `400` with per-field messages for a fractional or zero quantity, an unknown category or grade, or a client-supplied `farmerId`/`status`. `batchCode` is upper-cased, unique per farmer (`409 CONFLICT` on reuse) and immutable afterwards.
- Updates are owner-only. Another account, whatever its role, gets `403`; an unknown id gets `404`. Both write routes are throttled at 60 requests per minute.
- Every listing response includes a `farmer` summary (id, role, displayName, district, state, avatarUrl) and never any contact field.
- Mandi prices come from the `mandiprices` collection, seeded by `npm --prefix backend run seed:mandi`: 24 rows, 8 crops × 3 Maharashtra markets. No live eNAM feed is connected, so each row carries `source` and `isSimulated: true`, and `meta.isSimulated` states whether the whole page is simulated. An empty result stays empty rather than being filled with invented data.

### Verification
- `npm test` in `backend`: **63 passed, 0 failed, 0 skipped** (was 30). New: 26 database-free contract tests (validators, paging clamp, ownership guard, projections, list envelope) and 7 live-database tests that create, filter, patch and clean up an `AGPTEST` listing.
- Deployed to production and checked against `https://agriprofit.vercel.app/api`: mandi 200 with `meta{page,limit,total,isSimulated}`; create 201 with the populated farmer summary; duplicate batch 409; wholesaler create 403; `cropName` filter returns the new listing; single read 200; owner patch 200; wholesaler patch 403; fractional kg 400 `{"availableKg":"Must be a whole number of kilograms"}`; no token 401. Verification listings were deleted from the demo database afterwards.

### Not done yet (rest of T4)
Orders with atomic reservation and oversell prevention, the profit/route optimizer, and delivery jobs. `availableKg` is the quantity orders will decrement once that lands; until then a farmer patch can set it directly.

## T4 part 2: orders with atomic reservation (2026-12-03, 14:35 IST)

Shipped `/api/orders` on `tl`: placement, own-order listing, single read, and the confirm/reject/cancel/complete transitions from ORDER_FLOW.

### Oversell prevention
Creation is one conditional `findOneAndUpdate` on the listing (`status: active`, `availableKg >= quantityKg`) with `$inc: -quantityKg`. The filter and the decrement are a single atomic document write, so two buyers competing for the same 1000 kg cannot both reserve. If the order insert then fails, a compensating `$inc` returns the reservation rather than leaving stock held by no order. `totalPaise` is computed from the listing price at reservation time; the client cannot send price, total, buyer or status.

### Transitions
`pending → confirmed` (owner farmer), `pending → rejected` (owner farmer), `pending → cancelled` (owner buyer), `delivered → completed` (owner buyer, sets `settlementStatus: simulated`). Reject and cancel restore the reserved kilograms exactly once, because the status write is itself conditional (`{_id, status: {$in: [...]}}`) — a second attempt matches nothing and returns 409 before any `$inc`. Completion never decrements again.

`complete` requires `delivered`, which only the delivery-job flow can set; that is deliberate, so an unshipped order cannot be marked completed. No route quote exists yet, so `routeType`, `hubId` and `routeQuote` stay `null` until the optimizer lands.

### Verification
`npm --prefix backend test`: **101 passed, 0 failed, 0 skipped** (was 63). New: 27 database-free contract tests (validators, money, transition table and guard, read access, projection) and 11 live-database tests.

The concurrency test, run against Atlas: three simultaneous 600 kg orders on one 1000 kg listing → exactly 1 fulfilled, 2 rejected with 409, final `availableKg` 400 and one order row. It also covers over-stock 409, self-order 403, outsider 403 on read and list, wrong-party transitions 403, double reject/cancel 409 with stock unchanged, confirm leaving stock reserved, complete-from-confirmed 409, and `delivered → completed` with simulated settlement. The test listing and its orders are deleted afterwards.

### Deviations and gaps
- DATABASE_SCHEMA/ORDER_FLOW say "one order per listing in MVP"; that contradicts partial reservations on a 1000 kg batch, so multiple orders may reserve parts of one batch and `availableKg` is the remaining stock. Recorded in API_CONTRACT.
- `availableKg` is still directly patchable by the owning farmer with no reservation guard; a patch can therefore overwrite reserved stock.
- Orders are not yet visible to delivery partners or hub managers; that arrives with the delivery-job task.

## T4 part 3: delivery jobs and end-to-end order completion (2026-12-03, 15:05 IST)

`/api/delivery-jobs` shipped: open legs, own legs, atomic accept, and the `pickedUp`/`delivered` steps. An order now reaches `delivered` and then `completed` entirely through the API.

### Behaviour
- Confirming an order creates exactly one `direct` leg (`available`) and sets `routeType:"direct"` plus a `routeQuote`. The unique `orderId+legType` index makes a repeat call harmless; if the leg cannot be created the order goes back to `pending` instead of being stranded confirmed.
- The fee is a simulated estimate (₹50 base + ₹2/kg) and every quote/`routeQuote` says `isSimulated: true`; no distance or freight feed exists.
- `GET /delivery-jobs` shows unassigned `available` legs, filtered to the caller's declared `profile.capacityKg`. `mine=true` shows the caller's own legs in every status.
- Accept is one conditional `findOneAndUpdate` (`status:"available"`, `partnerId:null`), so two partners cannot both take a leg; the loser gets `409`. A leg above declared capacity is `400`.
- `pickedUp` moves the order to `inTransit`; `delivered` moves it to `delivered`, which is the condition the buyer's `complete` requires. Both writes are conditional, so duplicate taps cannot apply twice or re-mark the order.

### Verification
`npm --prefix backend test`: **126 passed, 0 failed, 0 skipped** (was 101). New: 15 database-free tests (fee, capacity, step guard, validators, projection) and 10 live-Atlas tests covering leg creation, single-leg uniqueness, role 403s, capacity filtering and the 400, accept race 409, wrong-account status 403, `pickedUp → inTransit`, `delivered → delivered`, duplicate-step 409, buyer completion with simulated settlement, and 404s. The delivery test deletes its listing, orders and jobs afterwards, and the existing order suite now removes the legs confirmation creates.

### Still missing
Hub legs (`firstMile`/`lastMile`), hub receipt/dispatch, samples, reviews, requirements, analytics and the profit/route optimizer. Lists and hubs remain labelled preview data in the frontend.

## T4 part 4: profit/route optimizer and optimizer-driven confirmation (2026-12-03, 15:45 IST)

`/api/optimizer/routes` and `/api/optimizer/profit` are live, and order confirmation now books the optimizer's recommendation instead of assuming a direct route.

### Behaviour
- Deterministic integer-paise arithmetic on one explicit tariff: direct ₹50 + ₹2/kg; hub two legs at ₹50 + ₹1.20/kg plus the hub's `handlingFeePaise` per kg and ₹0.40/kg. Every option is `isSimulated: true` with a `tariff` block and a note stating no live freight rate or distance matrix is connected.
- `netPaise = gross − totalCost`; ranking is feasible first, then net desc, then minutes asc, then id; `recommendedOptionId` is null when nothing is feasible.
- `distanceKm` and `estimatedMinutes` are null because no distance matrix exists — the UI must not show a road distance.
- Hub options are priced for comparison but always `feasible: false` (`Hub receipt and dispatch are not available yet`), so no order can be routed into a leg nothing can accept. Hubs come from the `hubs` collection; two fictional hubs are seeded with `npm --prefix backend run seed:hubs`.
- Confirmation runs the engine, takes the recommended feasible option, writes `routeType`/`routeQuote` from it, and gives the delivery leg that option's `transportPaise` as `feePaise` — quote and leg can no longer disagree. No feasible option → 409 and the order returns to `pending`.
- A confirmed order's stock is already reserved, so order selection prices with `stockCommitted: true`; otherwise the reduced `availableKg` made every order look over-capacity. That bug was caught by the existing order suite before deploy.

### Verification
`npm --prefix backend test`: **147 passed, 0 failed, 0 skipped** (was 126). New: 17 database-free tests (tariff, hub arithmetic, feasibility, ranking and the request validators) and 4 live-Atlas tests (direct vs hub comparison, profit mode's assumed destination, 404, and confirmation booking the option fee onto both the quote and the leg).

### Still missing
Hub receipt/dispatch and inventory, samples, reviews, requirements, analytics.

## Stabilization pass on audit findings (2026-12-03, 16:05 IST)

Addressed the critical defects from the external audit before adding anything new.

1. **Intermittent 503 (fixed).** `agpDb.js` cached the connection promise forever. After Atlas dropped the socket the promise still resolved, so `agpConnectDb` returned without reconnecting and `health` reported `database: down` until the process recycled. The cache is now cleared on `disconnected`/`close` and whenever `readyState` is 0, the resolved connection is verified to be `readyState === 1`, and a failed attempt is dropped. `/health` therefore retries a real connection.
2. **Reserved stock protected (fixed).** A farmer patch could overwrite `availableKg` while orders held stock, handing out kilograms already sold. `PATCH /listings/:id` now rejects `availableKg` with 409 while any `pending/confirmed/inTransit/delivered` order exists on the listing; every other field stays editable. Covered by a live-database test and a database-free test of the reserving-status list.
3. **Silent mock fallback (fixed).** `agpPlatformService` treated any `404 NOT_FOUND` as "endpoint not built" and substituted demo records. Orders, single orders, delivery jobs and both optimizer routes are now strict: a genuine 404 surfaces as an error. Only still-unbuilt endpoints (reviews, hubs, hub operations, samples, requirements, analytics) keep the labelled preview fallback.
4. **Multi-document consistency (reviewed, unchanged).** Order create reserves before insert and compensates on insert failure; reject/cancel restore only after the conditional status write wins, so a duplicate cannot restore twice; confirmation reverts the order to `pending` if the leg or the quote cannot be written. Each path has a live-database test. No transaction is used because the demo cluster is a standalone replica-less tier; the compensating writes are the deliberate mechanism.
5. **Optimizer (already complete).** Deterministic integer-paise tariff, direct vs hub comparison, explicit `isSimulated`, and confirmation now books the recommended option's route and fee.
6. **Not done in this pass:** three-way ratings endpoints and further demo-account hardening. Ratings need a new model, aggregation and UI contract; adding them minutes before the deadline would have risked the deploy. Demo accounts remain seeded, fictional, rate-limited, with no privileged self-registration — recorded as accepted demo risk.

### Verification
`npm --prefix backend test`: **150 passed, 0 failed, 0 skipped** (was 147). Frontend: `eslint src` clean, **15/15** tests, `vite build` clean.
