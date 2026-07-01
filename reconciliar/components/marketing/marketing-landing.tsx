"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Mail,
  ShieldCheck,
  Sparkles,
  Link2,
  LineChart,
  Zap,
  CheckCircle2,
  ChevronRight,
  BarChart3,
  Lock,
} from "lucide-react";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how" },
  { label: "Security", href: "#security" },
];

const FEATURES = [
  {
    icon: Link2,
    title: "One-Click Gmail Connect",
    body: "Read-only OAuth scoped to Interac notification emails. No forwarding rules, no IMAP passwords, no inbox clutter.",
    gradient: "from-blue-500 to-cyan-500",
    bgGradient: "from-blue-500/10 to-cyan-500/10",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Matching",
    body: "MapleSync parses every Interac notification and proposes QuickBooks matches with a confidence score — you just confirm.",
    gradient: "from-violet-500 to-purple-500",
    bgGradient: "from-violet-500/10 to-purple-500/10",
  },
  {
    icon: LineChart,
    title: "Revenue Intelligence",
    body: "Turn raw transfers into payer trends, cashflow pulse, and anomaly alerts — built for Canadian bookkeepers.",
    gradient: "from-emerald-500 to-teal-500",
    bgGradient: "from-emerald-500/10 to-teal-500/10",
  },
];

const STATS = [
  { value: "100%", label: "Read-only access", icon: Lock },
  { value: "<2 min", label: "To first sync", icon: Zap },
  { value: "SPF/DKIM", label: "Verified emails", icon: ShieldCheck },
  { value: "QBO", label: "Native sync", icon: BarChart3 },
];

const STEPS = [
  {
    n: "01",
    title: "Create a workspace",
    body: "Name the business or inbox you want to track Interac payments for.",
    color: "from-blue-500 to-cyan-500",
  },
  {
    n: "02",
    title: "Connect Gmail",
    body: "We find notifications from notify@payments.interac.ca — nothing else is touched.",
    color: "from-violet-500 to-purple-500",
  },
  {
    n: "03",
    title: "Start reconciling",
    body: "Confirm proposed matches and watch your revenue intelligence build itself.",
    color: "from-emerald-500 to-teal-500",
  },
];

const FOOTER_COLUMNS = [
  { heading: "Product", links: ["Features", "Security", "How it works", "Pricing"] },
  { heading: "Company", links: ["About", "Careers", "Blog", "Contact"] },
  { heading: "Resources", links: ["Docs", "Support", "Status", "Changelog"] },
  { heading: "Legal", links: ["Privacy", "Terms", "Security policy", "DPA"] },
];

