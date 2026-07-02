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
- **Design system**: `globals.css` (palette + typography + editorial utilities), `layout.tsx` (Fraunces + Manrope + JetBrains Mono), `tailwind.config.ts` (font-display, refined sizes).
- **UI primitives**: `button.tsx` now defaults to pill-shaped `bg-foreground` (was blue/purple gradient).
- **Marketing landing** (`marketing-landing.tsx`): full editorial rewrite — asymmetric hero with italic accent word, editorial preview panel (evergreen ledger with amber highlights + fake bar chart), trust marquee, three-column features with divider list, metrics band, numbered steps (Roman numerals), pull-quote testimonial, dark security CTA, editorial footer with newsletter form.
- **Dashboard layout** (`(dashboard)/layout.tsx`): serif logo + leaf mark, pill nav, paper grain overlay.
- **Dashboard page**: serif-italic H1, tabular-numeric metric cards, workspace rows with avatar-initial + arrow reveal.
- **Onboarding**: editorial header + serif italic workspace name, pill CTA with amber circle-arrow, refined security callout.
- **Auth pages** (sign-in / sign-up): centered editorial wrapper with paper grain + ambient glows + serif heading.
- **Client detail page**: editorial header, pill "View Analytics" CTA.
- **Analytics — Google Stitch reframe (Jan 2026 v3) · "Intelligence"**: Data-first command-center redesign leveraging every field of `AdvancedInsights`:
  - **Command bar masthead**: title + amber pulsing "LIVE" pill + metadata row (last-sync, workspace count, payment count) + segmented Period control (7D / 30D / 90D / YTD / ALL) + Filters + Export button
  - **Executive KPI row** (4 cards with real mini-visualizations):
    - Total Revenue — Fraunces value + amber delta chip vs previous period + `Spark` area curve of last 20 days
    - Payments — count + avg-payment caption + `MiniBars` of daily counts
    - Unique Payers — count + repeat/one-time legend dots + 2-color split progress bar
    - Attention / Data health — alert count + severity strip (red segments for issues, amber for clear) + "Review →" link that jumps to Ledger tab
  - **4 tabs** with icons + descriptive subtitles (Overview · Revenue · Payers · Ledger)
  - **Overview tab**: Revenue trend (full-width) with current/previous legend → 2-col AI Narrative Insights (from `narrativeInsights[]`) + Weekly Rhythm (with peak-day pill) → Concentration Ratio strip (top-5 payers = X% of revenue)
  - **Revenue tab**: 3+2 col Revenue Trend + Payment Size Distribution → 2-col Largest Transfers list (from `largestTransfers[]` with rank + share bar) + Payment Sources breakdown (from `distribution.bySource` with per-bank progress bars) → Concentration ratio detail with top 5 breakdown
  - **Payers tab**: 4-pill insights band → 2+3 col Payer Segmentation Matrix (2×2 quadrant grid: Champions / Big Spenders / Loyal / At-Risk) + Top Payers ranked list (with #1 amber, avg amount + last date) → Payer Breakdown chart → **Dormant Payers panel** (from `dormantPayers[]` with days-since chips + "Reach out" CTA)
  - **Ledger tab**: 2-col Parse Status pie (with SPF/DKIM + parse-failure detail) + Duplicate References list (from `duplicateReferences[]` with mono ref number + amount) → full transactions table
  - Reusable primitives: `Panel`, `PanelHeader`, `Spark`, `MiniBars`, `DeltaChip`, `SegmentTile`

## Core Requirements (static)
- Read-only Gmail OAuth · SPF/DKIM verification · Canadian data residency (ca-central-1) · Clerk multi-tenancy · QuickBooks match confidence engine.

## Backlog / Future
- P1: Match Review Queue UI polish (currently untouched — v1 flag off).
- P1: Charts (`recharts`) themed to accent-amber + evergreen fills.
- P2: Add subtle Framer Motion entrance animations on dashboard.
- P2: Sidebar navigation variant for wide screens.
