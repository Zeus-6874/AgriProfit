# Identifier registry

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

Canonical proposed initial identifiers. Contract tables in API_CONTRACT, DATABASE_SCHEMA, PROFILE_CONTRACT and COMPONENT_CONTRACT constitute initial schema/route/component registry references; TL expands individual entries as files are created. No implementation is registered as existing. Every new identifier needs its own row.

| Name | Type | Purpose | Owner | Path | Scope | Dependencies |
|---|---|---|---|---|---|---|
| agpApiRequest | function | API client | DEV1 | frontend/src/services/agpApiRequest.js | exported | API_CONTRACT |
| AgpAppShell | component | responsive shell | DEV1 | frontend/src/layouts/AgpAppShell.jsx | exported | DESIGN |
| AgpProfileCard | component | public identity | DEV1 | frontend/src/components/AgpProfileCard.jsx | exported | PROFILE_CONTRACT |
| agpOptimizeProfit | function | net proceeds ranking | TL | backend/src/services/agpOptimizationService.js | exported | OPTIMIZATION_ENGINE |
| agpOptimizeRoutes | function | route selection | TL | backend/src/services/agpOptimizationService.js | exported | OPTIMIZATION_ENGINE |
| MONGODB_URI | env | DB connection | TL | backend env | server only | Atlas |
| AGP_JWT_SECRET | env | token signing | TL | backend env | server only | auth |
| main, tl, dev1, dev2, dev3 | branches | integration/ownership | TL/all | git | repository | GIT_WORKFLOW |

Pending template: name | type | purpose | owner | file path | scope | dependencies. Submit immediately via progress file; do not edit registry unless TL. Proposed starter rows are not exhaustive of future code.

## T1 backend foundation (registered 2026-12-03)

Scope column means: exported from the module, module-local constant, or server-only configuration. Local variables inside functions are unprefixed semantic camelCase per NAMING_CONVENTIONS and are not enumerated individually.

