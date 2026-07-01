"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  ArrowUpRight,
  ArrowRight,
  Mail,
  ShieldCheck,
  Sparkles,
  Link2,
  LineChart,
  CheckCircle2,
  BarChart3,
  Leaf,
  Star,
} from "lucide-react";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how" },
  { label: "Security", href: "#security" },
  { label: "Pricing", href: "#pricing" },
];

const FEATURES = [
  {
    icon: Link2,
    tag: "01 · Connect",
    title: "One-click Gmail, read-only.",
    body: "Scoped OAuth to Interac notification emails only. No forwarding rules, no IMAP passwords, no clutter — your inbox stays yours.",
  },
  {
    icon: Sparkles,
    tag: "02 · Match",
    title: "Confidence-scored proposals.",
    body: "MapleSync parses every Interac notification and proposes QuickBooks matches with an auditable confidence score. You confirm — we ledger.",
  },
  {
    icon: LineChart,
    tag: "03 · Understand",
    title: "Revenue intelligence, native.",
    body: "Turn raw transfers into payer trends, cashflow pulse, and anomaly alerts — purpose-built for Canadian bookkeepers.",
  },
];

const STEPS = [
  {
    n: "I",
    title: "Create a workspace",
    body: "Name the business or inbox you want to track Interac payments for.",
  },
  {
    n: "II",
    title: "Connect Gmail, read-only",
    body: "We find notifications from notify@payments.interac.ca. Nothing else is ever touched.",
  },
  {
    n: "III",
    title: "Start reconciling",
    body: "Confirm proposed matches and watch your revenue intelligence build itself.",
  },
];

const FOOTER_COLUMNS = [
  { heading: "Product", links: ["Features", "Security", "How it works", "Pricing"] },
  { heading: "Company", links: ["About", "Careers", "Blog", "Contact"] },
  { heading: "Resources", links: ["Docs", "Support", "Status", "Changelog"] },
  { heading: "Legal", links: ["Privacy", "Terms", "Security policy", "DPA"] },
];

const TRUST_LOGOS = ["QuickBooks", "Interac", "Gmail", "SPF/DKIM", "Neon", "Clerk"];

