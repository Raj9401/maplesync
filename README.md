# MapleSync

Automated Interac e-Transfer reconciliation for Canadian bookkeepers. MapleSync connects Gmail (read-only), parses Interac payment notifications, proposes QuickBooks matches, and surfaces revenue intelligence in a modern analytics dashboard.

## Features

- **Gmail integration** — Read-only OAuth scoped to Interac notification emails (`notify@payments.interac.ca`)
- **Automatic matching** — Parses e-Transfers and proposes QuickBooks reconciliations with confidence scores
- **Revenue analytics** — Payer trends, cashflow signals, distribution charts, and transaction search/export
- **Multi-tenant workspaces** — Organization-based access via Clerk
- **Background jobs** — Scheduled Gmail polling, transfer matching, and QBO invoice sync via Trigger.dev
- **Email fallback** — Postmark inbound webhook support for forwarded Interac emails

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS, shadcn/ui |
| Auth | Clerk (organizations) |
| Database | Neon (PostgreSQL) + Drizzle ORM |
| Jobs | Trigger.dev v3 |
| Charts | Recharts |
| Testing | Vitest |

## Repository Structure

```
.
├── reconciliar/          # Next.js application (deploy root)
│   ├── app/              # Routes, API handlers, pages
│   ├── components/       # UI, analytics, charts, marketing
│   ├── lib/              # Business logic, Gmail, matching, analytics
│   ├── trigger/          # Background job definitions
│   └── drizzle/          # Database schema
├── SETUP_GUIDE.md        # Third-party service setup (Clerk, Neon, etc.)
├── architecture.md       # System architecture overview
└── mercury-ui-spec-tailwind.md  # UI design direction
```

## Prerequisites

- Node.js 18.17+
- pnpm
- Accounts for: [Clerk](https://clerk.com), [Neon](https://neon.tech), [Trigger.dev](https://trigger.dev), Google Cloud (Gmail API)

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for full third-party configuration.

## Getting Started

### 1. Install dependencies

```bash
cd reconciliar
pnpm install
```

### 2. Configure environment

Copy the example env file and fill in your credentials:

```bash
cp .env.local.example .env.local
```

Required variables include Clerk keys, `DATABASE_URL`, Gmail OAuth credentials, and Trigger.dev keys. Refer to `SETUP_GUIDE.md` for each service.

### 3. Push database schema

```bash
pnpm db:push
```

### 4. Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Start background jobs (separate terminal)

```bash
npx trigger.dev@3.3.17 dev
```

This runs Gmail polling, transfer matching, and QBO sync on their configured schedules.

## Scripts

Run from the `reconciliar/` directory:

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js dev server |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript check |
| `pnpm test` | Run Vitest suite |
| `pnpm db:push` | Push Drizzle schema to Neon |
| `pnpm db:studio` | Open Drizzle Studio |

## Deployment

When deploying to Vercel (or similar), set the **Root Directory** to `reconciliar`.

Configure all environment variables from `.env.local.example` in your hosting provider. Trigger.dev jobs should be deployed separately via the Trigger.dev dashboard or CLI for production.

## Branches

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready releases |
| `develop` | Active development |

## License

Private — All rights reserved.
