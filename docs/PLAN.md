# AgriProfit implementation plan

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

> For agentic workers: use superpowers writing-plans/executing-plans where available; human approves each task before coding. Do not autonomously switch ownership.

Goal: one persisted, demonstrated B2B or B2G order lifecycle with optimization, delivery and verified three-way reputation; additional scope stays tracked. Architecture: see SYSTEM_ARCHITECTURE. Stack: React/Vite/Tailwind, Express/Mongoose/Atlas. Spec: MVP_REQUIREMENTS, PROFILE_CONTRACT, API_CONTRACT, DESIGN. Review focus: role escalation, oversell, duplicate job acceptance, forged reviews, mobile overflow, wrong hub transition, misleading simulated data.

| Task | Owner | Files / interfaces | Acceptance evidence |
|---|---|---|---|
| T1 | TL | backend/src/app.js, server.js, routes/auth*, models/User*, middleware/auth*, /health, /auth, /profiles | five seeded roles login; privileged registration 403; sanitized public profile; role escalation denied |
| T2 | DEV1 | frontend/src/layouts/AgpAppShell.jsx, pages/auth/profile, services/agpApiRequest.js | all five role nav/profile, 360px and desktop no overflow, invalid auth error |
| T3 | DEV2 | design/ responsive handoff, assets, Stitch exports | five dashboards and three primary mobile views, profile screens, approved TL+DEV1 |
| T4 | TL | backend routes/listings, orders, services/agpOptimizationService.js, deliveryjobs | 1000kg example correct; concurrent orders cannot oversell; no feasible route rejected; job acceptance atomic |
| T5 | DEV1 | frontend pages marketplace, farmer listings/profit/orders, delivery jobs | real create/list/order/confirm/accept/deliver/complete; data-source badge |
| T6 | TL + DEV1 (separate ownership) | reviews route/service, AgpReviewForm, AgpRatingSummary | verified order only; self/duplicate/outsider rejected; rating updates across profiles |
| T7 | TL + DEV1 | hub, samples, requirements, analytics APIs and corresponding pages | hub dispatch only after verified receipt; government buyer uses same order flow; analytics from completed orders |
| T8 | DEV3 | qa/ cases, presentation/demo artifacts | negative API cases and mobile test matrix; report pass/fail/blocked to TL |
| T9 | TL | deployment adapter/config, env.example, README commands | production /health and SPA deep link, local fallback; DEV3 independently validates |

For each task: [ ] write failing test/acceptance case; [ ] verify failure where applicable; [ ] implement minimal owned change; [ ] run test/lint/build; [ ] submit registry entries; [ ] progress report and commit; [ ] sync and merge if no block. Owners may split tasks by feature, not cross permissions. Proposed commands npm run dev/build/lint/test must be implemented/verified by owners; do not claim they currently exist.

Time: 10:30–15:30 IST, original first deployment 11:30 has passed at current documentation stage; actual status unknown. Rebaseline immediately: approve docs and launch design/backend/frontend skeleton in parallel, smoke-deploy as soon as possible, finish P0 before 14:00 freeze, 14:00–14:45 stabilization, 14:45–15:15 final demo/submission-ready, 15:30 hard deadline. P1/P2 only if P0 stable. No new feature after freeze. DEV3 begins QA/PPT now. Escalate blockers after 5 min; progress every 30 min and each task.
