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
