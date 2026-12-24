# United States SMB Jurisdiction Profile

Profile id: `us_smb`

Status: `skill_guided`

Scope: ordinary United States small-business bookkeeping on the current shipped
Vibooks product, with conservative treatment of state and local tax variation.
This profile is not a full 50-state filing handbook.

## Contents

- Use this profile when
- Authority order
- Reporting-basis default
- Evidence sufficiency and statement rules
- Current-product routing
- Chart-of-accounts rules
- Tax classification, US chart template and tax return lines
- Tax control accounts and tax codes
- Sales tax agencies, returns and payments
- Writing off a bad debt
- 1099-NEC contractor totals
- Accountant handoff package
- Account numbering guidance
- Units of measure
- Stop and ask when
- Do not do
- Future product mapping
- Reference points

## Use This Profile When

- the book or company country is the United States
- the business facts clearly show US bookkeeping context
- the business is an ordinary small business rather than a nonprofit, public
  company, broker-dealer, insurer, or other specialized reporting entity

Do not choose this profile merely because the operator is American.

## Authority Order

Use these sources in order:

1. explicit Vibooks company or book setup already saved
2. real state registrations, payroll registrations, nexus footprint, and filing
   obligations
3. source documents and business profile details
4. explicit user instruction
5. current device country only as a last-resort bootstrap suggestion

If the business is in the United States but the relevant state or local tax
jurisdiction is still unclear, stop and ask before creating sales-tax master
data.

## Reporting-Basis Default

For ordinary small-business management books on the current shipped product,
Vibooks normally starts from `accrual` unless the user clearly wants
cash-basis bookkeeping.

Treat that as a Vibooks operating default for management books, not as a claim
that every US authoritative reporting or tax basis requires accrual.

Record the person's answer as the book's `accounting_method` (`accrual` or
`cash`; leave `not_set` until they answer); reports then default to it (see
`basis_source` in `references/workflows/verification.md`). The ledger itself
always records on accrual.

Use `cash` only when one of these is clearly true:

- the user explicitly wants cash-basis books
- the book is being kept primarily for a cash-basis tax workflow
- the business is simple enough that cash-basis books are the intended operating
  method

Rules:

- in the United States, GAAP is an accrual-based financial-reporting framework,
  but private companies are not automatically required to use GAAP
- for federal tax, the IRS allows cash, accrual, or hybrid methods as long as
  the method clearly reflects income and is used consistently
- when a lender, investor, owner, contract, tax preparer, regulator, or chosen
  reporting framework clearly requires a specific basis, follow that explicit
  requirement instead of treating the Vibooks default as authoritative
- when inventory or merchandise is an income-producing factor, treat inventory
  accounting as a higher-risk area and stop to confirm the intended method if
  the workflow is not obvious

## Evidence Sufficiency And Statement Rules

For ordinary United States small-business books, treat a legible financial
account statement as supporting evidence of payment only when it contains the
payment-method-specific facts required by current IRS guidance. Do not treat
proof that money moved as sufficient by itself to establish a deductible
business expense or the full accounting treatment.

Rules:

- retain the available sales slips, paid bills, invoices, receipts, deposit
  slips, cancelled checks, account statements, credit-card slips, contracts, or
  other contemporaneous records that support the book and tax-return entries
- for a check, require the statement to show the check number, amount, payee,
  and date the financial institution posted the check amount
- for an electronic funds transfer, require the amount transferred, payee, and
  date the financial institution posted the transfer
- for a credit-card payment, require the amount charged, payee, and transaction
  date; preserve a separately shown posting date for matching and reconciliation
- use those method-specific statement facts to support the payment conclusion;
  separately require evidence that the cost was incurred and had the stated
  business purpose before passing `business_nature_supported`
- do not mark a deduction or tax conclusion supported merely because a
  statement shows the amount, payee, and date; IRS guidance explicitly treats
  proof of payment alone as insufficient to establish entitlement to a
  deduction
- bank-originated fees or interest and clearly evidenced transfers between the
  book's own accounts may rely primarily on statement evidence when the full
  accounting treatment is apparent and no other applicable rule requires more
- for cash-basis books, statement evidence may support when an amount was paid
  or received; for accrual-basis books, use the underlying invoice, supply,
  service, delivery, or obligation evidence for recognition and cutoff
