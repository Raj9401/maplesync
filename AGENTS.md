# AGENTS.md

## Cursor Cloud specific instructions

The product lives in `reconciliar/` (a single Next.js 14 App Router app, package
manager **pnpm**). Run all commands below from `reconciliar/`. It is "MapleSync /
ReconciliAR": ingests Interac e-Transfer notification emails, parses them, and
(when enabled) matches them to QuickBooks Online invoices. The update script
already runs `pnpm install`, so dependencies are present at session start.

### Canonical checks (these are what CI runs)
- Typecheck: `pnpm typecheck`
- Tests: `pnpm test` (Vitest, 88 tests, **no external services needed**)
- CI (`reconciliar/.github/workflows/ci.yml`) runs only typecheck + test.
- `pnpm lint` is **not configured** — there is no ESLint config, so `next lint`
  drops into an interactive "How would you like to configure ESLint?" prompt and
  will hang a non-interactive shell. Do not rely on it; use typecheck instead.

### Running the app (dev)
- `pnpm dev` serves the app on http://localhost:3000. Restart it to pick up
  `.env.local` changes (Next.js does not hot-reload server env).
- Required to boot: `DATABASE_URL` plus Clerk keys. `drizzle/db.ts` and
  `drizzle.config.ts` **throw at import** if `DATABASE_URL` is unset.

### Clerk gotcha (blocks all browser UI without real keys)
`ClerkProvider` wraps the entire app in `app/layout.tsx`. The Clerk client SDK
redirects to the frontend-API host encoded in the publishable key. With
dummy/invalid keys, **every browser page — including the public landing `/` —
fails** (redirect to a non-existent Clerk domain / handshake error). A raw
`curl /` returns 200 HTML, but the browser then redirects. Real
`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` are required to exercise
any authenticated surface (dashboard, analytics, onboarding). Provide them as
Secrets for full end-to-end UI testing.

### Local database without a cloud Neon account
The app uses `@neondatabase/serverless` (Neon HTTP/WebSocket protocol, `https://`
only), so a raw local Postgres URL will not work directly. A reproducible local
stack is committed at `reconciliar/dev/neon-local/docker-compose.yml` (Postgres +
`local-neon-http-proxy` + a Caddy TLS terminator). Requires Docker (not part of
the update script; install it in-session if needed).
- Bring up: `docker compose -f dev/neon-local/docker-compose.yml up -d`
- In `.env.local` set (copy from `.env.local.example` first):
  - `DATABASE_URL=postgresql://postgres:postgres@db.localtest.me/neondb?sslmode=require`
  - `NODE_TLS_REJECT_UNAUTHORIZED=0` (accept the proxy's self-signed cert; dev only)
  - Why `db.localtest.me`: `*.localtest.me` resolves to localhost, and the Neon
    driver rewrites the host's first label to `api.*` for SQL-over-HTTP (and uses
    `db.*` for the WebSocket `/v2` path); Caddy issues certs for both.
- Push schema (drizzle-kit also uses the Neon driver, so it must go through the
  proxy host — **not** `:5432`):
  `NODE_TLS_REJECT_UNAUTHORIZED=0 DATABASE_URL='postgresql://postgres:postgres@db.localtest.me/neondb?sslmode=require' pnpm db:push`
- Direct `psql` for seeding/inspection is on `localhost:5432`
  (user/pass/db = `postgres`/`postgres`/`neondb`).

### Testing core functionality without Clerk
The Postmark inbound webhook `POST /api/webhooks/postmark` is a **public** route
(allowed by `middleware.ts`) and needs no auth in dev (`NODE_ENV !==
"production"`). It runs the full core pipeline: parse Interac email → persist to
`incoming_transfers`. It requires a seeded `clients` row whose `inbound_token`
matches the recipient's mailbox hash / local-part, e.g.:
```
INSERT INTO organizations (clerk_org_id, name) VALUES ('org_demo','Demo Bookkeeping');
INSERT INTO clients (org_id,name,slug,inbound_token,is_active)
  SELECT id,'Acme Corp','acme','acmedemo',true FROM organizations WHERE clerk_org_id='org_demo';
```
Then POST a Postmark payload with `MailboxHash: "acmedemo"` and Interac
`TextBody` to see `{"status":"created"}` and a new `incoming_transfers` row.

### Other notes
- Feature flag `MAPLESYNC_V1_ANALYTICS_ONLY` defaults to `true`, which disables
  QBO invoice sync + matching background jobs (`lib/config.ts`).
- Trigger.dev, Postmark, QuickBooks, Stripe, Sentry, Axiom are all optional and
  not needed for the unit tests or the local ingestion demo.
- `scripts/validate-setup.mjs` checks env + DB tables but crashes at its parser
  step under plain Node (it `import`s a `.ts` file with no TS loader). The env/DB
  portions are still useful; the parser itself is covered by the unit tests.
