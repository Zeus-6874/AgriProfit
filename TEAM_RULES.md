# Team rules

- Owner: TL
- Version: 1.0
- Status: Draft for review
- Dependencies: AGENTS.md, COMPULSORY_BEFORE_EVERY_RUN.md
- Last updated: 2026-12-03

## Ownership and approvals
| Member | Owns | Restrictions |
|---|---|---|
| TL | Management, architecture, initial documentation, all server-side code, middleware, MongoDB, APIs, core innovation, integrations, Vercel deployment | Consult affected owners for major cross-module changes |
| DEV1 | React pages, components, styling, frontend API integration | Minor approved-design adjustments allowed; major changes need TL approval |
| DEV2 | Stitch AI designs, wireframes, user flows, handoff, assets, visual QA, presentation visuals | No edits to DEV1 source |
| DEV3 | QA, integration, security, performance, deployment validation, presentation and demo | Report bugs to owners; manually block faulty features; no deployment |

Each member controls their own module. Only TL edits authoritative shared documentation. Members may edit their own progress reports and owned artifacts; shared changes are submitted to TL. Major changes affecting multiple modules require TL and affected owners' approval.

## Five-hour operation
- TL and AI analyze the revealed problem and generate all initial project documentation before implementation. Unknown project values must be resolved or explicitly marked pending with an owner.
- DEV2 begins design immediately after problem selection; initial design deadline is 15 minutes from selection. TL and DEV1 approve designs; DEV1 and DEV2 collaboratively revise rejected designs. Use another AI design tool if Stitch is unavailable.
- DEV1 may build independent layout, styling and UI components once initial documentation is ready, while designs are being generated. API-dependent work waits for approved API/database contracts; use contract-based mocks until backend is ready.
- DEV3 reviews requirements and prepares presentation outline before modules are ready; integrate and test each completed feature, report bugs to owners and mark failing or critical features blocked.
- TL deploys the skeleton to Vercel as soon as ready. TL alone controls production secrets. If Vercel deployment fails, use the local demo fallback. DEV3 validates deployment.
- Feature freeze at elapsed 03:30; thereafter fix defects, validate, rehearse and submit. TL and DEV3 conduct final end-to-end testing. TL presents; DEV3 demonstrates.

## Communication and Git
Communicate directly and via Markdown. Update individual progress every 30 minutes and after each task. Escalate unresolved blockers after five minutes. Use main and separate member branches; synchronize before and after each task. Use conventional commits. Merge independently only when own tests and required automated checks pass and DEV3 has not marked the feature blocked. Affected developers resolve conflicts together. Never commit secrets.
