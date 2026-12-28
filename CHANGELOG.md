# Changelog

All notable changes to the Vibooks Agent Plugin are documented here.

## [Unreleased]

- The Claude plugin folder follows the Claude plugin directory's checks: test files are outside the plugin, the manifest has no `network` field and names the documentation, support, privacy and terms pages, and the icon is at `.claude-plugin/icon.png`.
- The MCP server always works from its own plugin folder, whatever folder the client starts it in.

## [0.8.12] - 2026-12-25

- Security: the MCP tools use `vibooks-cli` only from version 1.5.3. Earlier versions can show the Vibooks token or send it to a network proxy. With an earlier version the tools call the local Vibooks API themselves and say how to update; without `vibooks-cli` nothing changes. A Vibooks server on another computer needs `vibooks-cli` 1.5.3.
- Security: the token never appears in an answer that comes from `vibooks-cli`, whatever the command prints.
- `vibooks_update_status` names `vibooks-cli` 1.5.3 as the first version to use.
- A path parameter can be written `book_id` or `bookId`, with `vibooks-cli` and without it.
- Bundles the Vibooks skill 1.6.9 for App 1.6.10:
  - Direct requests with `curl` never go through a proxy and never carry the token in the command's arguments. The skill no longer tells the agent to run `vibooks-cli auth export-session`.
  - Restoring a deleted tax code, and deactivating a tax code instead of deleting it.
  - App 1.6.10 refuses an empty record id; the amounts of a settlement change only their own line.

## [0.8.11] - 2026-12-24

- Bundles the Vibooks skill 1.6.8 for App 1.6.9:
  - United States: sales tax by state agency with its own returns and payments, the tax classification with its chart template and tax return lines, and 1099-NEC contractor totals.
  - One receipt or payment for several invoices or bills, bank statement import and matching, and what to check again after a correction.
  - Credit notes, vendor credits and tax in foreign currencies; corrections that keep accounts, dimensions and attachments.
  - Purchases without a receipt, asset or expense, and the order of requests that sets up a new book.
  - App 1.6.9 refuses request fields it does not know: read the operation's schema before a write.

## [0.8.10] - 2026-12-18

- `vibooks-cli` becomes optional (App 1.6.8):
  - When `vibooks-cli` is not installed or cannot start (for example Windows Smart App Control blocks it), every MCP tool except the update check's CLI version calls the official local Vibooks API itself, with the connection the Vibooks app saves for agents (`vibooks-agent.env`). The token goes only to Vibooks on the same computer, redirects are refused, the token never appears in an answer, and writes still need `confirmMutation=true`. Each answer names its `transport`; `VIBOOKS_MCP_TRANSPORT=cli` or `api` forces one.
  - `vibooks_verify` without the CLI makes the same checks and report as `vibooks-cli verify --json`.
  - Requests to the local API never go through an HTTP proxy, never follow a redirect, and refuse headers that set the connection or the message framing.

## [0.8.9] - 2026-12-18

- Bundles the Vibooks skill 1.6.7 for App 1.6.8:
  - Canadian provincial sales tax: QST, PST and RST codes and their treatment, separate GST and QST lines on Québec returns, the separately filed PST or RST, classifying a hand-made combined tax code and correcting documents when the classification is refused, and non-recoverable provincial tax in a fixed asset's cost.
  - vibooks-cli and the local API are two equal paths, including trial start and licence reads through the API.
  - Documents load nothing from the internet: embed pictures and read `external_references`.
  - A tax code given as rules covers only the sides given.
  - Vibooks produces no RL-1 slip, because Revenu Québec requires authorized software.

## [0.8.8] - 2026-12-10

- Prepares the Claude wrapper for the Claude plugin directory:
  - `claude/vibooks/` now carries real copies of the shared assets, docs, runtime, and skills instead of symlinks, kept in sync by `scripts/sync-codex-wrapper.sh` and checked by `npm run check:public`.
  - The Claude plugin folder has its own README describing what the plugin runs, sends, and fetches, and its manifest sets the Vibooks logo as the icon and declares the hosts it reaches (`vibooks.ai`, `downloads.vibooks.ai`, `127.0.0.1`).

