# MapleSync — PRD

## Problem Statement
Revamp the UI for all pages with a modern, premium look. All existing functionality preserved as-is; visuals/layout only.

## Product
**MapleSync** — Automated Interac e-Transfer → QuickBooks Online reconciliation for Canadian bookkeepers.

## Design Direction (Jan 2026 revamp)
**"Editorial Ledger"** — a distinctive premium finance aesthetic replacing generic AI-slop (Inter + blue/purple gradients).

- **Palette**: Warm cream paper (`hsl 36 33% 96%`) · Deep evergreen ink (`hsl 158 30% 12%`) · Burnt maple amber accent (`hsl 24 88% 52%`). Dark mode: deep forest night with amber accents.
- **Typography**: **Fraunces** (serif, opsz+SOFT axes) for editorial headings · **Manrope** for body · **JetBrains Mono** for tabular numerics.
- **Language**: Editorial eyebrows (`§ Chapter 01`, `Issue 01 · …`, `Fig. 01 — Analytics`) · italic amber phrases in serifs · pill-shaped CTAs with amber accent-circle arrow.
- **Effects**: SVG paper grain overlay, ambient warm glows, `shadow-editorial` and `shadow-brand`, `link-underline` micro-interaction, `animate-float-in` entrance.

## Architecture
- Next.js 14 (App Router) · Clerk auth · Neon Postgres + Drizzle ORM · Recharts · Tailwind + shadcn/ui · Trigger.dev background jobs · Gmail OAuth.

## What's implemented (Jan 2026)
- **Design system**: `globals.css` (palette + typography + editorial utilities + **print/PDF media query** hiding chrome), `layout.tsx` (Fraunces + Manrope + JetBrains Mono), `tailwind.config.ts` (font-display, refined sizes).
- **UI primitives**: `button.tsx` now defaults to pill-shaped `bg-foreground` (was blue/purple gradient).
- **Marketing landing** — editorial redesign (details in v1 above).
- **Dashboard layout** — serif logo + leaf mark + pill nav (details in v1 above).
- **Dashboard page** — serif italic H1 + tabular metric cards.
- **Onboarding** — editorial header with amber-circle CTA.
- **Auth pages** — editorial wrappers.
- **Client detail page** — editorial header + pill CTA.
- **Analytics — Google Stitch reframe (Jan 2026 v3+) · "Intelligence"** — full data-first command center. Now with **URL-driven state & real export**:
  - **Command bar masthead**: title + amber pulsing "LIVE" pill + metadata row + segmented Period control (`?startDate` / `?endDate` in URL — triggers server re-fetch) + Filters + Export dropdown
  - **Tab state wired to URL** (`?tab=overview|revenue|payers|ledger`) — shareable deep-links via `useSearchParams`/`useRouter.replace`, tab defaults to `overview` and query key stripped when default
  - **Period pills drive real data queries** — click sets `?startDate`/`?endDate` params → Next.js server component re-runs → new metrics/timeSeries flow through. Custom + preset detection: reverse-derives active pill from URL params. `FilterPanel` presets removed (single source of truth = masthead pills)
  - **Export dropdown** (`<details>` native): "Export CSV — All matching transactions" → hits `/api/analytics/export?...` (new route) with current search params → downloads Content-Disposition CSV; "Print / Save as PDF" → `window.print()` with dedicated print stylesheet hiding tabs, filters, sync banner, nav chrome, converting rounded corners to print-friendly radii, and mapping accent color to `#b45309`
  - **KPI row**: 4 cards with real mini-visualizations (Spark curve, MiniBars, split progress, severity strip) + delta chips vs previous period
  - **4 detailed tabs**:
    - Overview: revenue trend (current vs prev overlay) + AI Narrative Insights + Weekly Rhythm + Concentration Ratio
    - Revenue: trend + histogram + **Largest Transfers** list + **Payment Sources** breakdown + Concentration detail
    - Payers: insights band + **Payer Segmentation Matrix** (2×2 quadrant computed live) + Top Payers ranked list + Payer Breakdown chart + **Dormant Payers** list
    - Ledger: Parse Status + SPF/DKIM detail + **Duplicate References** list + Transactions table
- **`/api/analytics/export/route.ts`** (new): Clerk-auth-gated CSV export endpoint. Reuses `parseAnalyticsFilters` so URL params drive server query. Joins `incomingTransfers` × `clients` for workspace name. Returns CSV with Content-Disposition download header (10,000 row cap).

## Core Requirements (static)
- Read-only Gmail OAuth · SPF/DKIM verification · Canadian data residency (ca-central-1) · Clerk multi-tenancy · QuickBooks match confidence engine.

## Backlog / Future
- P1: Match Review Queue UI polish (currently untouched — v1 flag off).
- P1: Charts (`recharts`) themed to accent-amber + evergreen fills.
- P2: Add subtle Framer Motion entrance animations on dashboard.
- P2: Sidebar navigation variant for wide screens.
