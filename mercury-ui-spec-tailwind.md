# Prompt: Restructure Existing Next.js/Tailwind App Using Mercury UI Spec

> Paste this into Cursor / Claude Code **with `mercury-ui-spec-tailwind.md` attached/open in context.**  
> Designed for agentic coding tools that can read your repo directly — not a copy-paste-and-hope prompt.

---

## The Prompt

```
I have an existing Next.js + Tailwind CSS app (ReconciliAR — a fintech reconciliation 
tool). I want to restructure its visual design system using the attached spec 
(mercury-ui-spec-tailwind.md) as the design direction — NOT a literal clone, but the 
same design language: near-monochrome palette, single-typeface hierarchy, pill buttons, 
restrained motion, card-based layout.

Before changing anything, do this in order:

## Step 1 — Audit my current setup
- Read my existing `tailwind.config.js` / `tailwind.config.ts`
- Read my `globals.css` and any theme/token files
- List every component currently using hardcoded colors, fonts, or spacing instead of 
  theme tokens
- Tell me what's already aligned with the attached spec vs. what conflicts

Do not touch any files yet. Just report back what you find.

## Step 2 — Propose a token migration plan
Map my existing color/spacing/font variables to the spec's token names 
(mercury-ink, mercury-paper, mercury-fog, mercury-line, mercury-muted, rounded-card, 
rounded-pill, etc.). Where I already have a similar token under a different name, 
rename/alias it — don't create duplicates. Show me this mapping as a table before 
writing code.

Flag explicitly: the spec's exact hex values and px measurements are style-matches, 
not values measured from Mercury's actual site — treat them as sensible defaults you 
can adjust, not numbers to preserve exactly. If my existing palette is close, prefer 
keeping mine and just renaming tokens over replacing working values.

## Step 3 — Restructure, don't duplicate
Once I approve the mapping:
- Update tailwind.config to add/rename the agreed tokens
- Refactor EXISTING components in place to use the new tokens — do not create parallel 
  "v2" components or new files unless a genuinely new component (e.g. a status badge 
  pattern) doesn't exist yet
- Preserve all existing logic, state, data fetching, and form behavior exactly as-is — 
  this is a styling/token pass only, not a logic rewrite
- Apply changes file by file, not as one giant diff — after each file, tell me what 
  changed and why before moving to the next

## Step 4 — Apply to both contexts
- Marketing/landing page: nav, hero, feature cards, footer (section 7 checklist in the 
  spec, "Marketing/Landing Page" list)
- In-app dashboard: reconciliation status badges, data tables, empty states 
  (section 7, "In-App Dashboard" list) — use the same token system but adapt the 
  status-badge color logic to actual matched/pending/unmatched states in my data model

## Step 5 — Self-check before declaring done
- Confirm no hardcoded hex/px values remain where a token should be used
- Confirm responsive breakpoints still work at mobile/tablet/desktop
- Confirm nothing in Step 3 broke existing functionality — list what you tested or 
  what I should manually verify

Ask me before Step 3 if anything in the mapping is ambiguous. Don't guess on token 
names if my existing code already has a clear pattern — adapt the spec to fit my 
codebase's conventions, not the other way around.
```

---

## Why This Prompt Is Structured This Way

| Instruction | Reason |
|---|---|
| "Don't touch any files yet" in Step 1 | Agentic tools often start editing immediately; forcing an audit-first pass prevents a messy diff you can't review |
| Explicit token-mapping table before code | Prevents the agent from inventing a second parallel token system alongside your existing one |
| "Refactor in place, don't duplicate" | The single biggest failure mode with coding agents + design system prompts is generating `ButtonV2.tsx` next to `Button.tsx` instead of updating the original |
| Flags the spec's accuracy caveat | Stops the agent from treating estimated hex/px values as immutable truth — keeps your existing values if they're already close |
| File-by-file reporting | Keeps you able to review/stop mid-stream instead of approving one massive unreviewable commit |
| "Preserve all existing logic" | Explicit guardrail against the agent "helpfully" touching state/validation/data-fetching while restyling |
| Separate marketing vs. in-app step | Stops the agent from applying landing-page-style hero treatments to dashboard data tables, which is a common over-application mistake |
| Self-check step | Forces a verification pass instead of ending on "done!" with untested breakage |

---

## Optional Add-On (if your repo is large)

If ReconciliAR's codebase has many components, append this before sending:

```
Before Step 1, first just list the directory structure of /components and /app 
(or wherever my components live) so we both know the scope before you start reading 
file contents one by one.
```

This keeps the agent's first action cheap (a directory listing) rather than burning context reading every file before you've even confirmed scope together.