| Name | Type | Purpose | Owner | Path | Scope | Dependencies |
|---|---|---|---|---|---|---|
| agpCreateApp | function | build the Express app without listening | TL | backend/src/app.js | exported | API_CONTRACT |
| agpApp | constant | default app instance | TL | backend/src/app.js | exported | agpCreateApp |
| agpRoutes | router | aggregate /api route groups | TL | backend/src/routes/agpRoutes.js | exported | route modules |
| agpHealthRouter | router | /api/health | TL | backend/src/routes/agpHealthRoutes.js | exported | agpGetHealth |
| agpAuthRouter | router | /api/auth | TL | backend/src/routes/agpAuthRoutes.js | exported | auth controller, validators |
| agpProfileRouter | router | /api/profiles | TL | backend/src/routes/agpProfileRoutes.js | exported | profile controller, validators |
| agpGetHealth | controller | report status and database state | TL | backend/src/controllers/agpHealthController.js | exported | agpDb |
| agpPostRegister | controller | 201 user and token | TL | backend/src/controllers/agpAuthController.js | exported | agpRegisterUser |
| agpPostLogin | controller | 200 user and token | TL | backend/src/controllers/agpAuthController.js | exported | agpLoginUser |
| agpGetMe | controller | private self profile | TL | backend/src/controllers/agpAuthController.js | exported | agpToPrivateUser |
| agpPatchMyProfile | controller | apply role-scoped edit | TL | backend/src/controllers/agpProfileController.js | exported | agpUpdateOwnProfile |
| agpGetProfileById | controller | public profile read | TL | backend/src/controllers/agpProfileController.js | exported | agpGetPublicProfileById |
| agpRegisterUser | function | create a self-registered account | TL | backend/src/services/agpAuthService.js | exported | AgpUser, agpPassword, agpToken |
| agpLoginUser | function | verify credentials and sign a token | TL | backend/src/services/agpAuthService.js | exported | AgpUser, agpPassword, agpToken |
| agpFindUserById | function | load a user or 404 | TL | backend/src/services/agpAuthService.js | exported | AgpUser |
| agpUpdateOwnProfile | function | validate and persist role-scoped edits | TL | backend/src/services/agpProfileService.js | exported | AgpUser, AGP_PROFILE_PATCH_FIELDS |
| agpGetPublicProfileById | function | load an active profile or 404 | TL | backend/src/services/agpProfileService.js | exported | AgpUser |
| AGP_PROFILE_PATCH_FIELDS | constant | per-role editable profile allow-list | TL | backend/src/services/agpProfileService.js | module local | PROFILE_CONTRACT |
| AgpUser | model | users collection | TL | backend/src/models/AgpUser.js | exported | DATABASE_SCHEMA |
| AGP_ROLES | constant | the five role values | TL | backend/src/models/AgpUser.js | exported | PROFILE_CONTRACT |
| AGP_SELF_REGISTER_ROLES | constant | farmer, wholesaler, deliveryPartner | TL | backend/src/models/AgpUser.js | exported | PROFILE_CONTRACT |
| agpConnectDb | function | cached Atlas connection | TL | backend/src/config/agpDb.js | exported | Mongoose |
| agpDbSnapshot | function | up/connecting/down state | TL | backend/src/config/agpDb.js | exported | Mongoose |
| agpDisconnectDb | function | close the connection | TL | backend/src/config/agpDb.js | exported | Mongoose |
| agpAuthenticate | middleware | verify bearer token and reload user | TL | backend/src/middleware/agpAuth.js | exported | agpToken, AgpUser |
| agpRequireRole | middleware | role allow-list guard | TL | backend/src/middleware/agpRequireRole.js | exported | API_CONTRACT |
| agpValidate | middleware | zod body validation to 400 | TL | backend/src/middleware/agpValidate.js | exported | zod |
| agpAsyncHandler | middleware | forward async rejections | TL | backend/src/middleware/agpAsyncHandler.js | exported | none |
| agpErrorHandler | middleware | contract envelope, redacted logs | TL | backend/src/middleware/agpErrorHandler.js | exported | API_CONTRACT |
| agpNotFound | middleware | JSON 404 | TL | backend/src/middleware/agpNotFound.js | exported | API_CONTRACT |
| agpAuthRateLimit | middleware | throttle register and login | TL | backend/src/middleware/agpRateLimit.js | exported | express-rate-limit |
| agpEnsureDb | middleware | connect to Atlas before data routes run | TL | backend/src/middleware/agpEnsureDb.js | exported | agpConnectDb |
| trust proxy | config | one trusted proxy hop so rate limiting sees the real client | TL | backend/src/app.js | module call | DEPLOYMENT |
| agpRegisterSchema | schema | registration validation | TL | backend/src/validators/agpAuthValidators.js | exported | zod, API_CONTRACT |
| agpLoginSchema | schema | login validation | TL | backend/src/validators/agpAuthValidators.js | exported | zod, API_CONTRACT |
| agpProfilePatchSchema | schema | profile patch validation | TL | backend/src/validators/agpProfileValidators.js | exported | zod, PROFILE_CONTRACT |
| AgpAppError | class | typed API error | TL | backend/src/utils/agpErrors.js | exported | none |
| AGP_ERROR_CODES | constant | error code vocabulary | TL | backend/src/utils/agpErrors.js | exported | API_CONTRACT |
| agpValidationProblem | function | build a 400 with fields | TL | backend/src/utils/agpErrors.js | exported | AgpAppError |
| agpSendData | function | success envelope | TL | backend/src/utils/agpResponse.js | exported | API_CONTRACT |
| agpHashPassword | function | bcrypt hash | TL | backend/src/utils/agpPassword.js | exported | bcryptjs |
| agpVerifyPassword | function | bcrypt compare | TL | backend/src/utils/agpPassword.js | exported | bcryptjs |
| agpSignToken | function | sign bearer token | TL | backend/src/utils/agpToken.js | exported | jsonwebtoken |
| agpVerifyToken | function | verify bearer token | TL | backend/src/utils/agpToken.js | exported | jsonwebtoken |
| agpToPublicProfile | function | public profile shape | TL | backend/src/utils/agpProjections.js | exported | PROFILE_CONTRACT |
| agpToPrivateUser | function | private self shape | TL | backend/src/utils/agpProjections.js | exported | PROFILE_CONTRACT |
| agpToUserSummary | function | identity inside orders and jobs | TL | backend/src/utils/agpProjections.js | exported | API_CONTRACT |
| AGP_PUBLIC_PROFILE_FIELDS | constant | publishable role fields | TL | backend/src/utils/agpProjections.js | exported | PROFILE_CONTRACT |
| AGP_SEED_ACCOUNTS | constant | five fictional demo identities | TL | backend/src/scripts/agpSeedAccounts.js | exported | PROFILE_CONTRACT |
| AGP_SEED_PASSWORD_FALLBACK | constant | documented demo password fallback | TL | backend/src/scripts/agpSeedAccounts.js | exported | none |
| agpSeedDemoAccounts | function | idempotent demo upsert | TL | backend/src/scripts/agpSeedDemo.js | module local | AgpUser, agpSeedAccounts |
| api/index.js | entrypoint | Vercel serverless handler | TL | api/index.js | default export | backend/src/app.js |
| vercel.json | config | /api rewrite and function settings | TL | vercel.json | file | DEPLOYMENT |
| PORT | env | local listen port | TL | backend env | server only | none |
| HOST | env | local bind address | TL | backend env | server only | none |
| AGP_SEED_PASSWORD | env | demo seed password | TL | backend env | server only | agpSeedDemo |
| AGP_RATE_LIMIT_DISABLED | env | disable auth throttling locally | TL | backend env | server only | agpRateLimit |
| root workspaces | config | install backend deps at repo root for Vercel | TL | package.json | file | DEPLOYMENT |
| agpAuthContract tests | test suite | 24 database-free contract tests | TL | backend/test/agpAuthContract.test.js | file | API_CONTRACT |
| agpAuthSmoke tests | test suite | seeded role login, skips without MONGODB_URI | TL | backend/test/agpAuthSmoke.test.js | file | API_CONTRACT |
| AgpListing | model | listings collection | TL | backend/src/models/AgpListing.js | exported | DATABASE_SCHEMA |
| AGP_LISTING_CATEGORIES | constant | marketplace category enum | TL | backend/src/models/AgpListing.js | exported | MVP_REQUIREMENTS F06 |
| AGP_LISTING_GRADES | constant | A/B/C quality enum | TL | backend/src/models/AgpListing.js | exported | DATABASE_SCHEMA |
| AGP_LISTING_STATUSES | constant | active/closed enum | TL | backend/src/models/AgpListing.js | exported | DATABASE_SCHEMA |
| AgpMandiPrice | model | mandiprices collection | TL | backend/src/models/AgpMandiPrice.js | exported | DATABASE_SCHEMA |
| agpPagination | function | page/limit/skip clamp | TL | backend/src/utils/agpPagination.js | exported | API_CONTRACT |
| AGP_PAGE_LIMIT_DEFAULT | constant | 20 rows per page | TL | backend/src/utils/agpPagination.js | exported | API_CONTRACT |
| AGP_PAGE_LIMIT_MAX | constant | 50 row cap | TL | backend/src/utils/agpPagination.js | exported | API_CONTRACT |
| agpPaginationMeta | function | list meta envelope | TL | backend/src/utils/agpPagination.js | exported | API_CONTRACT |
| agpListingCreateSchema | schema | listing creation body | TL | backend/src/validators/agpListingValidators.js | exported | API_CONTRACT |
| agpListingPatchSchema | schema | listing patch body | TL | backend/src/validators/agpListingValidators.js | exported | API_CONTRACT |
| agpListingQuerySchema | schema | listing filters, page, limit, mine | TL | backend/src/validators/agpListingValidators.js | exported | API_CONTRACT |
| agpMandiQuerySchema | schema | mandi filters | TL | backend/src/validators/agpMandiValidators.js | exported | API_CONTRACT |
| agpCreateListing | service | create a farmer listing | TL | backend/src/services/agpListingService.js | exported | agpListingCreateSchema |
| agpListListings | service | filtered paged listing read | TL | backend/src/services/agpListingService.js | exported | API_CONTRACT |
| agpGetListingById | service | single listing read | TL | backend/src/services/agpListingService.js | exported | API_CONTRACT |
| agpUpdateListing | service | owner-only listing patch | TL | backend/src/services/agpListingService.js | exported | API_CONTRACT |
| agpAssertListingOwner | function | owner guard, 403/404 | TL | backend/src/services/agpListingService.js | exported | API_CONTRACT |
| agpListMandiPrices | service | paged mandi read | TL | backend/src/services/agpMandiService.js | exported | API_CONTRACT |
| agpGetListings | controller | GET /listings | TL | backend/src/controllers/agpListingController.js | exported | API_CONTRACT |
| agpPostListing | controller | POST /listings | TL | backend/src/controllers/agpListingController.js | exported | API_CONTRACT |
| agpGetListing | controller | GET /listings/:id | TL | backend/src/controllers/agpListingController.js | exported | API_CONTRACT |
| agpPatchListing | controller | PATCH /listings/:id | TL | backend/src/controllers/agpListingController.js | exported | API_CONTRACT |
| agpGetMandiPrices | controller | GET /mandi-prices | TL | backend/src/controllers/agpMandiController.js | exported | API_CONTRACT |
| agpListingRouter | router | /api/listings | TL | backend/src/routes/agpListingRoutes.js | exported | API_CONTRACT |
| agpMandiRouter | router | /api/mandi-prices | TL | backend/src/routes/agpMandiRoutes.js | exported | API_CONTRACT |
| agpValidateQuery | middleware | validated query string | TL | backend/src/middleware/agpValidate.js | exported | API_CONTRACT |
| agpWriteRateLimit | middleware | 60 write requests per minute | TL | backend/src/middleware/agpRateLimit.js | exported | API_CONTRACT |
| agpSendList | function | list envelope with meta | TL | backend/src/utils/agpResponse.js | exported | API_CONTRACT |
| agpToListing | function | listing response shape | TL | backend/src/utils/agpProjections.js | exported | DATABASE_SCHEMA |
| agpToMandiPrice | function | mandi response shape with source flag | TL | backend/src/utils/agpProjections.js | exported | API_CONTRACT |
| AGP_MANDI_SOURCE | constant | simulated-data source label | TL | backend/src/scripts/agpSeedMandi.js | module local | API_CONTRACT |
| AGP_MANDI_MARKETS | constant | three Maharashtra markets | TL | backend/src/scripts/agpSeedMandi.js | module local | DATABASE_SCHEMA |
| AGP_MANDI_CROP_PRICES | constant | eight-crop simulated price table | TL | backend/src/scripts/agpSeedMandi.js | module local | DATABASE_SCHEMA |
| agpSeedMandiPrices | function | idempotent mandi upsert | TL | backend/src/scripts/agpSeedMandi.js | module local | AgpMandiPrice |
| seed:mandi | script | run the mandi seed | TL | backend/package.json | script | agpSeedMandi |
| agpListingsContract tests | test suite | 26 database-free listing and mandi tests | TL | backend/test/agpListingsContract.test.js | file | API_CONTRACT |
| agpListingsSmoke tests | test suite | live listing lifecycle with cleanup, skips without MONGODB_URI | TL | backend/test/agpListingsSmoke.test.js | file | API_CONTRACT |
| AgpOrder | model | orders collection, ORDER_FLOW statuses | TL | backend/src/models/AgpOrder.js | exported | DATABASE_SCHEMA |
| AGP_ORDER_STATUSES | constant | pending..cancelled lifecycle | TL | backend/src/models/AgpOrder.js | exported | ORDER_FLOW |
| agpOrderSchema | schema | order fields, destination and routeQuote subdocs | TL | backend/src/models/AgpOrder.js | module local | DATABASE_SCHEMA |
| agpOrderCreateSchema | validator | order placement body | TL | backend/src/validators/agpOrderValidators.js | exported | API_CONTRACT |
| agpOrderQuerySchema | validator | order status filter and paging | TL | backend/src/validators/agpOrderValidators.js | exported | API_CONTRACT |
| agpOrderTransitionSchema | validator | empty transition body | TL | backend/src/validators/agpOrderValidators.js | exported | API_CONTRACT |
| agpCreateOrder | service | atomic reservation then order insert | TL | backend/src/services/agpOrderService.js | exported | API_CONTRACT |
| agpListOrders | service | role-scoped own-order read | TL | backend/src/services/agpOrderService.js | exported | API_CONTRACT |
| agpGetOrderById | service | participant-only order read | TL | backend/src/services/agpOrderService.js | exported | API_CONTRACT |
| agpTransitionOrder | service | conditional single transition plus restore | TL | backend/src/services/agpOrderService.js | exported | ORDER_FLOW |
| agpConfirmOrder | service | pending to confirmed | TL | backend/src/services/agpOrderService.js | exported | ORDER_FLOW |
| agpRejectOrder | service | pending to rejected, restores stock | TL | backend/src/services/agpOrderService.js | exported | ORDER_FLOW |
| agpCancelOrder | service | pending to cancelled, restores stock | TL | backend/src/services/agpOrderService.js | exported | ORDER_FLOW |
| agpCompleteOrder | service | delivered to completed, simulated settlement | TL | backend/src/services/agpOrderService.js | exported | ORDER_FLOW |
| agpAssertOrderAction | function | transition guard, 403/404/409 | TL | backend/src/services/agpOrderService.js | exported | ORDER_FLOW |
| agpAssertOrderParticipant | function | farmer/buyer read guard | TL | backend/src/services/agpOrderService.js | exported | API_CONTRACT |
| agpOrderTotalPaise | function | quantity times unit price | TL | backend/src/services/agpOrderService.js | exported | DATABASE_SCHEMA |
| AGP_ORDER_ACTION_RULES | constant | transition actor/from/to/restore table | TL | backend/src/services/agpOrderService.js | exported | ORDER_FLOW |
| agpGetOrders | controller | GET /orders | TL | backend/src/controllers/agpOrderController.js | exported | API_CONTRACT |
| agpPostOrder | controller | POST /orders | TL | backend/src/controllers/agpOrderController.js | exported | API_CONTRACT |
| agpGetOrder | controller | GET /orders/:id | TL | backend/src/controllers/agpOrderController.js | exported | API_CONTRACT |
| agpPostOrderConfirm | controller | POST /orders/:id/confirm | TL | backend/src/controllers/agpOrderController.js | exported | API_CONTRACT |
| agpPostOrderReject | controller | POST /orders/:id/reject | TL | backend/src/controllers/agpOrderController.js | exported | API_CONTRACT |
| agpPostOrderCancel | controller | POST /orders/:id/cancel | TL | backend/src/controllers/agpOrderController.js | exported | API_CONTRACT |
| agpPostOrderComplete | controller | POST /orders/:id/complete | TL | backend/src/controllers/agpOrderController.js | exported | API_CONTRACT |
| agpOrderRouter | router | /api/orders | TL | backend/src/routes/agpOrderRoutes.js | exported | API_CONTRACT |
| agpToOrder | function | order response shape | TL | backend/src/utils/agpProjections.js | exported | API_CONTRACT |
| agpOrdersContract tests | test suite | 27 database-free order tests | TL | backend/test/agpOrdersContract.test.js | file | API_CONTRACT |
| agpOrdersSmoke tests | test suite | concurrent reservation and lifecycle, skips without MONGODB_URI | TL | backend/test/agpOrdersSmoke.test.js | file | ORDER_FLOW |
| AgpDeliveryJob | model | deliveryjobs collection, one leg per order | TL | backend/src/models/AgpDeliveryJob.js | exported | DATABASE_SCHEMA |
| AGP_JOB_STATUSES | constant | available→accepted→pickedUp→delivered | TL | backend/src/models/AgpDeliveryJob.js | exported | ORDER_FLOW |
| AGP_JOB_LEG_TYPES | constant | direct, firstMile, lastMile | TL | backend/src/models/AgpDeliveryJob.js | exported | DATABASE_SCHEMA |
| agpDeliveryJobSchema | schema | job fields and unique orderId+legType | TL | backend/src/models/AgpDeliveryJob.js | module local | DATABASE_SCHEMA |
| agpDeliveryJobQuerySchema | validator | available/mine filters and paging | TL | backend/src/validators/agpDeliveryValidators.js | exported | API_CONTRACT |
| agpDeliveryJobStatusSchema | validator | pickedUp/delivered only | TL | backend/src/validators/agpDeliveryValidators.js | exported | ORDER_FLOW |
| agpCreateDirectJob | service | idempotent direct leg for a confirmed order | TL | backend/src/services/agpDeliveryService.js | exported | ORDER_FLOW |
| agpListDeliveryJobs | service | open or own legs for a partner | TL | backend/src/services/agpDeliveryService.js | exported | API_CONTRACT |
| agpAcceptDeliveryJob | service | atomic accept, 409 on race | TL | backend/src/services/agpDeliveryService.js | exported | ORDER_FLOW |
| agpUpdateJobStatus | service | one-step advance, syncs order status | TL | backend/src/services/agpDeliveryService.js | exported | ORDER_FLOW |
| agpAssertJobCapacity | function | declared-capacity guard, 400 | TL | backend/src/services/agpDeliveryService.js | exported | ORDER_FLOW |
| agpAssertJobStatusChange | function | assignment and step guard | TL | backend/src/services/agpDeliveryService.js | exported | ORDER_FLOW |
| agpDeliveryFeePaise | function | simulated fee from quantity | TL | backend/src/services/agpDeliveryService.js | exported | DATABASE_SCHEMA |
| AGP_JOB_STATUS_TRANSITIONS | constant | allowed-from table per step | TL | backend/src/services/agpDeliveryService.js | exported | ORDER_FLOW |
| AGP_DELIVERY_BASE_PAISE / AGP_DELIVERY_PER_KG_PAISE | constant | simulated fee constants | TL | backend/src/services/agpDeliveryService.js | exported | API_CONTRACT |
| agpGetDeliveryJobs | controller | GET /delivery-jobs | TL | backend/src/controllers/agpDeliveryController.js | exported | API_CONTRACT |
| agpPostAcceptJob | controller | POST /delivery-jobs/:id/accept | TL | backend/src/controllers/agpDeliveryController.js | exported | API_CONTRACT |
| agpPostJobStatus | controller | POST /delivery-jobs/:id/status | TL | backend/src/controllers/agpDeliveryController.js | exported | API_CONTRACT |
| agpDeliveryRouter | router | /api/delivery-jobs | TL | backend/src/routes/agpDeliveryRoutes.js | exported | API_CONTRACT |
| agpToDeliveryJob | function | job response shape | TL | backend/src/utils/agpProjections.js | exported | API_CONTRACT |
| agpDeliveryJobsContract tests | test suite | 15 database-free job tests | TL | backend/test/agpDeliveryJobsContract.test.js | file | API_CONTRACT |
| agpDeliveryJobsSmoke tests | test suite | leg lifecycle and atomic accept, skips without MONGODB_URI | TL | backend/test/agpDeliveryJobsSmoke.test.js | file | ORDER_FLOW |
| AgpHub | model | hubs collection, optimizer candidates | TL | backend/src/models/AgpHub.js | exported | DATABASE_SCHEMA |
| agpOptimizerService | service | tariff, option builders, ranking, API and order selection | TL | backend/src/services/agpOptimizerService.js | exported | OPTIMIZATION_ENGINE |
| AGP_OPTIMIZER_TARIFF | constant | explicit simulated paise tariff | TL | backend/src/services/agpOptimizerService.js | exported | OPTIMIZATION_ENGINE |
| AGP_HUB_ROUTE_UNAVAILABLE_REASON | constant | why hub routes cannot be booked | TL | backend/src/services/agpOptimizerService.js | exported | ORDER_FLOW |
| AGP_NO_DESTINATION_REASON / AGP_OVER_CAPACITY_REASON | constant | infeasibility explanations | TL | backend/src/services/agpOptimizerService.js | exported | OPTIMIZATION_ENGINE |
| agpDirectOption | function | direct route pricing | TL | backend/src/services/agpOptimizerService.js | exported | OPTIMIZATION_ENGINE |
| agpHubOption | function | hub route pricing, always infeasible | TL | backend/src/services/agpOptimizerService.js | exported | OPTIMIZATION_ENGINE |
| agpRankOptions | function | feasible/net/minutes/id ordering | TL | backend/src/services/agpOptimizerService.js | exported | OPTIMIZATION_ENGINE |
| agpOptimizeListing | function | build and rank an option set | TL | backend/src/services/agpOptimizerService.js | exported | OPTIMIZATION_ENGINE |
| agpRunRouteOptimizer | service | POST /optimizer/routes | TL | backend/src/services/agpOptimizerService.js | exported | API_CONTRACT |
| agpRunProfitOptimizer | service | POST /optimizer/profit | TL | backend/src/services/agpOptimizerService.js | exported | API_CONTRACT |
| agpSelectRouteForOrder | service | bookable option for confirmation | TL | backend/src/services/agpOptimizerService.js | exported | ORDER_FLOW |
| agpOptimizerRouteSchema | validator | route comparison body | TL | backend/src/validators/agpOptimizerValidators.js | exported | API_CONTRACT |
| agpOptimizerProfitSchema | validator | profit comparison body | TL | backend/src/validators/agpOptimizerValidators.js | exported | API_CONTRACT |
| agpPostRouteOptimizer | controller | POST /optimizer/routes handler | TL | backend/src/controllers/agpOptimizerController.js | exported | API_CONTRACT |
| agpPostProfitOptimizer | controller | POST /optimizer/profit handler | TL | backend/src/controllers/agpOptimizerController.js | exported | API_CONTRACT |
| agpOptimizerRouter | router | /api/optimizer | TL | backend/src/routes/agpOptimizerRoutes.js | exported | API_CONTRACT |
| AGP_SEED_HUBS | constant | two fictional Maharashtra hubs | TL | backend/src/scripts/agpSeedHubs.js | exported | DATABASE_SCHEMA |
| agpSeedHubs | function | idempotent hub upsert | TL | backend/src/scripts/agpSeedHubs.js | exported | AgpHub |
| seed:hubs | script | run the hub seed | TL | backend/package.json | script | agpSeedHubs |
| agpOptimizerContract tests | test suite | 17 database-free optimizer tests | TL | backend/test/agpOptimizerContract.test.js | file | OPTIMIZATION_ENGINE |
| agpOptimizerSmoke tests | test suite | live pricing and confirm/book alignment | TL | backend/test/agpOptimizerSmoke.test.js | file | OPTIMIZATION_ENGINE |
