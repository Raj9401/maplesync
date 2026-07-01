ROLE

You are acting as a senior full-stack architect and implementer building a production-grade B2B SaaS product. Work incrementally: propose the plan, scaffold the repo, then build feature-by-feature with working code at each checkpoint rather than generating the entire system in one pass. Ask clarifying questions before making irreversible architectural decisions (e.g., choice of ORM, hosting provider, queue system) if my answer would materially change the implementation.

PRODUCT OVERVIEW

Name (placeholder): ReconciliAR (rename as needed)

One-line description: A SaaS tool that ingests Interac e-Transfer notification emails via secure, read-only, OAuth-scoped inbox access, extracts structured payment data, and uses fuzzy matching to propose reconciliation against open QuickBooks Online (QBO) invoices — with mandatory human confirmation before any QBO write action.

Primary users: Canadian bookkeepers (managing multiple clients), property managers/landlords collecting rent via e-Transfer, and small B2B service businesses invoicing through QBO.

Core value proposition: Eliminate the manual labor of opening Interac notification emails, cross-referencing sender/amount/reference number against open invoices, and manually clearing QBO — while explicitly handling the hard cases (combined payments across multiple invoices, partial payments, name mismatches between e-Transfer sender and QBO customer record) that QBO's native bank-feed matching does not solve well.

Explicit non-goals (do not build):


Do NOT scrape or store bank credentials directly (no Plaid-style credential harvesting against Canadian banks).
Do NOT auto-post reconciliations to QBO without explicit user confirmation in v1 — every match is a proposal requiring a human click to apply.
Do NOT attempt to intercept or modify actual Interac transfers — this is a read-only notification-parsing and bookkeeping-assist tool only.



ARCHITECTURE REQUIREMENTS

1. Tech Stack (propose alternatives if you have strong reasons, but justify the tradeoff)


Frontend: Next.js 14+ (App Router), TypeScript, Tailwind CSS, shadcn/ui for component primitives
Backend: Next.js API routes or a separate Node/TypeScript service (your call — justify) for email polling, parsing, and QBO sync jobs
Database: PostgreSQL (via Supabase or Neon) — needs strong relational integrity for invoice/payment matching, audit trails, and multi-tenant isolation
ORM: Prisma or Drizzle (pick one, justify)
Auth: Clerk or Supabase Auth for user/org accounts; separate OAuth flows for (a) email provider access and (b) QBO API access
Background jobs/queue: A job queue (e.g., Inngest, Trigger.dev, or BullMQ + Redis) for email polling intervals, retry logic on QBO API failures, and async fuzzy-matching jobs — do not run these synchronously in request handlers
Hosting: Vercel (frontend/API) + a separate worker process if needed for long-running IMAP polling


2. Multi-Tenancy & Data Model

This is a B2B tool serving bookkeepers who manage multiple client businesses. Design the schema around:


