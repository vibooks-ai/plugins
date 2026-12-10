# Vibooks Agent Plugin

Vibooks is professional bookkeeping software for small businesses and
bookkeeping firms. With your own AI agent, it turns receipts, bills, invoices,
and bank or card statements into reviewable, reconciled books.

The plugin helps an agent:

- install, start, or reconnect Vibooks and `vibooks-cli`
- record source-aware bookkeeping through first-class Vibooks workflows
- reconcile bank and credit-card statements and prepare for month end
- independently review posted bookkeeping against original evidence
- check product, CLI, skill, and plugin update status

Books stay on the user's device by default. The plugin uses official Vibooks
API and CLI paths, never direct database access, and requires explicit approval
before non-read-only operations.

## Install The Portable Plugin

The repository root implements the
[Agent Plugins 1.0.0 specification](https://agent-plugins.org/specification).
Install `https://github.com/vibooks-ai/plugins` as a Git-backed plugin, or clone
the repository and load its root as a local plugin. The portable package
includes Agent Skills and a local stdio MCP server. The MCP server requires
Node.js 18 or later.

The portable package is currently intended for clients listed by the Agent
Plugins project, including VS Code, Cursor, GitHub Copilot, ChatGPT and Codex,
Kiro, Hermes Agent, and OpenClaw. Follow the
[client-specific setup instructions](https://agent-plugins.org/compatible-clients)
for discovery and installation.

## Install For Codex

From any directory:

```bash
codex plugin marketplace add vibooks-ai/plugins
codex plugin add vibooks@vibooks
```

Start a new task after installation, then invoke the plugin as `@vibooks` or
ask for one of its bookkeeping workflows in plain language.

## Install For Claude Code

From any directory:

```bash
claude plugin marketplace add vibooks-ai/plugins
claude plugin install vibooks@vibooks
```

Reload plugins after installation. Task-oriented skills include:

- `/vibooks:setup`
- `/vibooks:bookkeep-documents`
- `/vibooks:reconcile-close`
- `/vibooks:review-books`

## Example Requests

- Set up Vibooks on this computer and verify it is ready for bookkeeping.
- Record the receipts, bills, invoices, and statements in this folder in Vibooks.
- Reconcile my bank and card statements and prepare a month-end review.
- Independently review the posted bookkeeping against the original evidence.

## Repository Layout

- `plugin.json`, `mcp.json`, `skills/`, and `runtime/`: portable Agent Plugin.
- `assets/` and `docs/`: shared public listing assets and documentation.
- `codex/vibooks/`: materialized Codex wrapper.
- `claude/vibooks/`: materialized Claude wrapper, also the Claude plugin directory submission folder, with its own `README.md`.
- `.agents/` and `.claude-plugin/`: standalone marketplace entries.
- `.github/workflows/`: public repository validation.
- `submission/`: public marketplace submission materials.
- `scripts/`: synchronization, validation, and release checks.

The repository-root portable package is the editing source of truth. After
editing shared assets, docs, runtime code, or skills, refresh both wrapper copies:

```bash
scripts/sync-codex-wrapper.sh
```

## Validate

Install maintainer-only validation dependencies once:

```bash
npm ci
```

Then run the complete portable check:

```bash
npm run check
```

`npm run check` also builds the OpenAI directory's skills-only upload at
`dist/vibooks-openai-<version>.zip`. That package intentionally omits the local
MCP server and screenshots because ZIP uploads currently accept skills only.

When the platform CLIs are available, also run:

```bash
python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/plugin-creator/scripts/validate_plugin.py" codex/vibooks
claude plugin validate --strict .
claude plugin validate --strict claude/vibooks
```

## Release

Use one version for the portable package and both wrappers:

```bash
npm run version:set -- 0.3.1
scripts/sync-codex-wrapper.sh
npm run check
git tag v0.3.1
```

Push the commit before its matching tag. GitHub Actions runs the portable
release checks for pull requests, `main`, and version tags.

## Support And Security

- Product and installation support: https://vibooks.ai/support/
- Agent setup guide: https://vibooks.ai/agents/
- Private vulnerability reports: see [SECURITY.md](SECURITY.md)

## License

This repository is licensed under the Apache License 2.0. The license covers
the plugin code, packaged skills, and repository documentation. It does not
grant rights to the Vibooks application, hosted services, product licenses, or
Block Software Inc. trademarks.