- federal income-tax recordkeeping does not resolve state or local sales-tax,
  use-tax, or regulated-industry evidence requirements; research the applicable
  authority when those rules affect the conclusion

If the statement supports payment but the business purpose, recognition date,
or applicable tax documentation remains unclear, keep the affected check
`warning`, `fail`, `needs_user`, or `unknown` rather than passing the item.

## Current-Product Routing

On the current shipped product, the United States is not yet a first-class
official jurisdiction preset. Use this routing:

1. create the company and book with `country = US` and, when the person
   knows it, the federal tax classification `tax_entity_type`
   (`sole_proprietorship`, `partnership`, `s_corporation`, `c_corporation`;
   a single-member LLC is `sole_proprietorship` unless it elected corporate
   treatment, a multi-member LLC is `partnership` unless it elected corporate
   treatment)
2. set the true operating currency, usually `USD`, in the accounting policy;
   until that policy exists the book has no currency and the 1099-NEC reads
   are refused (`INFORMATION_RETURN_CURRENCY_MISMATCH`)
3. choose the nearest official Vibooks industry preset when one clearly fits
4. preview and apply the US small-business chart template (see "Tax
   Classification, US Chart Template And Tax Return Lines" below), then add
   only the real federal, state, local, payroll, and industry balances the
   book actually needs
5. configure sales-tax master data only after the real state or local
   registration footprint is known

Do not claim that Vibooks has a built-in all-states US tax engine unless the
shipped product actually exposes one. Vibooks prepares no federal or state
return: the Tax Return Lines report groups book amounts by return line for the
person's tax preparer.

The Overview's income-tax estimate uses only the rate the person sets
(`income_tax_estimate` in the book settings); Vibooks has no US default rate
yet. A C corporation pays federal corporate income tax plus any state income
tax; a sole proprietorship, partnership, S corporation or most LLCs pass
income to the owners' personal returns at graduated rates (with
self-employment tax for sole proprietors and most partners and LLC members),
so one flat rate is only a rough planning figure.
State minimum, franchise or gross-receipts taxes do not depend on net income
and are not in the estimate. Ask for the rate the person's tax preparer uses.

Collections and bill payments: record a customer's check or ACH payment as a
`receipt` with `applications` naming the invoices it pays (read
`workspaces/receive-payment` first) and the check number or ACH trace in
`reference`; pay bills the same way with `workspaces/pay-bills` and a
`payment`, the check number in `reference` and each bill's own invoice number
in `vendor_invoice_number`. Paying a credit card (Amex, Visa and the like) is a
`transfer` from the checking account to the card account, never a vendor
payment to the card issuer.

## Chart-Of-Accounts Rules

- record the true company or book country as the United States
- set the real operating currency instead of assuming one from operator
  location
- start from the official Vibooks generic or industry preset, then add
  US-specific balances only where the business facts require them
- preserve one real account per real bank account, credit card, loan, payroll
  clearing balance, and tax-agency liability
- keep payroll liabilities, sales-tax liabilities, and income-tax liabilities
  separate; do not net them together into one generic tax bucket
- do not infer payroll or withholding from country alone; ask which vendors are
  contractors for Form 1099-NEC
- Vibooks calculates no US payroll: record the payroll provider's or
  accountant's results with `payroll-runs:recordExternal` (one run per
  employee from the provider's register, the book's own wage, employer-tax and
  liability accounts), and pay the IRS and the state agencies with an expense
  to those liability accounts

Common additions that may be appropriate when the business facts require them
include:

- state or local sales-tax payable balances
- payroll tax and withholding liabilities
- merchant clearing balances
- owner contribution, draw, or distribution balances

Do not create these just because they are common in US books. Create them only
when the real book needs them.

## Tax Classification, US Chart Template And Tax Return Lines