export function MarketingLanding() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function handleCapture(e: React.FormEvent) {
    e.preventDefault();
    const params = email ? `?email=${encodeURIComponent(email)}` : "";
    router.push(`/sign-up${params}`);
  }

  return (
    <div
      data-testid="marketing-landing"
      className="relative min-h-screen overflow-x-hidden bg-background text-foreground"
    >
      {/* Ambient paper texture */}
      <div className="grain pointer-events-none fixed inset-0" aria-hidden />

      {/* Ambient warm glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-20 h-[600px] w-[600px] rounded-full bg-accent/20 blur-[140px]" />
        <div className="absolute top-1/3 -left-32 h-[520px] w-[520px] rounded-full bg-brand/15 blur-[130px]" />
      </div>

      {/* Nav */}
      <nav
        data-testid="marketing-nav"
        className={`sticky top-0 z-50 transition-all duration-500 ${
          scrolled
            ? "border-b border-border/60 bg-background/80 backdrop-blur-xl"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-20 max-w-content items-center justify-between px-6 lg:px-10">
          <Link href="/" data-testid="nav-logo" className="group flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background transition-transform group-hover:rotate-12">
              <Leaf className="h-4 w-4 text-accent" />
            </div>
            <span className="font-serif-display text-xl font-medium tracking-tight">
              MapleSync
            </span>
            <span className="ml-1 hidden text-[10px] font-medium uppercase tracking-widest text-muted-foreground md:inline">
              ˙ CA
            </span>
          </Link>

          <div className="hidden items-center gap-9 md:flex">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                data-testid={`nav-link-${l.label.toLowerCase().replace(/\s/g, "-")}`}
                className="link-underline text-sm font-medium text-foreground/70 transition-colors hover:text-foreground"
              >
                {l.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm" data-testid="nav-login-btn">
                Log in
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button
                size="sm"
                data-testid="nav-signup-btn"
                className="group rounded-full bg-foreground pl-4 pr-2 py-2 h-9 text-background hover:bg-foreground/90"
              >
                Get started
                <span className="ml-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform group-hover:translate-x-0.5">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 pt-16 lg:px-10 lg:pt-24">
        <div className="mx-auto max-w-content">
          {/* Editorial eyebrow */}
          <div className="flex items-center justify-between animate-float-in">
            <div className="flex items-center gap-3">
              <span className="h-px w-10 bg-foreground/40" />
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/60">
                Issue 01 · Reconciliation, reimagined
              </span>
            </div>
            <span className="hidden text-xs uppercase tracking-[0.22em] text-foreground/40 md:inline">
              For Canadian bookkeepers
            </span>
          </div>

          {/* Editorial hero */}
          <h1
            data-testid="hero-title"
            className="mt-10 max-w-5xl font-serif-display text-hero font-light text-foreground"
          >
            The quiet art of
            <span className="italic text-accent"> closing the books</span>,
            <br className="hidden md:inline" />
            automated for the Canadian bookkeeper.
          </h1>

          <div className="mt-10 grid gap-10 md:grid-cols-12 md:gap-14">
            <p
              data-testid="hero-subtitle"
              className="md:col-span-6 md:col-start-1 text-body text-foreground/70 md:text-lg"
            >
              Connect Gmail once — MapleSync finds every Interac e-Transfer,
              matches it to QuickBooks with a confidence score, and turns the
              stream into revenue intelligence you can actually read.
            </p>

            <form
              onSubmit={handleCapture}
              data-testid="hero-email-form"
              className="md:col-span-6 flex flex-col gap-3 sm:flex-row"
            >
              <div className="group relative flex-1">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/40" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@bookkeepers.ca"
                  data-testid="hero-email-input"
                  className="h-14 w-full rounded-full border border-border bg-card/60 pl-11 pr-5 text-[15px] backdrop-blur-sm transition-all placeholder:text-foreground/40 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
                />
              </div>
              <Button
                type="submit"
                data-testid="hero-cta-btn"
                className="group h-14 rounded-full bg-foreground pl-6 pr-2 text-background hover:bg-foreground/90"
              >
                Get started free
                <span className="ml-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform group-hover:translate-x-0.5">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Button>
            </form>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-foreground/60">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-accent" />
              No credit card
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-accent" />
              Read-only Gmail
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-accent" />
              Free for small teams
            </span>
          </div>
        </div>

        {/* Editorial preview panel — asymmetric ledger */}
        <div className="mx-auto mt-24 max-w-content">
          <div className="relative">
            <div className="absolute -top-6 left-0 flex items-center gap-3">
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/40">
                Fig. 01 — Analytics
              </span>
              <span className="h-px w-24 bg-foreground/20" />
            </div>
            <div className="relative overflow-hidden rounded-[2rem] border border-border bg-card p-3 shadow-editorial">
              <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-brand via-brand to-brand/90 p-10 lg:p-14">
                <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-accent/40 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-brand-strong/40 blur-3xl" />

                <div className="relative flex flex-col gap-10 text-brand-foreground lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-brand-foreground/70">
                      <Sparkles className="h-3.5 w-3.5" />
                      Total revenue
                    </div>
                    <div className="mt-4 font-serif-display text-6xl font-light tracking-tight lg:text-8xl">
                      $84,320
                      <span className="text-brand-foreground/50">.14</span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-brand-foreground/70">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/25 px-3 py-1 font-medium text-brand-foreground">
                        ↑ +18.4% MoM
                      </span>
                      <span>412 payments processed</span>
                      <span className="ledger-rule inline-block h-px w-16 opacity-40" />
                      <span>Last synced 3 min ago</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 lg:w-1/2">
                    {[
                      { k: "Avg. payment", v: "$204" },
                      { k: "Unique payers", v: "128" },
                      { k: "Data health", v: "100%" },
                    ].map((s) => (
                      <div
                        key={s.k}
                        className="rounded-2xl border border-brand-foreground/15 bg-brand-foreground/5 p-4 backdrop-blur-sm"
                      >
                        <div className="text-[10px] uppercase tracking-widest text-brand-foreground/60">
                          {s.k}
                        </div>
                        <div className="mt-2 font-serif-display text-2xl font-medium">
                          {s.v}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Fake chart bar for editorial visual */}
                <div className="relative mt-10 flex h-24 items-end gap-1.5">
                  {[38, 62, 44, 78, 55, 92, 48, 71, 88, 60, 74, 96, 82, 68, 90].map(
                    (h, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-t-md bg-brand-foreground/40 transition-colors hover:bg-accent"
                        style={{ height: `${h}%` }}
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trust marquee */}
        <div className="mx-auto mt-16 max-w-content">
          <div className="mb-4 flex items-center gap-3">
            <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/40">
              Works with
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="flex flex-wrap items-center gap-x-10 gap-y-4 text-foreground/40">
            {TRUST_LOGOS.map((logo) => (
              <span
                key={logo}
                className="font-serif-display text-xl font-medium tracking-tight md:text-2xl"
              >
                {logo}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features — editorial three-column */}
      <section id="features" className="relative px-6 py-32 lg:px-10 lg:py-40">
        <div className="mx-auto max-w-content">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/40">
                § Chapter 01
              </span>
              <h2 className="mt-6 font-serif-display text-h2 font-light">
                A quieter workflow, <span className="italic text-accent">from inbox to ledger.</span>
              </h2>
              <p className="mt-6 max-w-md text-foreground/70">
                A single, focused workflow — no spreadsheets, no manual exports,
                no forwarding rules.
              </p>
              <Link
                href="/sign-up"
                className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-foreground link-underline"
              >
                Start free trial
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="md:col-span-8">
              <ul className="divide-y divide-border border-y border-border">
                {FEATURES.map((f) => (
                  <li
                    key={f.title}
                    data-testid={`feature-${(f.tag.split("·")[0] ?? "").trim().toLowerCase()}`}
                    className="group grid grid-cols-12 items-start gap-6 py-10 transition-colors"
                  >
                    <div className="col-span-12 md:col-span-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors group-hover:border-accent group-hover:text-accent">
                          <f.icon className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-medium uppercase tracking-[0.2em] text-foreground/50">
                          {f.tag}
                        </span>
                      </div>
                    </div>
                    <div className="col-span-12 md:col-span-9">
                      <h3 className="font-serif-display text-2xl font-medium tracking-tight md:text-3xl">
                        {f.title}
                      </h3>
                      <p className="mt-3 max-w-2xl text-foreground/70">
                        {f.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics band */}
      <section className="border-y border-border bg-card/40 px-6 py-20 lg:px-10">
        <div className="mx-auto grid max-w-content grid-cols-2 gap-10 md:grid-cols-4">
          {[
            { v: "100%", k: "Read-only access" },
            { v: "<2m", k: "To first sync" },
            { v: "SPF/DKIM", k: "Verified emails" },
            { v: "QBO", k: "Native match" },
          ].map((s, i) => (
            <div key={s.k} data-testid={`stat-${i}`} className="flex flex-col gap-2">
              <div className="font-serif-display text-4xl font-light tracking-tight md:text-6xl">
                {s.v}
              </div>
              <div className="text-xs uppercase tracking-[0.2em] text-foreground/50">
                {s.k}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works — editorial numbered */}
      <section id="how" className="px-6 py-32 lg:px-10 lg:py-40">
        <div className="mx-auto max-w-content">
          <div className="mb-16 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/40">
                § Chapter 02
              </span>
              <h2 className="mt-6 max-w-3xl font-serif-display text-h2 font-light">
                Live in under <span className="italic text-accent">two minutes.</span>
              </h2>
            </div>
            <p className="max-w-sm text-foreground/70">
              Three steps. Zero configuration files. No spreadsheets, no exports.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                data-testid={`step-${i + 1}`}
                className="group relative overflow-hidden rounded-[1.5rem] border border-border bg-card p-8 transition-all duration-500 hover:border-accent/60 hover:shadow-brand-sm"
              >
                <div className="mb-8 flex items-baseline justify-between">
                  <span className="font-serif-display text-6xl font-light italic text-accent">
                    {s.n}
                  </span>
                  <span className="text-xs uppercase tracking-[0.2em] text-foreground/40">
                    Step {i + 1}
                  </span>
                </div>
                <h3 className="font-serif-display text-2xl font-medium tracking-tight">
                  {s.title}
                </h3>
                <p className="mt-3 text-foreground/70">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial testimonial-style quote */}
      <section className="px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-content">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-2 flex items-start">
              <div className="flex items-center gap-1 text-accent">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
            </div>
            <blockquote className="md:col-span-9 font-serif-display text-3xl font-light leading-[1.2] tracking-tight md:text-5xl">
              &ldquo;It replaced a spreadsheet, a mailbox rule, and roughly two hours
              of my Monday. Bookkeeping used to be a chore — now it&rsquo;s
              <span className="italic text-accent"> pleasant.</span>&rdquo;
              <cite className="mt-6 block font-sans text-sm not-italic uppercase tracking-[0.2em] text-foreground/50">
                — M. Tremblay, Bookkeeper · Montréal, QC
              </cite>
            </blockquote>
          </div>
        </div>
      </section>

      {/* Security CTA — dark editorial */}
      <section id="security" className="px-6 py-24 lg:px-10 lg:py-32">
        <div className="mx-auto max-w-content">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-foreground p-12 text-background lg:p-20">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-brand-strong/20 blur-3xl" />

            <div className="relative grid gap-12 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <span className="text-xs font-medium uppercase tracking-[0.22em] text-background/60">
                  § Chapter 03 · Security
                </span>
                <h2 className="mt-6 font-serif-display text-h2 font-light">
                  Read-only <span className="italic text-accent">by design.</span>
                </h2>
                <p className="mt-6 max-w-xl text-background/70 text-lg">
                  MapleSync can never send, delete, or modify your email. Raw
                  email bodies are never stored, and every message is SPF/DKIM
                  verified.
                </p>
                <div className="mt-10 flex flex-col items-start gap-4 sm:flex-row">
                  <Link href="/sign-up">
                    <Button
                      data-testid="security-cta-primary"
                      className="group h-14 rounded-full bg-accent pl-6 pr-2 text-accent-foreground hover:bg-accent/90"
                    >
                      Start for free
                      <span className="ml-3 flex h-10 w-10 items-center justify-center rounded-full bg-background text-foreground transition-transform group-hover:translate-x-0.5">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </Button>
                  </Link>
                  <Link href="/sign-in">
                    <Button
                      variant="ghost"
                      data-testid="security-cta-secondary"
                      className="h-14 rounded-full px-6 text-background hover:bg-background/10 hover:text-background"
                    >
                      Sign in
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4">
                <ul className="space-y-4">
                  {[
                    { i: ShieldCheck, t: "SPF/DKIM verified", b: "Every email authenticated" },
                    { i: Sparkles, t: "OAuth scoped", b: "Interac notifications only" },
                    { i: BarChart3, t: "Zero body storage", b: "Metadata & amounts only" },
                  ].map((it) => (
                    <li
                      key={it.t}
                      className="flex items-start gap-4 rounded-2xl border border-background/10 bg-background/5 p-4 backdrop-blur-sm"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                        <it.i className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium">{it.t}</div>
                        <div className="text-xs text-background/60">{it.b}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card/40 px-6 pb-10 pt-24 lg:px-10">
        <div className="mx-auto max-w-content">
          <div className="mb-16 flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background">
                  <Leaf className="h-4 w-4 text-accent" />
                </div>
                <span className="font-serif-display text-2xl font-medium tracking-tight">
                  MapleSync
                </span>
              </div>
              <p className="mt-6 max-w-xs text-sm text-foreground/60">
                Automated Interac e-Transfer reconciliation, made in Canada for
                Canadian bookkeepers.
              </p>
            </div>
            <form
              onSubmit={handleCapture}
              data-testid="footer-email-form"
              className="flex w-full max-w-md items-center gap-2 rounded-full border border-border bg-card p-1.5"
            >
              <Mail className="ml-3 h-4 w-4 text-foreground/40" />
              <input
                type="email"
                placeholder="Your work email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="footer-email-input"
                className="flex-1 border-0 bg-transparent text-sm placeholder:text-foreground/40 focus:outline-none"
              />
              <Button
                size="sm"
                type="submit"
                data-testid="footer-cta-btn"
                className="rounded-full bg-foreground text-background hover:bg-foreground/90"
              >
                Subscribe
              </Button>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-10 border-t border-border pt-12 md:grid-cols-4">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h4 className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/50">
                  {col.heading}
                </h4>
                <ul className="mt-5 space-y-3">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a
                        href="#"
                        className="link-underline text-sm text-foreground/80 transition-colors hover:text-foreground"
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-border pt-8 md:flex-row md:items-center">
            <p className="text-xs uppercase tracking-[0.2em] text-foreground/50">
              © {new Date().getFullYear()} MapleSync · Built in Canada 🍁
            </p>
            <p className="text-xs uppercase tracking-[0.2em] text-foreground/50">
              Issue 01 · v1.0 — Winter 2026
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