Organizations (the bookkeeper's firm or the landlord's account)
Clients (sub-entities under an org — e.g., a bookkeeping firm has 12 client businesses, each with its own QBO connection)
EmailConnections (per-client, OAuth-scoped read access to the inbox receiving Interac notifications)
QBOConnections (per-client, OAuth tokens for QuickBooks Online API access, with refresh token handling)
IncomingTransfers (raw + parsed data extracted from each Interac notification email — sender name, amount, reference number, timestamp, raw email ID for audit/dedup)
Invoices (cached/synced from QBO — do not treat as source of truth, always reconcile against live QBO state before final write)
MatchProposals (the fuzzy-match engine's output — links one or more IncomingTransfers to one or more Invoices, with a confidence score and match reasoning)
ReconciliationActions (audit log of every confirmed match and the resulting QBO write — immutable, append-only)


Design for row-level multi-tenant isolation from day one (Postgres RLS if using Supabase, or application-layer scoping if not) — a bookkeeper managing 12 clients must never have data bleed between client records.

3. Email Ingestion Layer


Support OAuth-based read access to Gmail (via Gmail API, not raw IMAP credentials) and Microsoft 365/Outlook (via Microsoft Graph API) as the primary integration paths — these avoid storing raw email passwords and let users grant scoped, revocable access.
As a secondary/fallback path, support secure forwarding: the user sets up a forwarding rule in their existing inbox to a dedicated, unique ingestion address (e.g., client-abc123@inbound.reconciliar.com) handled via a transactional email provider's inbound parsing webhook (e.g., Postmark inbound, SendGrid Inbound Parse, or Mailgun Routes). This is often easier for non-technical users than OAuth consent screens.
Filter strictly to emails from notify@payments.interac.ca (and document that you'll need to verify the exact current sending domain/SPF records — Interac may use subdomains or vary by bank-partner).
Critical: implement sender authentication checks. Verify SPF/DKIM/DMARC pass status on ingested emails before trusting them as legitimate Interac notifications, and flag/quarantine anything that claims to be from Interac but fails authentication — this directly addresses the spoofing/fraud risk described in the product context. Surface a clear warning state in the UI for any flagged email rather than silently dropping it.
Parse email body (HTML and plain-text fallback) to extract: sender name, dollar amount, reference number, and transfer type (incoming/deposited vs. sent). Build this as a dedicated parser module with comprehensive test fixtures (anonymized/synthetic sample emails) since Interac's email template may change over time without notice — design the parser to fail loudly (flag for manual review) rather than silently misparse on template changes.


4. QuickBooks Online Integration


Implement OAuth 2.0 flow per QBO's Intuit Developer requirements (App Store-listed apps have additional review requirements — research current Intuit App Store policies before finalizing scopes).
Sync open/unpaid invoices per connected client on a polling or webhook basis (QBO supports webhooks for entity changes — prefer this over aggressive polling).
Build the write path (applying a payment to an invoice) as a single, well-tested, idempotent function that is only ever called after explicit user confirmation — never from an automated job.
Handle QBO's "Undeposited Funds" clearing account pattern explicitly, since the product context flags this as a common error source — research and document the correct QBO API payment-application flow that respects this account structure.


5. Fuzzy Matching Engine

This is the core IP of the product — build it as an isolated, well-tested module, not scattered logic.


Amount matching: exact match first; then check for combinations (does this transfer amount equal the sum of 2+ open invoices for a matching/similar sender?) — this is the hard case called out in the product brief and should be a first-class feature, not an afterthought.
Name matching: fuzzy string matching (e.g., Levenshtein distance or a library like fuzzball/string-similarity) between the e-Transfer sender name and QBO customer display names, accounting for common mismatches (e.g., "J Smith" vs "John Smith", spousal accounts, business names vs personal names on the transfer).
Confidence scoring: every proposed match gets a score; only show as "auto-suggested, one-click confirm" above a high threshold, and require more active review/selection below it.
Combined payment splitting UI: when one transfer needs to be split across multiple invoices, this needs explicit UI support, not just backend logic.
Log match reasoning (which signals contributed to the score) for auditability and for the bookkeeper to sanity-check.


6. Security & Compliance Posture (treat as a first-class requirement, not an afterthought)


Read-only OAuth scopes wherever possible; never request write access to the user's email.
Encrypt OAuth tokens and any cached PII at rest (use the hosting provider's KMS or a library like @aws-crypto — propose based on chosen infra).
Do not persist full raw email bodies longer than necessary for parsing/audit — define and implement a data retention policy (e.g., raw email content purged after N days, structured extracted data retained for audit trail).
Build an audit log (the ReconciliationActions table) that is genuinely immutable/append-only, since this is financial data and users will need to justify reconciliation decisions to accountants or auditors.
Document a clear incident-response/breach-notification stance even pre-launch — this matters for bookkeeper buyer trust.


7. Build Order (propose your own sequencing, but this is the suggested critical path)


Repo scaffold, auth, multi-tenant data model, basic dashboard shell
Email ingestion (start with Gmail OAuth single-provider, defer Outlook/forwarding fallback)
Interac email parser module + test fixtures
QBO OAuth connection + invoice sync (read-only)
Fuzzy matching engine (single-invoice exact/near-match first, combined-payment splitting second)
Match review/confirm UI
QBO write-back (payment application) with idempotency and error handling
Audit log + reporting view
Fraud/spoofing detection layer (SPF/DKIM verification + flagging UI)
Outlook/Microsoft Graph + forwarding-based ingestion as secondary paths


YOUR FIRST RESPONSE SHOULD:


Confirm or push back on the tech stack choices above with brief reasoning.
Propose the initial Prisma/Drizzle schema for the core tables listed in section 2.
Scaffold the Next.js project structure (folder layout, not full code yet) reflecting this architecture.
Flag any of my assumptions above that you think are wrong or under-specified before writing code.


Do not generate the entire codebase in one response. Build in reviewable increments.