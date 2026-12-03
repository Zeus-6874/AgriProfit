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