The book's `tax_entity_type` decides which chart template rows and which
return's lines apply. Never guess it: ask the person, or their tax preparer,
which federal return the business files. Changing it on an existing book is a
settings change (`PATCH /v1/books/{book_id}/settings`, admin authority, with
the book's approval rules); the chart template never writes it. A US book
without it gets the task "Set the tax classification".

**Chart template** (`template_id = us_smb_chart`, 4-digit codes):

- `POST /v1/books/{book_id}/chart-template:preview` with `partners` (names,
  for a partnership) and `sales_tax_states` (USPS codes of the states the
  business is registered in) returns the plan: each template row is
  `present_by_key`, `present_by_code`, `present_by_name`, `present_by_role`,
  `present_by_name_other_section` or `missing` with a proposed free code, plus
  the existing accounts no row matched. It writes nothing. Each existing
  account serves at most one row, and a code alone never matches: an account
  at a template code serves that row only when its role or its name says
  what the row is (1700 Employee Advances is not Loans to Shareholders, 3300
  Treasury Stock is not Dividends Paid, 3000 Opening Balance Equity is not
  Common Stock). Such an account is listed in `unmatched_existing` with
  `role: same_code`, the row's `template_key` and a `reason`
  (`name_says_other` with the `reason_word`, `name_does_not_say`,
  `row_served_by_other`, ...). The row stays `missing` with another code; if
  the account really is that row, leave the row out of `account_keys` and set
  the account's line with the tax-lines PUT below.
- `POST /v1/books/{book_id}/chart-template:apply` with the same inputs, the
  preview's `plan_digest`, optional `account_keys` (the missing rows to
  create; the default set otherwise) and `map_matched_accounts` creates only
  missing accounts. It never renames, recodes, reclassifies or deactivates an
  existing account. A different input after the preview is refused with
  `CHART_TEMPLATE_PLAN_STALE`; preview again. Run it again at any time: it
  creates nothing that is already there.
- Pass `sales_tax_states` only for states with a real registration; the plan
  matches existing `Sales Tax Payable - <state>` accounts by name.
- Keep distributions or draws in their own debit-normal equity account; one
  account that receives both contributions and distributions can carry only
  its net on a return line.

**Tax return lines** (line sets `us_sch_c`, `us_1065`, `us_1120s`,
`us_1120`; tax years 2025 and 2026):

- Each account has a default line from its template row or its type and
  report category. Read the effective mappings with
  `GET /v1/books/{book_id}/tax-lines/{line_set}/mappings`
  (`filter=unmapped` lists what still needs a line).
- Change one account with
  `PUT /v1/books/{book_id}/accounts/{account_id}/tax-lines/{line_set}`
  (`{"activity": {"line_key": ...}}` or `{"balance": ...}`; `null` returns
  the part to its default; `line_key = not_on_return` with a `reason` for an
  amount the return does not carry, such as federal income tax expense of a C
  corporation). Change many at once, all or none, with
  `POST /v1/books/{book_id}/tax-lines/{line_set}:batchSet`.
- `GET /v1/books/{book_id}/reports/tax-lines?fiscal_year_id=...` returns the
  fiscal year by line (JSON, `format=csv` or `format=xlsx`), the accounts
  behind each amount, the unmapped accounts, the equity activity and a
  reconciliation to book net income. The year must be a fiscal year of the
  book. Pick the line set's tax year from the year the return is for.
- After applying an industry preset, read `filter=unmapped` once: preset
  accounts such as 5075 Merchant Fees and 5085 Platform Commissions may have no
  line yet. Propose a line and let the person or their preparer confirm it.
- Review notes (book depreciation, 50% meals, charitable limits and others)
  mark amounts the preparer adjusts. They are book amounts, not tax amounts.
- Do not post closing entries to move distributions into capital: an entry
  only between equity accounts is left out of equity activity, but a combined
  closing entry that also closes income and expense accounts is not, and it
  hides the distributions from the year.
- Sales tax stays a liability. A seller-imposed sales tax that belongs in gross
  receipts is out of scope; tell the preparer.

Never say Vibooks "prepared", "completed" or "filed" a return. Say the report
"groups the book's amounts by return line for your tax preparer".

## Tax Control Accounts And Tax Codes

For ordinary US small-business books, treat general retail sales tax as a
state-and-local tax problem, not as one national federal sales-tax regime.

Current shipped-product-compatible default role for ordinary sales-tax
collection:

- payable control account:
  - name: `Sales Tax Payable`
  - `report_category`: `tax_payable`

Ordinary US sales-tax codes should usually be `sales` direction codes, not
`both`, because general retail sales tax is normally collected from customers
for remittance to a state or local agency rather than operated as a VAT-style
recoverable input tax.

Rules:

- create sales-tax master data only for real state or local agencies the
  business is registered with or clearly must collect for
- do not create one national catch-all US sales-tax code
- do not create purchase-side receivable tax balances unless the real legal
  treatment is a refundable or otherwise recoverable tax balance