## [0.8.7] - 2026-12-09

- Bundles the Vibooks skill 1.6.6 for App 1.6.7:
  - In an active License status, `license.ends_at` is the date included updates end and `license.book_country_scope` the book countries; the licence holder's name and email (`license.customer_name`, `license.customer_email`) are personal data, returned only to admin-scope callers, that the agent never repeats, logs or forwards.

## [0.8.6] - 2026-12-09

- Bundles the Vibooks skill 1.6.5 for App 1.6.6:
  - The Overview's income-tax estimate uses the rate set in the book; the Canada, United States and Japan profiles explain what it does and does not include.
  - 2027 pay-statement intervals and Canadian payroll rule coverage: for a pay date Vibooks has no installed rules for, the agent records the payroll provider's or accountant's results instead of calculating, and reads the coverage notices and `certification_correction` rule releases.
  - Québec HSF: Vibooks does not apply the primary-sector (agriculture, forestry and fishing) holiday; agents record the actual contribution.
  - The 2026 RQ file leaves out later-year payroll and exact reversals; finish 2026 RQ allocations and corrections before recording the January 2027 remittance.

## [0.8.5] - 2026-12-08

- Bundles the Vibooks skill 1.6.4:
  - When `vibooks-cli` cannot run on a computer (for example Windows Smart App Control blocks `vibooks-cli.exe`), the agent calls the Vibooks local API directly and never asks the person to turn off a security control.
  - The agent loads the saved local token inside each command and never shows it.
  - The plugin's MCP tools also need `vibooks-cli`, so on such a computer the agent uses direct calls and keeps the plugin's write rule: it writes only what the person authorized.

## [0.8.4] - 2026-11-24

- Bundles the Vibooks skill 1.6.3 for App 1.6.5:
  - An accountant's or payroll provider's results are recorded as payroll runs (`payroll-runs:recordExternal`) in every market, under any license with payroll; Canadian Payroll is needed only for the in-app Canadian calculation. Before App 1.6.5, the skill asks the user to update, or records a journal entry meanwhile.
  - Printed customer notes and the book's confirmed payment instructions on invoices.
  - Document memos versus printed line text, status tokens and template checks.
  - The next fiscal year task and the facts a posting refusal returns.
  - Canadian payroll correction rules live in the Canada profile.

## [0.8.3] - 2026-11-19

- Bundles the Vibooks skill 1.6.2 for App 1.6.4:
  - A payroll run without a current pay statement is reversed without pay statement facts.
  - Payroll corrections that recalculate nothing need only the payroll module.
  - Vacation pay calculations need Canadian Payroll for the Company, and the skill explains how to hand the vacation balance off to a payroll provider.
  - Year-end acknowledgements and history or tax-form adjustment reversals work without Canadian Payroll.
  - A Company subscription never authorizes native Canadian Payroll.

## [0.8.2] - 2026-11-16

- Security: MCP tools pass every value to `vibooks-cli` as a plain value.
  Option values use the single-argument `--flag=value` form and positionals
  follow `--`. Operation selectors and schema names that start with `-`,
  non-HTTP methods, routes that do not start with `/`, invalid header names,
  and `Authorization` or `Proxy-Authorization` headers are refused before
  `vibooks-cli` runs. Before, a crafted selector could reach `vibooks-cli` as an
  option and select a credential the MCP keeps away from agents. Use
  `vibooks-cli` 1.5.2 or later, which also keeps saved credentials on the
  address they were saved for.

## [0.8.1] - 2026-11-16

- Refresh the bundled Vibooks skill (1.6.1) to match Vibooks 1.6.3.
- Bookkeeping guidance follows the 1.6.3 posting and verification rules:
  foreign funds stay in their own currency through deposits, transfers,
  statement lines and settlements; reversing a filed tax return, reverse-charge
  purchases and period locks; inventory opening stock as its own step and
  inventory costing on its own date.
- Canadian payroll: payroll corrections keep posted accounts, a run with a pay
  statement is replaced only by a Vibooks calculation, monthly vacation
  reassessments reissue later pay statements, and the Quebec HSF employer
  setting.
