# System architecture

Owner: TL | Version: 1.0 | Status: Draft for TL approval | Updated: 2026-12-03

Proposed implementation: one repo, JavaScript/JSX, Vite React/Tailwind SPA, Express HTTP API under /api, Mongoose/MongoDB Atlas. REST request/response only, no persistent worker or WebSockets required. Same-origin production API; local Vite proxy to Express. Backend exports app without listen in serverless entry; local server starts separately. Reuse database connection across warm invocations; never rely on in-memory state for persistence. One Vercel project; TL must verify deployment wiring against current project configuration before adopting a rewrite or Services setup. Avoid microservices and separate role applications.

```text
frontend/src/{components,pages,layouts,services,hooks,assets}/  DEV1
backend/src/{routes,controllers,services,models,middleware,validators,utils}/ TL
backend/src/app.js  TL
backend/src/server.js  TL
api/  TL (deployment adapter if required)
design/ DEV2
qa/ DEV3
docs/ TL
prompts/ TL
progress/ each member owns own file
```

Request pipeline: authenticate → authorize role and resource ownership → validate → service → persistence → sanitized response. Do not trust client-computed totals, role, owner IDs or state. Use Mongo transactions where multi-document invariants need atomicity; verify transaction support in Atlas. If unsupported, block unsafe flow rather than claim atomicity. Error middleware hides stack in production. Use simple polling/refetch on status changes. Optimizer and mandi provider adapters are server-side. External provider failure uses labelled fixture data, never masquerades as live. Role-based navigation is UX only; API remains authority.
