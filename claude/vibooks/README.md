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

The plugin has two parts: a local MCP server, and skills that tell Claude how to
run Vibooks workflows with its own tools.

### Local MCP server

- Claude starts `node ${CLAUDE_PLUGIN_ROOT}/runtime/vibooks-mcp.mjs`, a readable
  source file in this folder that imports only Node.js built-ins. It talks to
  Claude over stdio. `runtime/test-vibooks-mcp.mjs` is the maintainers' test
  suite; Claude never runs it.
- Each Vibooks tool runs the user's installed `vibooks-cli` (or the program
  named by the `VIBOOKS_CLI` environment variable) without a shell, with the
  environment of the Claude session. The CLI calls the Vibooks API at the
  address the user configured: by default the Vibooks app on the same computer
  (`127.0.0.1`), or a Vibooks server the user set with `VIBOOKS_BASE_URL`. The
  CLI applies the user's saved Vibooks token; the MCP server never reads the
  token and refuses authorization headers in tool input.
- `vibooks_update_status` fetches only `https://vibooks.ai/downloads.json` and
  `https://vibooks.ai/skills/manifest.json`, refuses redirects, and sends
  nothing but a `VibooksMCP/<version>` user agent.
- Optional limits: `VIBOOKS_MCP_TIMEOUT_MS`, `VIBOOKS_MCP_MAX_OUTPUT_BYTES`,
  `VIBOOKS_MCP_MAX_INPUT_BYTES` and `VIBOOKS_MCP_UPDATE_FETCH_TIMEOUT_MS`.
- `vibooks_invoke` refuses any operation whose HTTP method is not GET, HEAD or
  OPTIONS unless `confirmMutation=true`. The skills set it only for bookkeeping actions
  the user asked for, and Vibooks itself requires a reason, and for destructive
  actions a confirmation phrase, before high-risk changes.

### Skills

- **Installing Vibooks.** When the user asks for Vibooks work and Vibooks is
  not installed, the skills have Claude run the official installer for the user's
  system: `brew install` from the `vibooks-ai/tap` Homebrew tap (Homebrew
  fetches it from GitHub), `curl -fsSL https://vibooks.ai/install.sh | sh`, or, on Windows,
  `powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://vibooks.ai/install.ps1 | iex"`. The installers download
  Vibooks packages from `vibooks.ai` and `downloads.vibooks.ai`. The
  skills also start the app (for example `open -a Vibooks` or
  `systemctl --user start vibooks`). App data is removed only when the user
  asks for a clean reinstall.
- **Direct API fallback.** When `vibooks-cli` cannot run, the skills have Claude
  call the Vibooks API with `curl`, loading the token from the user's saved
  `vibooks-agent.env` file inside each command and sending it only to the
  `VIBOOKS_BASE_URL` in that file. The token is never shown.
- **Update check cache.** The skills keep the last update check in
  `${XDG_CONFIG_HOME:-~/.config}/vibooks/update-check.json`
  (`%APPDATA%/vibooks/update-check.json` on Windows).
- **Network hosts.** The manifest declares `vibooks.ai` and
  `downloads.vibooks.ai` (update checks and official installers) and
  `127.0.0.1` (the Vibooks app's local API). A Vibooks server address the user
  configures, and the package managers the user already runs, are outside this
  list.
- **Data.** Books stay on the user's computer by default. The plugin sends no
  bookkeeping data, documents, or tokens to Block Software. Vibooks operations
  the user approves, such as starting a licence trial or turning on cloud
  sync, contact Vibooks services, or the cloud storage the user chooses, through
  the app under the Vibooks privacy policy.

## Support

- Agent setup guide: https://vibooks.ai/agents/
- Support: https://vibooks.ai/support/
- Privacy policy: https://vibooks.ai/privacy/
- Source and issues: https://github.com/vibooks-ai/plugins