- When the desktop's local service cannot start, the agent sends the person to
  the app's own screen instead of retrying.

## [0.8.0] - 2026-10-29

- Refresh the bundled Vibooks skill (1.6.0) to match Vibooks 1.6.0. License
  commands against a Vibooks that manages its own License need `vibooks-cli`
  1.5.0 or later.
- Vibooks holds the License itself, so a Vibooks on a server keeps its own
  seat. After an upgrade the existing License is handed over once; nothing is
  restarted.
- The agent never asks for, reads or types a License key. The person runs
  key commands in their own terminal, where vibooks-cli asks for the key
  without showing it.
- Read-only License states keep the books unchanged and readable; the guide
  covers recovery on the same computer and moving a License to a server or a
  container.

## [0.7.0] - 2026-10-26

- Refresh the bundled Vibooks skill (1.5.0) to match Vibooks 1.5.2. Use
  `vibooks-cli` 1.4.0 or later.
- Canadian payroll on Linux: Vibooks runs its own helper for the SIN vault and
  for T4 and ROE files, so headless installs no longer need the desktop app.
  The agent explains where the key is kept and never reads key files.
- Employees who have not given their SIN: the T4 is still filed on time with
  zeros in box 12, each request for the SIN is logged, and once the SIN is
  given the agent walks the person through the follow-up (amended T4, filing
  and corrected employee copies). An ROE waits for the SIN.
- Pay statements print amounts in the statement's own language form (for
  example `1 435,28 $` in French) and agents quote them as printed.
  Supplementary pay-statement facts are plain decimal numbers.
- An API token's secret is shown only once; a lost secret means a new token.
- Receivables and payables: amounts collected without a matching invoice or
  bill must fit what is still owed, inactive customers and vendors take no new
  documents, and corrections stay in their own open period. Documents an
  earlier version accepted but that are now refused appear as a Housekeeping
  task, explained one by one.
- Tax-code corrections of posted documents are refused in a closed period or
  a filed tax return; a credit note and a corrected document are used instead.

## [0.6.0] - 2026-10-24

- Refresh the bundled Vibooks skill (1.4.0) to match Vibooks 1.5.1. Use
  `vibooks-cli` 1.4.0 or later.
- Canadian payroll: employee SINs are kept in the book, encrypted, with a
  SIN vault and a recovery key, so T4 and ROE exports never prompt for a SIN.
  Pay statements drawn up before Vibooks 1.5.1 that print a rate or hours
  different from the agreed values are listed in a notice, explained row by
  row.
- API access: the person reviews the access listed for their book, revokes
  what they do not recognise and confirms the rest. When data was saved by a
  newer Vibooks, the agent tells the person to update Vibooks and changes
  nothing.
- Amounts are sent in whole units of their currency's precision; a finer
  amount is refused rather than rounded, and precision corrections on
  Standard and Strict books need approval. Book imports keep the source
  book's approval level unless the person says otherwise.
- Filing a tax return moves the tax into a settlement liability; returns an
  earlier version filed straight to a payment account appear as a High task.
- Agents read each book's open tasks at the first work in that book, before
  posting, reconciling or closing, and after switching books.
- Name the `vibooks-cli` 1.4.0 commands for access confirmation, agent
  enrollment confirmation, refused data and book time zones.

## [0.5.1] - 2026-10-19

- The ChatGPT plugin listing uses the subtitle "AI bookkeeping from documents"
  and links support at https://vibooks.ai/support/, as the OpenAI directory
  now requires.

## [0.5.0] - 2026-10-12

- Refresh the bundled Vibooks skill (1.3.0): everything can be done through
  the API, and a token acts as its person. Weighty steps need the person's
  reason (and destructive ones the confirmation phrase from their preview);
  Light books let the person approve their own requests, and Standard or
  Strict books need another approver. Each Book has its own time zone, and
  "today" follows it. Use `vibooks-cli` 1.3.0 or later.
