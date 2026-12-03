# Plugins and MCP policy
Owner: TL | Version: 1.0 | Status: Proposed; connections unverified | Updated: 2026-12-03
Dependencies: HACKATHON_CONTEXT.md, AGENTS.md

| Integration | Purpose | Recommended access |
|---|---|---|
| GitHub | Repository, commits, PRs, CI | All within repository permissions |
| Context7 | Current library documentation | TL, DEV1; others as useful |
| MongoDB Atlas | Schema/index inspection, database operations | TL only |
| Vercel | Deployment and build logs | TL only for deployment; DEV3 validates app |
| Playwright MCP | Browser testing | DEV3; optional |
| Stitch | Design generation | DEV2 |
| Filesystem | Scoped local project access | Each member's assigned workspace |
| Sequential Thinking MCP | Optional planning aid | TL |

GitHub, Context7, Vercel and MongoDB Atlas were found in the ChatGPT plugin directory; installation/connection not confirmed. Other MCP availability and setup not verified. ChatGPT plugins and Codex MCP configurations are separate. No integration is mandatory for the MVP if equivalent manual workflow exists.

## Setup
Install/authorize selected ChatGPT plugins through Settings > Plugins or the plugin directory. For Codex, consult current official provider instructions and configure only approved servers; verify each with a harmless read-only operation. Do not copy tokens into prompts, Markdown, repository or logs. Use least privilege, scoped credentials and development resources. Do not grant production write access to other members. All external mutations follow human approval and role boundaries. TL controls database writes/configuration and deployment. Revoke unused access after the event.

## Fallbacks
Documentation: official library docs. GitHub: Git CLI or agreed file transfer if unavailable. Atlas: TL uses official dashboard/driver. Vercel: TL uses dashboard/CLI, local demo if deployment fails. Browser QA: manual testing. Stitch: alternate design AI. AI limits: backup tool or manual work. Never spend excessive hackathon time configuring optional tools.