export function MarketingLanding() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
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
    <div className="min-h-screen bg-background text-foreground">
      {/* Gradient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-1/2 left-1/4 h-[800px] w-[800px] rounded-full bg-brand/20 blur-[120px]" />
        <div className="absolute -bottom-1/4 right-1/4 h-[600px] w-[600px] rounded-full bg-brand-strong/15 blur-[100px]" />
      </div>

      {/* Nav */}
      <nav
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-border/50 bg-background/80 backdrop-blur-xl"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-content items-center justify-between px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-strong">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold">MapleSync</span>
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {l.label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm" className="bg-gradient-to-r from-brand to-brand-strong hover:opacity-90 shadow-brand-sm">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 pt-20 lg:px-10 lg:pt-32">
        <div className="mx-auto max-w-content text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-4 py-1.5 text-sm font-medium text-brand">
            <Sparkles className="h-4 w-4" />
            Interac e-Transfer to QuickBooks, automated
          </div>
          
          <h1 className="mx-auto mt-8 max-w-4xl text-5xl font-bold tracking-tight lg:text-7xl">
            Reconciliation that{" "}
            <span className="bg-gradient-to-r from-brand to-brand-strong bg-clip-text text-transparent">
              runs itself
            </span>
          </h1>
          
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground lg:text-xl">
            Connect Gmail and MapleSync finds your Interac e-Transfers, matches them to QuickBooks, 
            and turns them into premium revenue intelligence.
          </p>

          <form
            onSubmit={handleCapture}
            className="mx-auto mt-10 flex w-full max-w-md flex-col items-center gap-3 sm:flex-row"
          >
            <div className="relative w-full">
              <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="h-14 w-full rounded-xl border border-border bg-card pl-12 pr-4 text-base shadow-sm transition-all focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
              />
            </div>
            <Button 
              type="submit" 
              size="lg" 
              className="h-14 w-full bg-gradient-to-r from-brand to-brand-strong px-8 text-base shadow-brand hover:opacity-90 sm:w-auto"
            >
              Get started free
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </form>
          
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              No credit card required
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Read-only Gmail access
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Free for small teams
            </span>
          </div>
        </div>

        {/* Hero Image */}
        <div className="mx-auto mt-16 max-w-5xl px-4">
          <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-b from-card to-muted/30 p-2 shadow-2xl shadow-brand/10">
            <div className="overflow-hidden rounded-xl bg-card">
              <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-muted/50 to-muted">
                <div className="flex flex-col items-center gap-4 text-muted-foreground">
                  <div className="rounded-2xl bg-gradient-to-br from-brand to-brand-strong p-4 text-white shadow-brand">
                    <BarChart3 className="h-12 w-12" />
                  </div>
                  <span className="text-lg font-medium">Analytics Dashboard Preview</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="px-6 py-20 lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-content grid-cols-2 gap-8 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand/10 to-brand-strong/10">
                <s.icon className="h-6 w-6 text-brand" />
              </div>
              <div className="text-3xl font-bold tracking-tight lg:text-4xl">{s.value}</div>
              <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-6 py-20 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-content">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-4 py-1.5 text-sm font-medium text-brand">
              <Zap className="h-4 w-4" />
              Features
            </div>
            <h2 className="mt-6 text-3xl font-bold tracking-tight lg:text-5xl">
              Everything you need to close books{" "}
              <span className="bg-gradient-to-r from-brand to-brand-strong bg-clip-text text-transparent">faster</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              A single, focused workflow — from inbox to reconciled ledger.
            </p>
          </div>
          
          <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card p-8 transition-all duration-300 hover:border-brand/30 hover:shadow-lg hover:shadow-brand/5 hover:-translate-y-1"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${f.bgGradient} opacity-0 transition-opacity group-hover:opacity-100`} />
                <div className="relative">
                  <div className={`mb-6 inline-flex rounded-xl bg-gradient-to-br ${f.gradient} p-3 text-white shadow-lg`}>
                    <f.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold">{f.title}</h3>
                  <p className="mt-3 text-muted-foreground leading-relaxed">{f.body}</p>
                  <div className="mt-6 flex items-center text-sm font-medium text-brand">
                    Learn more
                    <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="px-6 py-20 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-content">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-4 py-1.5 text-sm font-medium text-brand">
              <Sparkles className="h-4 w-4" />
              How it works
            </div>
            <h2 className="mt-6 text-3xl font-bold tracking-tight lg:text-5xl">
              Live in under{" "}
              <span className="bg-gradient-to-r from-brand to-brand-strong bg-clip-text text-transparent">two minutes</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              Three steps. No spreadsheets, no manual exports.
            </p>
          </div>
          
          <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.n} className="relative">
                {i < STEPS.length - 1 && (
                  <div className="absolute left-1/2 top-12 hidden h-0.5 w-full bg-gradient-to-r from-border to-transparent md:block" />
                )}
                <div className="relative rounded-2xl border border-border/50 bg-card p-8 text-center">
                  <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${s.color} text-2xl font-bold text-white shadow-lg`}>
                    {s.n}
                  </div>
                  <h3 className="text-xl font-semibold">{s.title}</h3>
                  <p className="mt-3 text-muted-foreground">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security CTA */}
      <section id="security" className="px-6 py-20 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-content">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand via-brand to-brand-strong p-12 text-center text-white shadow-brand lg:p-20">
            <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-white/5 blur-3xl" />
            
            <div className="relative">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <h2 className="text-3xl font-bold lg:text-5xl">Read-only by design</h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-white/80">
                MapleSync can never send, delete, or modify your email. Raw email bodies are never stored, 
                and every message is SPF/DKIM verified.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link href="/sign-up">
                  <Button size="lg" className="h-14 bg-white px-8 text-brand hover:bg-white/90 shadow-xl">
                    Start for free
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Link href="/sign-in">
                  <Button size="lg" variant="ghost" className="h-14 px-8 text-white hover:bg-white/10">
                    Sign in
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 px-6 pb-8 pt-16 lg:px-10">
        <div className="mx-auto grid max-w-content grid-cols-2 gap-8 lg:grid-cols-6">
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-strong">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-bold">MapleSync</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">
              Automated Interac e-Transfer reconciliation for Canadian bookkeepers.
            </p>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading}>
              <h4 className="text-sm font-semibold">{col.heading}</h4>
              <ul className="mt-4 space-y-2">
                {col.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-12 flex max-w-content flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} MapleSync. All rights reserved.
          </p>
          <p className="text-sm text-muted-foreground">Built for Canadian businesses</p>
        </div>
      </footer>
    </div>
  );
}
