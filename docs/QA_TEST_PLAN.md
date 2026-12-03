# QA test plan

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

DEV3 executes and records actual evidence; no fixes to others' source. Mark critical failures BLOCKED; TL and DEV3 final E2E. All tests initially NOT RUN.

| ID | Scenario | Expected |
|---|---|---|
| Q01 | Login five seeded accounts | correct role routes and profile data |
| Q02 | Public register government/hub; modify role; access other orders | forbidden, no data leak |
| Q03 | Farmer lists 1000kg; two competing orders exceed inventory | only feasible reservation succeeds |
| Q04 | Optimizer example in OPTIMIZATION_ENGINE | ₹25500 hub, ₹23500 best direct; infeasible excluded |
| Q05 | Buyer orders, farmer confirms, two partners accept same job | one accepted, other 409 |
| Q06 | Direct pickup/delivery and buyer receipt | valid transitions, persisted after reload |
| Q07 | Hub receive and dispatch, repeat dispatch | no last mile before verification, no duplicate job |
| Q08 | Three roles rate after completion; duplicate/self/outsider | valid ratings persist, invalid denied |
| Q09 | Government buys and accesses aggregates | same order flow; only authorized analytics |
| Q10 | Sample request and batch approval | batch linked, no automatic order |
| Q11 | Mobile 320/360/390/768 and desktop 1024/1440 | navigation, forms, profile, marketplace, orders, jobs functional; no body overflow |
| Q12 | Keyboard, contrast, touch targets, loading/errors | labels/focus/retry; 44px targets; no hover dependency |
| Q13 | Mandi source unavailable | labelled demo or error, never fake live |
| Q14 | Deployment deep link, API health, refresh and data persistence | same-origin API, no secret leak |
| Q15 | Local fallback with seeded demo data | full critical path works without Vercel |

Record date/time, role/device, commit, steps, expected, actual, evidence, severity, owner and status. Do not claim completed until run. Test profiles for privacy, invalid capacity and role-specific forms. Final check secrets, console errors, network failures, mobile order flow.
