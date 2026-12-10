# Vibooks for Claude

Vibooks is professional bookkeeping software for small businesses and
bookkeeping firms. This plugin lets Claude turn receipts, bills, invoices, and
bank or card statements into reviewable, reconciled books in the Vibooks app on
the user's own computer.

## Skills

- `/vibooks:setup`: install, start, reconnect, or verify Vibooks and its access.
- `/vibooks:bookkeep-documents`: record source documents through proper
  bookkeeping workflows.
- `/vibooks:reconcile-close`: reconcile bank and card statements and prepare
  for month end.
- `/vibooks:review-books`: independently review posted bookkeeping against the
  original evidence, without changing the book.
- `vibooks`: the core Vibooks workflow that the task skills build on.

## Install

In Claude Code:

```
/plugin install vibooks --marketplace vibooks-ai/plugins
```

## Requirements

- The Vibooks desktop app or headless package, from https://vibooks.ai/.
- `vibooks-cli` for the plugin's MCP tools. When `vibooks-cli` cannot run, the
  skills call the Vibooks local API directly instead.
- Node.js 18 or later for the local MCP server.

The local MCP server works in Claude Code and in Cowork sessions that run on
the user's computer. In Claude chat, the skills load and the local MCP server
does not.

## What the plugin runs, sends, and fetches

- **Local MCP server.** Claude starts
  `node ${CLAUDE_PLUGIN_ROOT}/runtime/vibooks-mcp.mjs`, a readable source file
  in this folder with no dependencies to install. It talks to Claude over stdio.
- **`vibooks-cli`.** Each MCP tool runs the user's installed `vibooks-cli`
  (or the path in the `VIBOOKS_CLI` environment variable) without a shell. The
  CLI calls the Vibooks app's local API on the same computer and applies the user's
  saved local Vibooks token itself; the MCP server never reads or handles the
  token and refuses authorization headers in tool input.
- **Update checks.** The `vibooks_update_status` tool fetches only
  `https://vibooks.ai/downloads.json` and
  `https://vibooks.ai/skills/manifest.json`, refuses redirects, and sends no
  bookkeeping data.
- **Writes need approval.** Any operation that is not read-only requires
  `confirmMutation=true`, which the skills set only after the user authorizes
  that write.
- **Installing Vibooks.** When Vibooks is missing, the setup skill explains how
  to install it from official Vibooks sources (the vibooks.ai install scripts and
  downloads, or the `vibooks-ai/tap` Homebrew tap) and asks the user before
  installing anything. The plugin itself downloads and installs nothing.
- **Network hosts.** The manifest declares `vibooks.ai` and
  `downloads.vibooks.ai` (update checks and official installers) and
  `127.0.0.1` (the Vibooks app's local API on the user's computer).
- **Data.** Books stay on the user's computer by default. The plugin sends no
  bookkeeping data, documents, or tokens to Block Software or any other service.

## Support

- Agent setup guide: https://vibooks.ai/agents/
- Support: https://vibooks.ai/support/
- Privacy policy: https://vibooks.ai/privacy/
- Source and issues: https://github.com/vibooks-ai/plugins
