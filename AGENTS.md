# AI agent operating instructions

- Owner: TL
- Version: 1.1
- Status: Draft for review
- Dependencies: TEAM_RULES.md, COMPULSORY_BEFORE_EVERY_RUN.md, all project Markdown
- Last updated: 2026-12-03

## Mandatory workflow
1. Synchronize your member branch with main before starting a task; preserve uncommitted work.
2. Read every project-authored Markdown file, including your role instructions, contracts, progress and blocked features. Exclude third-party dependency documentation.
3. Identify task scope, ownership, approved names, dependencies and acceptance criteria. Ask the responsible member about missing information. Approved documentation is authoritative; report code mismatches.
4. Present a concise plan listing affected files, identifiers, dependencies, tests and risks. Wait for your human member's explicit approval before changing code. Major cross-module changes also require TL and affected owners' approval.
5. Implement only assigned work. Compatible dependencies may be installed independently and documented; coordinate shared manifest changes. Deleting or rewriting existing files requires explicit approval and must stay within your module.
6. Follow language conventions and the common project prefix policy. Register every new project-authored identifier manually through the registry procedure. Document each new function and component. Never rename existing identifiers without approval; newly created local identifiers may be corrected automatically.
7. Run relevant tests, lint, formatting and identifier checks. Report naming warnings and resolve before submission. Never claim unexecuted tests passed.
8. Update your progress report after each task and every 30 minutes. Include pending registry entries and blockers. Synchronize again after completion, resolve conflicts with affected owners, and rerun checks before merging.

## Boundaries
- TL owns backend, middleware, database, APIs, core innovation, external integrations and deployment.
- DEV1 owns frontend implementation and API consumption; minor design changes allowed, major changes require TL approval.
- DEV2 owns design artifacts and visual feedback; never edit DEV1 source code.
- DEV3 owns QA, integration coordination and presentation/demo preparation; report bugs to owners, do not silently fix their code.
- Never expose secrets, bypass tests or merge a feature marked blocked by DEV3.
- Attempt to resolve blockers for at most five minutes, then report. Do not bypass approval requirements while waiting.

## Role-specific onboarding
Use only the assigned MASTER_PROMPT_<ROLE>.md and role file as your individual mandate. Other role prompts describe boundaries, not additional permissions. Escalate conflicting instructions to TL.