- when the business pays sales tax on purchases in ordinary nonrecoverable
  situations, treat it as part of the cost or expense flow rather than forcing
  a fake recoverable sales-tax asset
- keep federal employment taxes, federal income taxes, and state sales taxes in
  separate account roles
- do not invent state or local sales-tax setup without the actual nexus,
  registration, and filing context
- from App 1.6.9 Vibooks adds the state and local parts of one tax code and
  rounds the sum once: never type a tax amount to fix a cent unless the paper
  document shows another tax

If the business has marketplace facilitator, exemption certificate, resale,
manufacturer exemption, or multi-state nexus complexity, stop and ask before
creating the tax model.

## Sales Tax Agencies, Returns And Payments

Prepare, file and pay sales tax returns as in Tax Returns of
`references/workflows/verification.md` (`:recordPayment`, `:linkPayment`).

A business that files with one agency can keep one combined return and one
settlement liability (`Sales Tax Owing`). A business that files with more
than one agency (for example the CDTFA in California and the Department of
Revenue in Washington):

- create one tax agency per agency
  (`POST /v1/books/{book_id}/tax-agencies` with `code`, `name`, `region`, and
  `create_settlement_account: {}` for its own settlement liability, or an
  existing liability the person names), then assign every tax code part
  (`GET /v1/books/{book_id}/tax-agencies:assignments`, `POST /v1/books/{book_id}/tax-agencies:assign`), active
  and inactive codes alike. Never guess an agency from a code's name or rate:
  ask the person. A new tax code in such a book names its `agency_id` (or one
  per component)
- each return then names its `agency_id` and settles into that agency's
  account; omit `offset_account_id`. Agency returns wait until every part
  has an agency (`TAX_AGENCY_ASSIGNMENT_INCOMPLETE`, task
  `tax_agency_setup`, item `assignment_incomplete`)

A sale entered without a tax code appears in no return. When the form asks for
total or exempt sales, take them from the income reports and say so; never
present a return's taxable amount as all sales of the period.

Tell the person before creating the first agency: a book with tax agencies
cannot go back to Vibooks 1.6.8. Its backups are bundle version 8, which 1.6.8
refuses (`BUNDLE_NEWER_THAN_APP`); keep a backup made before the first agency
if they may need to.

To move to agencies in a book that filed combined returns:

- file the last combined return in this version, through a date where the
  agencies' periods end, and discard any combined draft
  (`DELETE /v1/books/{book_id}/tax-returns/{id}`)
- read `GET /v1/books/{book_id}/tax-agencies` → `cutover_readiness`, tell the person the
  cut-over date (the day after that return), then create the agencies. A
  return filed by an earlier version is reversed and filed again first
  (`reason` `filed_before_this_version`)

Agency returns start on or after the cut-over. Vibooks never divides a
combined return between agencies. Anything dated before the cut-over that is
posted later shows in the tax summary's `combined_refiling` and in the task
item `combined_refiling_needed`: reverse the latest combined return and file
it again, and tell the person it is not on any agency return, so they report
it to the state themselves. Combined returns are filed again oldest first:
follow the task's `review.next_step` and open `review.next_return_id`. While a
reversed combined return is listed with `blocked_by_return_id`, a later
combined return still stands; reverse that one first (re-filing is refused
with `TAX_POSTING_OUT_OF_ORDER` until then). Each item lists its own tax
lines, no line is in two items, and the items add up to `net_amount`, so tell
the person each item once. If a state's period started before the cut-over,
the first agency return covers only the days from the cut-over
(`coverage_start`); the person adds the earlier days from the combined
returns.

A part already reported on an agency return moves to another agency only
through a replacement tax code (`tax-codes/{id}:supersede`). A tax code whose
parts go to different agencies (for example a Colorado state + Denver code)
needs one account per agency's component; if Vibooks refuses an assignment
for a shared account (`TAX_CODE_AGENCY_ACCOUNT_SHARED`), replace the code by
rules with separate accounts. If a return is refused because a document's tax
part can't be determined (`TAX_AGENCY_PART_UNDETERMINED`, naming the
document), correct that document; never move the amount by a journal guess.
While an agency's return is refused that way, its row in the tax summary's
`by_agency` has `part_undetermined: true` and no unfiled amount, and
`totals.part_undetermined` is true with the agency in
`totals.undetermined_agency_ids`: `totals.unfiled_tax_owing_total` then leaves
that agency out, so never report it as the whole amount owing.