- Match Vibooks 1.5.0: refunds matched to the advances or deposits they
  return, approved correction of advances or deposits found in tax accounts,
  ordered tax posting runs and returns, and backup restore and other
  person-only operations left to the person.
- Foreign-currency documents and inventory cost: Vibooks places the rounding
  cent (or books it to realized exchange gain/loss), purchase returns leave
  stock at carrying cost, and the inventory valuation review stays with the
  person.
- Foreign-currency advances and deposits are used at their carrying amount,
  with the exchange difference booked by Vibooks, and foreign deposits
  recognise revenue at the deposit's rate.
- Settlements of foreign-currency invoices, bills, vendor credits and billed
  purchase receipts at their carrying amount; AR/AP aging, Overview and
  customer and vendor balances in the Book's currency; count-only tasks and
  cancelled vendor credits shown as closed.

## [0.4.0] - 2026-09-21

- Prepare the `0.4.0` release from the public `0.3.4` baseline; intermediate
  workspace version numbers were development iterations and were not releases.
- Add the complete Canadian payroll workflow to the bundled Vibooks skill,
  including authority-owned statutory release selection, employee setup, pay
  runs, vacation and insurance treatment, pay statements, retained corrections,
  remittances, year-end records, and fail-closed unsupported special-pay cases.
- Expand source-aware bookkeeping guidance for opening facts, journal currency,
  customer invoicing, accountant report access, verification, reconciliation,
  close, and immutable correction identities.
- Document Small Business trial and subscription behavior, company and Book
  capacity, country scope, quota changes, renewal, recovery, and cancellation.
- Add English Codex setup and first-use routing guidance, explain plugin skill
  updates, and honor the update-check cache without installing duplicate skills.

## [0.3.4] - 2026-08-11

- Add a repeatable OpenAI skills-only package build instead of relying on a
  hand-modified marketplace ZIP.
- Omit unsupported MCP and screenshot configuration from OpenAI ZIP uploads
  while preserving the full repository-installed Codex plugin.
- Use the upload-safe product logo for the composer icon and include supported
  OpenAI interface metadata for every bundled skill.

## [0.3.3] - 2026-08-11

- Distinguish plugin mode from standalone skill installation and updates.
- Treat the bundled Vibooks workflow as already installed for plugin users and
  route plugin updates through the host client's plugin manager.
- Clarify marketplace copy that Vibooks is professional bookkeeping software
  used with AI agents, not only a prompt or bookkeeping helper.
- Lead human-facing marketplace cards with the source-document-to-reconciled-
  books outcome while keeping manifest metadata optimized for plugin discovery.

## [0.3.2] - 2026-08-10

- Refresh the bundled Vibooks skill with jurisdiction-sensitive statement-
  evidence guidance for Canada, the United States, and uncovered countries.
- Treat bank and card statements as evidence of observable account movement and
  reconciliation without using them as blanket support for business purpose,
  recognition timing, deductions, or commodity-tax claims.
- Separate payment or receipt support, business-nature support, recognition-date
  support, and jurisdictional tax-documentation support in evidence reviews.
- Distinguish per-line transaction and posting dates from statement closing
  dates, and preserve unresolved genuine movements without guessing their
  classification or tax treatment.

## [0.3.1] - 2026-08-10

- Use newline-delimited JSON-RPC for standards-compliant MCP stdio transport.
- Restrict update manifest requests to approved Vibooks HTTPS endpoints.
- Add standalone repository licensing, security, CI, and release metadata.

## [0.3.0] - 2026-08-06

- Add the portable Agent Plugins 1.0 package.
- Package Codex and Claude Code wrappers from the shared Vibooks workflows.
- Add local MCP tools for readiness, discovery, controlled writes, review, and update status.

[Unreleased]: https://github.com/vibooks-ai/plugins/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/vibooks-ai/plugins/compare/v0.3.4...v0.4.0
[0.3.4]: https://github.com/vibooks-ai/plugins/compare/v0.3.3...v0.3.4
[0.3.3]: https://github.com/vibooks-ai/plugins/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/vibooks-ai/plugins/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/vibooks-ai/plugins/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/vibooks-ai/plugins/releases/tag/v0.3.0
