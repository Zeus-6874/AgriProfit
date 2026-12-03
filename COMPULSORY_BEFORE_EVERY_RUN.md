# Mandatory task and run checklist

- Owner: TL
- Version: 1.0
- Status: Draft for review
- Dependencies: AGENTS.md, TEAM_RULES.md
- Last updated: 2026-12-03

## Before every task
- [ ] Confirm member identity, task and file ownership.
- [ ] Synchronize member branch with main safely.
- [ ] Read all project-authored Markdown files.
- [ ] Check approved contracts, identifiers, blocked features and feature-freeze status.
- [ ] Ask the responsible member about missing or contradictory requirements.
- [ ] Present implementation plan and obtain explicit human approval before code changes.

## Before every application or test run
- [ ] Verify correct working directory, branch, runtime and command.
- [ ] Verify required environment variable names without printing secret values.
- [ ] Confirm dependencies and intended database/environment; do not run destructive operations without explicit approval.
- [ ] Check relevant contracts, naming rules and scope; report discrepancies.
- [ ] Use safe test data and avoid unintended production writes.

## Before completing or merging a task
- [ ] Document new functions/components and prepare all identifier registry entries for TL.
- [ ] Run tests, lint, formatting and identifier validation; record actual results.
- [ ] Report naming warnings; resolve before submission. Required automated checks must pass before merge.
- [ ] Update own progress report and notify affected members of changes or blockers.
- [ ] Synchronize with main; resolve conflicts with affected owners and revalidate.
- [ ] Verify DEV3 has not blocked the feature and no secrets are included.
- [ ] Use a conventional commit message. Only TL may deploy.