## Writing Off A Bad Debt

Vibooks has no write-off on the invoice itself yet. Ask the person before you
write one off: that the customer will not pay, the date, and whether the books
are kept on the accrual or the cash basis. Then, on the write-off date:

1. Both bases: `POST /v1/books/{book_id}/invoices/{invoice_id}:credit-note`
   with `credit_amount` = the open amount and the reason. It closes the
   invoice, takes the unpaid sale out of sales and its sales tax out of the
   tax payable, and returns no goods to stock.
2. Accrual only: a journal entry, debit `Bad Debts` (template key
   `bad_debts`), credit the sales accounts the credit note's entry debited,
   for the same amounts, without the tax. The sale stays in income and the
   loss is an expense.

On the cash basis stop after step 1: the sale was never income, so there is no
bad-debt expense, and the journal would overstate both sales and expenses.

- Sales tax: the return of the write-off date shows lower taxable sales, not a
  bad-debt deduction. States set their own conditions, and some returns ask
  for the deduction on its own line: tell the person to check with their tax
  preparer before filing.
- Do not send the credit note to the customer: the debt is still owed.
- Do not write off with a journal against accounts receivable: it posts, but
  the invoice stays open and the tax summary does not change. A
  receipt into `Bad Debts` (`BANK_ACCOUNT_REQUIRED`) and a credit note line on
  it (`ACCOUNT_TYPE_MISMATCH`) are refused.

## 1099-NEC Contractor Totals

Vibooks answers "who gets a 1099 this year, and for how much?" for a US book
kept in USD. It counts what was paid in the calendar year (the payment date,
never the bill date), by contractor. It files nothing and sends no copies:
say "the totals for Form 1099-NEC", never "filed", "issued" or "sent".
`GET /v1/information-return-regimes/us_1099_nec` gives the threshold (600.00
for payments of 2025, 2,000.00 for 2026), the due date and the backup
withholding rate of each year.

**Taxpayer numbers.** Never read a TIN from a Form W-9 or open a W-9 that
shows one. Never ask for, repeat or accept a full TIN in chat; the type (SSN,
EIN, ITIN, ATIN) and the last four digits are fine. The person enters the full
number in Vibooks (`Reports` > `1099-NEC Summary` > `Enter TIN`). Never
prepare, write, open, read, upload or quote a TIN import file or a full-TIN
export file: give the person its path. Never put a TIN in any field of a
vendor: a contractor's is refused (`VENDOR_TAX_ID_IS_TIN` on `tax_id`,
`full_tin_not_accepted` elsewhere), and an SSN spelling is refused as any
vendor's `tax_id`.

**Set up once:**

On a book that has not been set up, begin with the summary (below). It names
who and what nobody has decided about; settle these first, until both lists
are empty:

- `undecided_vendors`: vendors without a decision whose payments, once someone
  says what they were for, may reach the threshold. Use steps 1 and 2.
- `unclassified_entries`: journal entries that paid from a bank account and
  name nobody, one row per account that is not yet classified, with
  `entry_ids`. Classify the account (step 2) when everything on it has one
  purpose. On a mixed account leave the account as it is, read each entry
  (`GET /v1/books/{book_id}/entries/{entry_id}`), ask the person who was paid,
  and decide the entry with `:set-1099-facts`: `payee_vendor_id`, or
  `not_contractor_payment: true` (payroll, loans, taxes, transfers). An
  account you classify as `nec` moves its entries to `entries_without_payee`.

1. Ask which vendors are contractors, and record each one:
   `PUT /v1/books/{book_id}/vendors/{vendor_id}/1099-profile` with
   `payee_status: payee`, `legal_name` and `tax_classification`
   (`not_provided` without a Form W-9), and from what the person tells you:
   `is_attorney`, `tin_type` with `tin_last_four`, `w9_received_on`, address.
   Without a number, record what is known in `tin_status` (`requested`,
   `refused`, ...). A field you leave out keeps its value; `null` clears it.
   Say `not_payee` for a vendor the person rules out, so it is not asked again.
   Corporations stay listed as exempt, except law firms (`is_attorney`).
   When tax must be withheld from a contractor (no TIN given, or an IRS
   notice), record `backup_withholding` (`required_missing_tin` or
   `required_irs_notice`) with `backup_withholding_since`.
