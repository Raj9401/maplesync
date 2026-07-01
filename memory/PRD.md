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
- **Analytics — restructured (Jan 2026 v2)**: Full restructure into a 3-tab editorial report:
  - Masthead + evergreen hero revenue card (unchanged Fraunces `$` numbers, amber halo)
  - Sticky editorial tab nav with Roman numerals (I Overview · II Payers · III Ledger) + amber underline
  - **Chapter I – Overview**: 4-cell KPI band with side-accent bars (amber for primary, destructive for alerts) → revenue trend chart → weekly-rhythm heatmap (amber for peak day) → conditional alerts panel with jump-to-ledger link
  - **Chapter II – Payers**: 4-pill insights band (total / repeat / one-time / cadence) → ranked top-5 list with #-avatars & share bar + payer breakdown bar chart side by side → repeat-vs-one-time loyalty progress bars
  - **Chapter III – Ledger**: distribution histogram + parse status pie side by side → full transactions table
  - Removed all off-palette cyan/blue/emerald/purple badges → unified evergreen + amber + destructive palette
  - Editorial primitives: `Chapter`, `Panel`, `PanelHeader`, `KpiCell`, `InsightPill`

## Core Requirements (static)
- Read-only Gmail OAuth · SPF/DKIM verification · Canadian data residency (ca-central-1) · Clerk multi-tenancy · QuickBooks match confidence engine.

## Backlog / Future
- P1: Match Review Queue UI polish (currently untouched — v1 flag off).
- P1: Charts (`recharts`) themed to accent-amber + evergreen fills.
- P2: Add subtle Framer Motion entrance animations on dashboard.
- P2: Sidebar navigation variant for wide screens.