2. Say what payments on each account are for:
   `GET /v1/books/{book_id}/1099-treatments?filter=unclassified`, then
   `POST /v1/books/{book_id}/1099-treatments:batchSet`. `nec` is services,
   including the parts and materials a contractor supplies for the job; only
   merchandise bought as such is `excluded_goods`. So ask the person before
   you exclude a cost-of-goods, materials or supplies account. The others are
   `excluded_rent`, `excluded_reimbursement` (expenses repaid against
   receipts) and `excluded_other`. When one bill or expense line differs from
   its account, send `us_1099_treatment` on that line. Leave Accounts Payable
   and Vendor Advances unclassified, although the list names them: excluding
   them would hide contractor payments. Decide the entry (its payee) or the
   payment (`us_1099_unapplied_treatment`) instead.
3. On a bank account that pays through a Form 1099-K network (a PayPal
   business balance), `PATCH` the account with
   `default_payment_channel: third_party_network`.

**While recording payments:** record a contractor payment as a payment or an
expense with the vendor, and send `payment_channel` from the bank statement:
`check`, `ach`, `wire`, `cash`, `credit_card`, `debit_card`,
`third_party_network` or `other`. Only card payments and Form 1099-K networks
are left off; Zelle and bank transfers are `ach` and count. An expense funded
by a credit-card account counts as a card payment by itself. A journal entry
of your own (any `source_type`) or a bank line that pays a contractor names
`payee_vendor_id`. `ENTRY_NOT_A_PAYMENT` means the entry credits no bank or
card account, or a document posted it: record the fact on the document. An
entry that pays cash wages from petty cash cannot name a payee; record an
expense with the vendor instead. A deposit paid
before the bill counts in the year it is paid, as services; if it is not (a
refundable deposit), send `us_1099_unapplied_treatment`. Read `warnings` in
the response and pass them on.

**Answer the question:**
`GET /v1/books/{book_id}/reports/1099-nec?payment_year=2026`. Per contractor:
`box_1a`, `box_4`, `excluded` by reason, `not_yet_classified` and `status`:

`box_1a` is the amount before deductions: tax a bill kept back from the
contractor (`tax_withheld`, a state's withholding) is in it.

- `must_file`: at or above the threshold; or tax was withheld (`box_4` above
  zero), whatever the amount and also when the contractor is otherwise exempt
- `needs_review`: could reach it once `not_yet_classified` is decided
- `below_threshold`, `exempt_corporation`, `exempt_payee_code`,
  `nothing_reportable`: no Form 1099-NEC from these figures

Before you give the answer, go through what nobody has decided:
`undecided_vendors` (their open amounts may reach the threshold),
`possible_payees` (vendors paid for services without a 1099 decision),
`unclassified_entries` and `entries_without_payee` (journal entries that name
nobody), and `needs_review`. They are in no total. The summary is finished only
when `undecided_vendors`, `unclassified_entries` and `entries_without_payee`
are all empty. Until then never call it finished or say that nobody else needs
a form: name the vendors, accounts and amounts still open. Then
`GET /v1/books/{book_id}/reports/1099-nec/vendors/{vendor_id}?payment_year=` shows every
payment behind a figure, with its method, parts and bills;
`payment_channel_source: unrecorded` means nobody said how it was paid. The
warning `rent_may_need_1099_misc` is about another form that Vibooks does not
total, and only a vendor recorded as a contractor gets it: look at the rent
accounts yourself and name every other landlord paid 600.00 or more in 2025, or
2,000.00 or more in 2026 (not a property manager or real-estate agent). Tell
the person the due date and that the preparer or a filing service
files the forms. `format=csv` and `format=xlsx` give the table with masked
numbers.

**Correct a fact** with `:set-1099-facts` on the bill, expense, vendor credit,
vendor refund, payment or journal entry: line treatments by `line_id`,
`payment_channel`, `us_1099_unapplied_treatment` or `payee_vendor_id`. It
posts nothing and works in a closed period, or before a later closed one, with a
`reason`; never reverse or reopen anything for it. A `:replace` that does not name these facts keeps
them; if the response warns `us_1099_treatment_dropped`, set the named line
again.

**Two records of one contractor:** merge them
(`POST /v1/books/{book_id}/vendors/{vendor_id}:merge`); facts only one has are kept when both
have the same 1099 name.

- `VENDOR_MERGE_1099_CONFLICT` names the facts that differ: ask the person which
  is right, record it on both, then merge
- the answer has `warnings`: tell the person which 1099 name was kept and every
  field in `differences`, and ask which name is on the Form W-9. If it is the
  other one, record all its facts, not only the name
- `VENDOR_MERGE_TIN_CONFLICT`: never ask for the number; ask which name is right
- `DUPLICATE_VENDOR_INVOICE_NUMBER` (any country): show the person each pair. If
  it is one invoice, void the copy, then merge. Only when they are two invoices,
  send `allow_duplicate_vendor_invoice_number: true`

**Tax withheld from a contractor (backup withholding).** When a contractor
gives no TIN or the IRS sends a notice, backup withholding may apply. The
warning `backup_withholding_expected` gives `suggested_amount`; do not work out
the start yourself. Ask the person whether the tax was really withheld, and never
record it because of the warning. Then:

- on `POST /v1/books/{book_id}/payments` send `amount_total` (the cash paid),
  `backup_withholding_amount` and `applications` that add up to both: a bill
  of 1,000.00 paid with 760.00 and 240.00 withheld is applied 1,000.00. On an
  expense the lines keep the full cost
- such a payment is applied and unapplied in full. On `:replace` always send
  `backup_withholding_amount`, `0.00` when nothing was withheld
- never on a card or Form 1099-K network payment
- the withheld tax is owed on account 2360, Backup Withholding Payable. When
  the person pays the IRS, record an expense whose line is that account

**Full TINs and the export for the preparer.** Totals need no full TIN. When
the person wants a file with full TINs, follow the SIN steps in
`references/install-access.md` (recovery key, unlock,
import), with these differences:

- read `GET /v1/books/{book_id}/statutory-identifier-coverage` (no payroll
  module needed); `us_payees` lists each contractor as `stored`, `missing` or
  `last_four_changed`
- record `tin_type` and `tin_last_four` in the 1099 profile first; a row
  without them is refused with `tin_not_recorded`
- the import file the person prepares has rows
  `us_payee_tin:{vendor code}`; or the person uses `Enter TIN` in the app
- export with the host request `statutory.us_1099_nec_export` `{book_id,
  payment_year, summary_digest, folder, formats}` to the folder the person
  names. `summary_digest` is the one of the summary you showed. Relay
  `missing_tin` (left empty in the file) and give the path; never open the
  file. On `INFORMATION_RETURN_SUMMARY_CHANGED` nothing was written: read the
  summary again, show it, and ask again with its digest. If a failure lists
  `files_left`, tell the person to delete those files; they hold full TINs
- a vendor whose TIN is stored cannot be deleted; the person first removes the
  TIN (`statutory-identifiers/subjects/us_payee_tin/{vendor_id}:remove`)

**January reminder.** The task family `us_1099_nec` (`filing_due`) comes up
from January 1 to the due date while a form is due. When the person says the
forms are filed or someone else files them, set
`us_1099_filing_dismissed_year` with `PATCH /v1/books/{book_id}/settings`; it
silences that year only and records no filing.

## Accountant Handoff Package

For United States books, the accountant handoff is a bookkeeping workpaper
package, not a federal, state, payroll, sales-tax, or information-return filing
output.

Use `get-v1-books-book-id-accountant-handoff` for the review date range to
prepare the accountant-facing financial statements, trial balance, general
ledger, journal entries, A/R and A/P aging and open items, bank reconciliation
summary, tax category summary, deduction-support review, attachment manifest,
and US jurisdiction notes.

Use `post-api-admin-export-accountant-package` when the accountant needs files:

- `format = xlsx` creates the styled Excel workbook intended for accountant
  review
- `format = zip` includes the full Excel workbook, each selected report as an
  independent XLSX workbook, the JSON workpaper payload, and package manifest
  with report filenames that include company, book, date range, and report
  language
- omit `sections` for the default full report pack; pass `sections` only when
  the accountant asks for selected workpapers, so the workbook tabs,
  independent report files, and JSON payload include only those reports
- leave `basis` unset for the normal accrual-basis package; pass `basis = cash`
  or `basis = tax` only when the accountant explicitly requests that basis for
  the Trial Balance, Profit and Loss and Balance Sheet sections; the general
  ledger and journal entries stay the source entries (accrual)
- in the desktop app, use `Reports > Accountant Package`; choose `Full fiscal
  year` for year-end handoff or `Fiscal year to date` for interim review, then
  leave all workpapers selected or clear reports the accountant did not request

For a US book the default package also has the `tax_lines` section ("Tax
return lines"): the Tax Return Lines report of the fiscal year, available when
the date range is exactly one fiscal year and the book has a tax
classification; otherwise the section says why it is not available.

Do not claim that the package files income tax, payroll tax, sales tax, 1099, or
other US returns.

## Account Numbering Guidance

Account numbering is recommended, not mandatory.

If the book wants numbered accounts, a practical US default aligned with common
QuickBooks guidance is:

- `10000-19999`: assets
- `20000-29999`: liabilities
- `30000-39999`: equity
- `40000-49999`: income or revenue
- `50000-59999`: cost of goods sold or direct costs
- `60000-69999`: operating expenses or overhead
- `70000-79999`: other income
- `80000-89999`: other expenses

The US chart template uses 4-digit codes (1000 assets, 2000 liabilities,
3000 equity, 4000 income, 5000 cost of goods sold, 6000 expenses, 7000 other
income and expenses). In a book numbered another way it proposes the next free
code in the row's range and never renumbers.

Do not renumber an existing clean chart solely to fit a template.

## Units Of Measure

US books may need US customary and SI units to coexist in practice. If the
book uses item quantities or inventory-style units:

- keep one base unit plus any related purchase, sales, or shipping units
- record the true unit used by the source documents and operations
- define explicit conversions instead of freehand mental conversion
- do not assume that every US business uses customary-only units
- do not rename an existing base unit into a different physical unit once
  transactions rely on it; create a new unit set instead

## Stop And Ask When

- state sales-tax setup is needed but the state or locality is unclear
- payroll withholding or employer tax setup is needed
- the book needs nonprofit, public-company, regulated-industry, or other
  specialized reporting treatment
- the business needs a documented US-specific reporting or filing treatment
  that Vibooks has not yet published

## Do Not Do

- do not choose this profile from operator nationality alone
- do not design the book around one imaginary federal sales-tax agency
- do not create one national catch-all sales-tax code for every US sale
- do not force purchase-side sales tax into a fake receivable balance when it
  is actually part of cost or expense
- do not mix payroll liabilities and sales-tax liabilities into one tax account
- do not imply that current shipped Vibooks automatically handles state nexus,
  marketplace facilitator rules, or all-state filing automation unless the
  product actually exposes that first-class workflow

## Future Product Mapping

When Vibooks later documents or ships first-class US localization, keep the
same profile id and prefer the official product setup. The skill should then
switch from manual guidance to:

1. choosing the official `us_smb` or equivalent product-native setup
2. reusing the product's official US chart and tax defaults
3. keeping this document as a safety and interpretation layer, not as the
   primary creator of US master data

## Reference Points

- IRS accounting-method and inventory rules:
  [Publication 538](https://www.irs.gov/publications/p538)
- IRS starting-a-business and recordkeeping guidance:
  [Publication 583](https://www.irs.gov/publications/p583)
  and
  [IRS recordkeeping](https://www.irs.gov/businesses/small-businesses-self-employed/recordkeeping)
- IRS federal business-tax categories:
  [IRS business taxes](https://www.irs.gov/businesses/business-taxes?Tag=tips)
  and
  [IRS filing and paying business taxes](https://www.irs.gov/businesses/small-businesses-self-employed/filing-and-paying-your-business-taxes)
- Form 1099-NEC:
  [IRS instructions for Forms 1099-MISC and 1099-NEC](https://www.irs.gov/instructions/i1099mec)
- official state and local tax routing:
  [USAGov state taxes](https://www.usa.gov/state-taxes)
- US small-business accounting-method and GAAP overview:
  [SBA manage your finances](https://www.sba.gov/business-guide/manage-your-business/manage-your-finances)
- measurement-law basis and customary/SI coexistence:
  [NIST approximate conversions](https://www.nist.gov/pml/owm/approximate-conversions-us-customary-measures-metric)
- mainstream SMB software alignment:
  [QuickBooks automated sales tax](https://quickbooks.intuit.com/learn-support/en-us/help-article/sales-taxes/set-use-automated-sales-tax-quickbooks-online/L4Lx8eL7V_US_en_US)
  and
  [QuickBooks account numbers](https://quickbooks.intuit.com/learn-support/en-us/help-article/chart-accounts/use-account-numbers-chart-accounts/L7lRLN0Do_US_en_US)
